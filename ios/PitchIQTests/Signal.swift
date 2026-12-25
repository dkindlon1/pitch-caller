import Foundation
import Network

/// The test's own signal: a small relay (HTTP CONNECT) the web view's traffic goes through. Off cuts every open connection
/// and refuses new ones, as airplane mode does.
final class Signal {
    private let queue = DispatchQueue(label: "signal")
    private var listener: NWListener!
    private var open: [NWConnection] = []
    private var isOn = true
    private(set) var tunnels = 0
    private(set) var port: NWEndpoint.Port!

    func start() async throws {
        let params = NWParameters.tcp
        params.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: .any)
        listener = try NWListener(using: params)
        listener.newConnectionHandler = { [weak self] in self?.accept($0) }
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            listener.stateUpdateHandler = { if case .ready = $0 { c.resume() } }
            listener.start(queue: queue)
        }
        port = listener.port
    }
    func stop() { set(false); listener.cancel() }
    func set(_ on: Bool) {
        queue.sync { isOn = on; if !on { open.forEach { $0.forceCancel() }; open = [] } }
    }

    private func accept(_ client: NWConnection) {
        guard isOn else { return client.forceCancel() }
        open.append(client); client.start(queue: queue)
        client.receive(minimumIncompleteLength: 1, maximumLength: 8192) { [self] data, _, _, _ in
            let words = String(decoding: data ?? Data(), as: UTF8.self).split(separator: " ")
            guard isOn, words.count > 1, words[0] == "CONNECT", let colon = words[1].lastIndex(of: ":"),
                  let port = NWEndpoint.Port(String(words[1][words[1].index(after: colon)...])) else { return client.forceCancel() }
            let server = NWConnection(host: .init(String(words[1][..<colon])), port: port, using: .tcp)
            open.append(server); tunnels += 1; server.start(queue: queue)
            client.send(content: Data("HTTP/1.1 200 OK\r\n\r\n".utf8), completion: .idempotent)
            pump(client, server); pump(server, client)
        }
    }
    private func pump(_ from: NWConnection, _ to: NWConnection) {
        from.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [self] data, _, done, error in
            if let data, !data.isEmpty {
                to.send(content: data, completion: .contentProcessed { [self] e in
                    if e == nil && !done { pump(from, to) } else { from.cancel(); to.cancel() }
                })
            } else { from.cancel(); to.cancel() }
        }
    }
}
