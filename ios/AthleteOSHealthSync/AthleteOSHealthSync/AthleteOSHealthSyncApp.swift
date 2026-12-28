import SwiftUI

@main
struct AthleteOSHealthSyncApp: App {
    init() {
        BackgroundSyncScheduler.register()
        BackgroundSyncScheduler.schedule()
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
