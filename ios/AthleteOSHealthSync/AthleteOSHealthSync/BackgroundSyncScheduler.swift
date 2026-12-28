import Foundation
import BackgroundTasks

// iOS decides the actual timing of a BGAppRefreshTask (based on usage
// patterns, battery, etc.) — earliestBeginDate is a floor, not a schedule.
enum BackgroundSyncScheduler {
    static let taskIdentifier = "com.athleteos.healthsync.sync"

    static func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: taskIdentifier, using: nil) { task in
            guard let refreshTask = task as? BGAppRefreshTask else { return }
            handle(task: refreshTask)
        }
    }

    static func schedule() {
        let request = BGAppRefreshTaskRequest(identifier: taskIdentifier)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 6 * 60 * 60)
        try? BGTaskScheduler.shared.submit(request)
    }

    private static func handle(task: BGAppRefreshTask) {
        schedule()
        let operation = Task {
            await SyncRunner.runSync()
            task.setTaskCompleted(success: true)
        }
        task.expirationHandler = {
            operation.cancel()
        }
    }
}
