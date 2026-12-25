import SwiftUI
import WebKit

@main
struct PitchIQApp: App {
    @StateObject private var shell = WebShell()

    var body: some Scene {
        WindowGroup {
            ShellView(shell: shell)
                .onAppear { shell.start() }
        }
    }
}

struct ShellView: View {
    @ObservedObject var shell: WebShell

    var body: some View {
        WebView(web: shell.web)
            .ignoresSafeArea()
            .background(Color(red: 12 / 255, green: 11 / 255, blue: 14 / 255).ignoresSafeArea())
            .overlay { if shell.cannotOpen { noSignal } }
            .alert(shell.notice ?? "", isPresented: Binding(get: { shell.notice != nil }, set: { if !$0 { shell.notice = nil } })) {
                Button("OK", role: .cancel) {}
            }
            .sheet(item: $shell.saved) { ShareSheet(file: $0.url) }
    }

    private var noSignal: some View {
        VStack(spacing: 16) {
            Text("No signal").font(.title.bold())
            Text("PitchIQ isn’t saved on this iPad yet. Connect to Wi-Fi and open the game app once; after that it works without a signal.")
                .multilineTextAlignment(.center).frame(maxWidth: 420)
            Button("Try again") { shell.start() }.buttonStyle(.borderedProminent).controlSize(.large)
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(red: 12 / 255, green: 11 / 255, blue: 14 / 255))
    }
}

private struct WebView: UIViewRepresentable {
    let web: WKWebView
    func makeUIView(context: Context) -> WKWebView { web }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

private struct ShareSheet: UIViewControllerRepresentable {
    let file: URL
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: [file], applicationActivities: nil) }
    func updateUIViewController(_ c: UIActivityViewController, context: Context) {}
}
