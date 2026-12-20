import AppKit

// A menu-bar launcher keeps the local server alive for browser audio and microphone permissions.
final class GTab: NSObject, NSApplicationDelegate {
    let server = Process()
    let lifetime = Pipe()
    let ready = Pipe()
    var status: NSStatusItem!
    var running = false
    var quitting = false
    let home = URL(string: "http://127.0.0.1:8765/")!

    func applicationDidFinishLaunching(_ notification: Notification) {
        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        status.button?.image = NSImage(systemSymbolName: "waveform", accessibilityDescription: "GTab")
        status.button?.toolTip = "GTab · Local practice"
        let menu = NSMenu()
        menu.addItem(withTitle: "Open GTab", action: #selector(openPractice), keyEquivalent: "o").target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Quit GTab", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        status.menu = menu
        do {
            let files = FileManager.default
            let support = try files.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                        appropriateFor: nil, create: true).appendingPathComponent("GTab")
            try files.createDirectory(at: support, withIntermediateDirectories: true,
                                      attributes: [.posixPermissions: 0o700])
            let resources = Bundle.main.resourceURL!
            server.executableURL = resources.appendingPathComponent("python/bin/python3.12")
            server.arguments = ["-IB", resources.appendingPathComponent("site/backend/server.py").path]
            server.currentDirectoryURL = support
            server.environment = ["PATH": "/usr/bin:/bin:/usr/sbin:/sbin",
                                  "HOME": files.homeDirectoryForCurrentUser.path, "TMPDIR": NSTemporaryDirectory(),
                                  "GTAB_DATA_DIR": support.appendingPathComponent("Jobs").path,
                                  "GTAB_LIBRARY_DIR": support.appendingPathComponent("Library").path,
                                  "GTAB_DESKTOP": "1"]
            server.standardInput = lifetime
            server.standardOutput = ready
            server.standardError = FileHandle.nullDevice
            server.terminationHandler = { [weak self] _ in
                DispatchQueue.main.async {
                    guard let app = self, !app.quitting else { return }
                    app.failed("Check that no other server is using port 8765, then reopen GTab.")
                }
            }
            try server.run()
            DispatchQueue.global().async {
                let data = self.ready.fileHandleForReading.availableData
                guard String(data: data, encoding: .utf8)?.hasPrefix("GTab: http://127.0.0.1:8765") == true else { return }
                DispatchQueue.main.async { self.running = true; self.openPractice() }
            }
        } catch { failed(error.localizedDescription) }
    }

    func failed(_ reason: String) {
        let alert = NSAlert()
        alert.messageText = "GTab couldn’t start locally"
        alert.informativeText = reason
        alert.runModal()
        NSApp.terminate(nil)
    }
    @objc func openPractice() {
        if running { NSWorkspace.shared.open(home) }
    }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        openPractice()
        return true
    }
    func applicationWillTerminate(_ notification: Notification) {
        quitting = true
        lifetime.fileHandleForWriting.closeFile()
    }
}

let app = NSApplication.shared
let delegate = GTab()
app.delegate = delegate
app.run()
