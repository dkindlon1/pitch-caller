import Network
import PDFKit
import WebKit
import XCTest
@testable import PitchIQ

/// Runs inside the app against the address it's built for (staging). Signs in to nothing and writes nothing there. Each test
/// has its own empty web storage, and its own signal to cut (Signal.swift).
@MainActor
final class ShellTests: XCTestCase {
    private var store: WKWebsiteDataStore!
    private var signal: Signal!

    override func setUp() async throws {
        #if !targetEnvironment(simulator)
        throw XCTSkip("Simulator only: a test here sets the app's own \"a game was going\" mark")
        #endif
        UserDefaults.standard.removeObject(forKey: "gameLive")
        signal = Signal(); try await signal.start()
        let proxy = ProxyConfiguration(httpCONNECTProxy: .hostPort(host: "127.0.0.1", port: signal.port))
        store = WKWebsiteDataStore(forIdentifier: UUID())
        store.proxyConfigurations = [proxy]
    }
    override func tearDown() async throws {
        UserDefaults.standard.removeObject(forKey: "gameLive")
        XCTAssertGreaterThan(signal?.tunnels ?? 1, 0, "the web view went around the test's signal")
        signal?.stop()
    }

    private var last: WebShell?
    private func shell() -> WebShell {
        let s = WebShell(store: store); last = s
        s.web.frame = CGRect(x: 0, y: 0, width: 1180, height: 820)
        UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.addSubview(s.web)
        addTeardownBlock { @MainActor in s.web.removeFromSuperview() }
        return s
    }
    private func js(_ s: WebShell, _ body: String) async throws -> Any? {
        try await s.web.callAsyncJavaScript(body, contentWorld: .page)
    }
    private func until(_ what: String, _ seconds: Double = 15, _ test: () async throws -> Bool) async throws {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end { if (try? await test()) == true { return }; try await Task.sleep(for: .milliseconds(250)) }
        XCTFail("never happened: \(what). At \(last?.web.url?.path() ?? "no page"), loading \(last?.web.isLoading ?? false), last load error: \(last?.lastError.map { "\($0.domain) \($0.code) \($0.userInfo[NSURLErrorFailingURLErrorKey] ?? "")" } ?? "none")")
        throw CancellationError()
    }
    private func openGame(_ s: WebShell) async throws {
        s.web.load(URLRequest(url: URL(string: WebShell.origin + "/app/game/")!))
        try await until("the game app is up, with its offline worker") {
            try await self.js(s, "return typeof DB !== 'undefined' && DB.ready && !!navigator.serviceWorker.controller") as? Bool == true
        }
    }

    func testSignInPageAndTheBluetoothScript() async throws {
        let s = shell(); s.start()
        try await until("sign-in page") { s.web.url?.path() == "/login" && !s.web.isLoading }
        let ua = try await js(s, "return navigator.userAgent") as? String
        XCTAssertTrue(ua?.contains("PitchIQApp") == true, ua ?? "nil")
        let devices = try await js(s, "return (await navigator.bluetooth.getDevices()).length") as? Int
        XCTAssertEqual(devices, 0)
        let asked = try await js(s, "try { await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Bangle' }] }); return 'picked' } catch (e) { return e.name }") as? String
        XCTAssertEqual(asked, "NotSupportedError")
    }

    func testAFrameOfOurOwnPageCantUseTheBridge() async throws {
        let s = shell(); s.start()
        try await until("sign-in page") { s.web.url?.path() == "/login" && !s.web.isLoading }
        let said = try await js(s, """
            const f = document.createElement('iframe'); f.src = '/robots.txt';
            await new Promise((r) => { f.onload = r; document.body.append(f); });
            if (f.contentWindow.navigator.bluetooth) return 'the script ran in the frame';
            try { await f.contentWindow.webkit.messageHandlers.pitchiqBluetooth.postMessage({ op: 'devices' }); return 'answered' } catch (e) { return String(e.message || e) }
            """) as? String
        XCTAssertTrue(said?.contains("SecurityError") == true, said ?? "nil")
    }

    func testOtherAddressesOpenOutside() async throws {
        let s = shell(); var out: [String] = []; s.openOutside = { out.append($0.absoluteString) }
        s.start()
        try await until("sign-in page") { s.web.url?.path() == "/login" && !s.web.isLoading }
        _ = try await js(s, "location.href = 'https://example.com/a'; return 1")
        try await until("a link opens outside") { out == ["https://example.com/a"] }
        XCTAssertEqual(s.web.url?.host(), WebShell.host)
        XCTAssertFalse(WebShell.isOurs(URL(string: "https://\(WebShell.host).evil.example/")))
        XCTAssertFalse(WebShell.isOurs(URL(string: "http://\(WebShell.host)/")))
        XCTAssertFalse(WebShell.isOurs(URL(string: "https://\(WebShell.host):8443/")))
    }

    func testTheGameOpensWithNoSignalAndKeepsItsData() async throws {
        let first = shell()
        try await openGame(first)
        let mark = UUID().uuidString
        _ = try await js(first, "await DB.D.put('meta', { id: 'iosTest', mark: '\(mark)' }); return 1")
        first.web.removeFromSuperview()

        signal.set(false)
        let second = shell(); second.start()     // the team pages can't load, so it must fall through to the game
        try await until("the game app opens with no signal") {
            guard second.web.url?.path() == "/app/game/" else { return false }
            return try await self.js(second, "return typeof DB !== 'undefined' && DB.ready") as? Bool == true
        }
        let reached = try await js(second, "try { await fetch('/login', { cache: 'no-store' }); return 'reached' } catch (e) { return 'no signal' }") as? String
        XCTAssertEqual(reached, "no signal", "the test's no-signal isn't one")
        let kept = try await js(second, "return ((await DB.D.get('meta', 'iosTest')) || {}).mark || ''") as? String
        XCTAssertEqual(kept, mark)
        XCTAssertFalse(second.cannotOpen)

        // tapping through to a team page leaves the game where it is, and says why
        _ = try await js(second, "location.assign('/app'); return 1")
        try await until("a word about the signal") { second.notice != nil }
        XCTAssertEqual(second.web.url?.path(), "/app/game/")
    }

    func testNoSignalAndNeverOpenedSaysSo() async throws {
        signal.set(false)
        let s = shell(); s.start()
        try await until("the No signal screen") { s.cannotOpen }
        signal.set(true)
        s.start()
        try await until("Try again works") { s.web.url?.path() == "/login" && !s.cannotOpen }
    }

    func testPrintAsksForASheetWithOnlyThePrintout() async throws {
        let s = shell()
        var text = ""
        s.printing.asked = { web in
            let r = UIPrintPageRenderer()
            r.addPrintFormatter(web.viewPrintFormatter(), startingAtPageAt: 0)
            let paper = CGRect(x: 0, y: 0, width: 612, height: 792)
            r.setValue(paper, forKey: "paperRect"); r.setValue(paper.insetBy(dx: 36, dy: 36), forKey: "printableRect")
            let data = NSMutableData()
            UIGraphicsBeginPDFContextToData(data, paper, nil)
            for i in 0..<r.numberOfPages { UIGraphicsBeginPDFPage(); r.drawPage(at: i, in: UIGraphicsGetPDFContextBounds()) }
            UIGraphicsEndPDFContext()
            text = PDFDocument(data: data as Data)?.string ?? ""
        }
        try await openGame(s)
        _ = try await js(s, "printOut('TEST SHEET', [h('p', {}, 'a line to print')]); return 1")
        try await until("the print request") { !text.isEmpty }
        XCTAssertTrue(text.contains("TEST SHEET") && text.contains("a line to print"), text)
        XCTAssertFalse(text.contains("Roster"), "the app's own screen got into the printout: \(text)")
    }

    func testThePrintScreenOpens() async throws {
        let s = shell()
        try await openGame(s)
        _ = try await js(s, "printOut('TEST SHEET', [h('p', {}, 'a line to print')]); return 1")
        let window = try XCTUnwrap(s.web.window)
        try await until("the print screen") { window.rootViewController?.presentedViewController != nil }
        try await Task.sleep(for: .seconds(2))
        let shot = UIGraphicsImageRenderer(bounds: window.bounds).image { _ in window.drawHierarchy(in: window.bounds, afterScreenUpdates: true) }
        try shot.pngData()?.write(to: URL.documentsDirectory.appending(path: "print-screen.png"))
        UIPrintInteractionController.shared.dismiss(animated: false)
        try await until("it closes") { window.rootViewController?.presentedViewController == nil }
    }

    func testABackupIsSavedAsAFile() async throws {
        let s = shell()
        try await openGame(s)
        _ = try await js(s, "await backup(); return 1")
        try await until("the backup file") { s.saved != nil }
        let file = try XCTUnwrap(s.saved?.url)
        addTeardownBlock { try? FileManager.default.removeItem(at: file) }
        let data = try JSONSerialization.jsonObject(with: Data(contentsOf: file)) as? [String: Any]
        XCTAssertTrue(file.lastPathComponent.hasPrefix("pitch-caller-backup-"), file.lastPathComponent)
        XCTAssertNotNil(data?["stores"])
    }

    func testAGoingGameKeepsTheScreenAwakeAndReopensFirst() async throws {
        let s = shell()
        try await openGame(s)
        await s.checkGame()
        XCTAssertFalse(UIApplication.shared.isIdleTimerDisabled)
        _ = try await js(s, "window.G_was = G().started; G().started = true; return 1")
        await s.checkGame()
        XCTAssertTrue(UIApplication.shared.isIdleTimerDisabled)
        let again = shell(); again.start()
        try await until("straight back to the game") { again.web.url?.path() == "/app/game/" }
        _ = try await js(s, "G().started = window.G_was; return 1")
        await s.checkGame()
        XCTAssertFalse(UIApplication.shared.isIdleTimerDisabled)
    }
}
