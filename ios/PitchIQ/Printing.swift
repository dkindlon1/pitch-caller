import WebKit

/// A web view ignores window.print(). This answers it with the iPad's print screen (AirPrint, or share it as a PDF). The web
/// view prints with the page's own print styles, so only the sheet the game app set up comes out.
final class Printing: NSObject, WKScriptMessageHandler {
    static let script = "window.print = () => window.webkit.messageHandlers.pitchiqPrint.postMessage(null);"
    var asked: (WKWebView) -> Void = Printing.showSheet

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let web = message.webView, WebShell.isOurs(web.url) else { return }
        asked(web)
    }

    private static func showSheet(_ web: WKWebView) {
        let sheet = UIPrintInteractionController.shared
        let info = UIPrintInfo.printInfo()
        info.outputType = .general
        info.jobName = "PitchIQ"
        sheet.printInfo = info
        sheet.printFormatter = web.viewPrintFormatter()
        // an iPad shows it as a popover, which needs a place to come from: the middle of the screen
        sheet.present(from: CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 1, height: 1), in: web, animated: true)
    }
}
