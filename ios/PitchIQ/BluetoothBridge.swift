import WebKit

/// The native side of bridge/bluetooth.js (its top comment is the contract). Step 1: the guard and the "nothing here yet"
/// answers only; CoreBluetooth comes in step 2.
final class BluetoothBridge: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        // the real guard: the page's own check in the script can be got around
        let from = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, from.protocol == "https", from.host.lowercased() == WebShell.host, from.port == 0 || from.port == 443 else {
            return replyHandler(nil, "SecurityError: Not allowed from this page.")
        }
        switch (message.body as? [String: Any])?["op"] as? String {
        case "reset": replyHandler(true, nil)
        case "devices": replyHandler([Any](), nil)
        default: replyHandler(nil, "NotSupportedError: Watches aren’t in this version of the app yet.")
        }
    }
}
