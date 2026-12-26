import SwiftUI
import WebKit

/// The one web view, showing the PitchIQ web app. Only the app's own address loads in it; every other link opens in Safari.
@MainActor
final class WebShell: NSObject, ObservableObject {
    struct SavedFile: Identifiable { let url: URL; var id: URL { url } }

    nonisolated static let host = Bundle.main.object(forInfoDictionaryKey: "PitchIQHost") as! String
    static let origin = "https://\(host)"
    private static let liveKey = "gameLive"

    @Published var cannotOpen = false      // nothing on this iPad to show: no signal, and the game app was never opened
    @Published var notice: String?
    @Published var saved: SavedFile?

    let web: WKWebView
    var openOutside: (URL) -> Void = { UIApplication.shared.open($0) }
    private(set) var lastError: NSError?
    private let bluetooth = BluetoothBridge()
    let printing = Printing()
    private var timer: Timer?
    private var downloads: [ObjectIdentifier: URL] = [:]

    init(store: WKWebsiteDataStore? = nil) {
        let config = WKWebViewConfiguration()
        if let store { config.websiteDataStore = store }    // the tests bring their own
        config.limitsNavigationsToAppBoundDomains = true    // with WKAppBoundDomains in Info.plist: service workers, so offline
        config.applicationNameForUserAgent = "PitchIQApp"
        config.allowsInlineMediaPlayback = true
        let script = try! String(contentsOf: Bundle.main.url(forResource: "bluetooth", withExtension: "js")!, encoding: .utf8)
            .replacingOccurrences(of: "__PITCHIQ_ORIGIN__", with: Self.origin)
        config.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page))
        config.userContentController.addScriptMessageHandler(bluetooth, contentWorld: .page, name: "pitchiqBluetooth")
        config.userContentController.addUserScript(WKUserScript(source: Printing.script, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page))
        config.userContentController.add(printing, contentWorld: .page, name: "pitchiqPrint")
        web = WKWebView(frame: .zero, configuration: config)
        super.init()
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false     // a stray swipe must not leave a game
        web.allowsLinkPreview = false
        web.isOpaque = false                                // no white flash before the first page
        web.backgroundColor = .clear
        #if DEBUG
        web.isInspectable = true
        #endif
        timer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            Task { @MainActor in await self?.checkGame() }
        }
    }

    deinit { timer?.invalidate() }

    /// Opens the team pages, or straight into the game when one was going the last time the app was open.
    func start() {
        cannotOpen = false
        open(UserDefaults.standard.bool(forKey: Self.liveKey) ? "/app/game/" : "/app")
    }

    private func open(_ path: String) { web.load(URLRequest(url: URL(string: Self.origin + path)!)) }

    nonisolated static func isOurs(_ url: URL?) -> Bool {
        url?.scheme == "https" && url?.host()?.lowercased() == host && (url?.port ?? 443) == 443
    }
    private static func isGame(_ url: URL?) -> Bool {
        isOurs(url) && (url!.path() + "/").hasPrefix("/app/game/")
    }

    /// The screen stays awake while a game is going (the same test the web app's own updater uses).
    func checkGame() async {
        var live = false
        if Self.isGame(web.url) {
            guard let answer = try? await web.evaluateJavaScript("typeof G === 'function' && !!(G().dbId || G().started)") as? Bool else { return }
            live = answer
            UserDefaults.standard.set(live, forKey: Self.liveKey)
        }
        if UIApplication.shared.isIdleTimerDisabled != live { UIApplication.shared.isIdleTimerDisabled = live }
    }
}

extension WebShell: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if action.shouldPerformDownload, Self.isOurs(url) || url?.absoluteString.hasPrefix("blob:\(Self.origin)/") == true { return decisionHandler(.download) }
        guard let frame = action.targetFrame else { return decisionHandler(.allow) }    // a new window: createWebViewWith below
        // allowed as is, never loaded again by us: the sign-in from the portal is in the part after the #
        if !frame.isMainFrame || Self.isOurs(url) { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        outside(url)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        let attachment = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") == true
        decisionHandler(attachment || !response.canShowMIMEType ? .download : .allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        outside(action.request.url)
        return nil
    }

    private func outside(_ url: URL?) {
        guard let url, ["https", "http", "mailto", "tel"].contains(url.scheme?.lowercased()) else { return }
        openOutside(url)
    }

    // A page that couldn't load. The team pages need a signal; the game app doesn't, once it has been opened on this iPad.
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let e = error as NSError
        lastError = e
        guard e.domain == NSURLErrorDomain, e.code != NSURLErrorCancelled else { return }   // cancelled, or became a download
        if Self.isGame(e.userInfo[NSURLErrorFailingURLErrorKey] as? URL) {
            if !Self.isGame(web.url) || web.url == nil { cannotOpen = true }
        } else if Self.isGame(web.url) {
            notice = "The team pages need a signal. The game is still here."    // the game page never left the screen
        } else {
            open("/app/game/")
        }
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) { cannotOpen = false }

    // iPadOS ended the page's process (memory, or a long time in the background): open it again
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if Self.isGame(web.url) { open("/app/game/") } else { start() }
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
}

// Backups, spreadsheets and PDFs. Kept in the app's own folder first (Files app > On My iPad > PitchIQ), so a backup is
// safe even if the share sheet is closed without picking anything.
extension WebShell: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = URL.documentsDirectory, name = suggestedFilename.replacingOccurrences(of: "/", with: "-") as NSString
        var file = folder.appending(path: name as String), n = 2
        while FileManager.default.fileExists(atPath: file.path()) {
            file = folder.appending(path: "\(name.deletingPathExtension) \(n)" + (name.pathExtension.isEmpty ? "" : ".\(name.pathExtension)"))
            n += 1
        }
        downloads[ObjectIdentifier(download)] = file
        completionHandler(file)
    }
    func downloadDidFinish(_ download: WKDownload) {
        if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) { saved = SavedFile(url: file) }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
        notice = "That file couldn’t be saved. Try again."
    }
}
