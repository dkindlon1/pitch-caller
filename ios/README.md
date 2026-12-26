# PitchIQ for iPad

A SwiftUI app with one full-screen web view on the PitchIQ web app, so the iPad can reach the Bangle.js 2 watch (Safari
has no Web Bluetooth). iPadOS 17 or later.

| File | What it does |
|---|---|
| `App.xcconfig` | the address the app opens (`PITCHIQ_HOST`), the one place it's set |
| `project.yml` | makes the Xcode project (`xcodegen`); the project itself isn't in git |
| `PitchIQ/WebShell.swift` | the web view: our address only, offline, no signal, saved files, screen awake during a game |
| `PitchIQ/Printing.swift` | `window.print()` opens the iPad's print screen |
| `PitchIQ/BluetoothBridge.swift` | native side of `bridge/bluetooth.js`. **Step 1: the guard only, no Bluetooth yet** |
| `bridge/bluetooth.js` | `navigator.bluetooth` for `app/watch.js`; its top comment is the contract |

## Build to an iPad
1. `brew install xcodegen`, then in `ios/`: `echo "DEVELOPMENT_TEAM = <your team id>" > Local.xcconfig` (stays off git) and `xcodegen`.
2. Plug in the iPad, tap Trust, and turn on Settings > Privacy & Security > Developer Mode (it restarts).
3. Open `PitchIQ.xcodeproj`, pick the iPad, Run. The first time, the iPad may ask you to trust the developer in Settings >
   General > VPN & Device Management.

## Tests
- `node ios/bridge/bluetooth_test.js`: the script, against a stand-in.
- `xcodebuild test -project PitchIQ.xcodeproj -scheme PitchIQ -destination 'platform=iOS Simulator,name=<an iPad>'`: the
  shell, in the simulator, against the real address. Signs in to nothing. "No signal" cuts the web view's connections.
  The simulator has no Bluetooth.

## Good to know
- Offline needs `WKAppBoundDomains` and `limitsNavigationsToAppBoundDomains` together. Without either, no service worker.
- With no signal the team pages can't load, so the app goes to the game. If a game was going, it opens the game first.
- Backups, CSVs and PDFs are kept in Files > On My iPad > PitchIQ, then offered to share.
- Printing: `PitchIQ/Printing.swift` answers `window.print()` with the iPad's print screen. Not tried on a real printer.
