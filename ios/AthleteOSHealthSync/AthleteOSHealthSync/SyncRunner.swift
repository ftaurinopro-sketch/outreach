import Foundation

// Shared by the manual "Sincronizza ora" button and the background task, so
// both paths do exactly the same thing.
enum SyncRunner {
    @discardableResult
    static func runSync() async -> Bool {
        guard let accessToken = await TokenStore.getValidAccessToken() else { return false }
        let samples = await HealthKitManager.fetchLatestSamples()
        guard !samples.isEmpty else { return false }
        do {
            try await IngestApi.send(accessToken: accessToken, samples: samples)
            TokenStore.setLastSync(ISO8601DateFormatter().string(from: Date()))
            return true
        } catch {
            return false
        }
    }
}
