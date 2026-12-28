import Foundation
import HealthKit

struct MetricSample {
    let metricType: String
    let value: Double
    let recordedAt: String // yyyy-MM-dd
}

// Reads straight from HealthKit — no Shortcut, no manual steps per metric.
// sleep_hours is intentionally left out of this first version: HealthKit
// models sleep as category samples with several stages (asleepCore,
// asleepDeep, asleepREM, inBed, awake), which need real aggregation logic
// a point quantity read doesn't need. Flagging it rather than guessing.
enum HealthKitManager {
    static let store = HKHealthStore()

    private struct QuantityMetric {
        let metricType: String
        let identifier: HKQuantityTypeIdentifier
        let unit: HKUnit
        let scale: Double // HealthKit's own unit value multiplied by this before storing
    }

    private static let quantityMetrics: [QuantityMetric] = [
        QuantityMetric(metricType: "weight_kg", identifier: .bodyMass, unit: .gramUnit(with: .kilo), scale: 1),
        // HealthKit stores body fat as a 0–1 fraction; body_fat_pct expects a 0–100 number.
        QuantityMetric(metricType: "body_fat_pct", identifier: .bodyFatPercentage, unit: .percent(), scale: 100),
        QuantityMetric(metricType: "resting_hr", identifier: .restingHeartRate, unit: HKUnit.count().unitDivided(by: .minute()), scale: 1),
        QuantityMetric(metricType: "hrv_ms", identifier: .heartRateVariabilitySDNN, unit: .secondUnit(with: .milli), scale: 1),
        QuantityMetric(metricType: "vo2max", identifier: .vo2Max, unit: HKUnit(from: "ml/(kg*min)"), scale: 1),
    ]

    static func isHealthDataAvailable() -> Bool {
        HKHealthStore.isHealthDataAvailable()
    }

    static func requestAuthorization() async throws {
        guard isHealthDataAvailable() else { return }
        var readTypes = Set<HKObjectType>()
        for metric in quantityMetrics {
            if let type = HKObjectType.quantityType(forIdentifier: metric.identifier) {
                readTypes.insert(type)
            }
        }
        if let steps = HKObjectType.quantityType(forIdentifier: .stepCount) {
            readTypes.insert(steps)
        }
        try await store.requestAuthorization(toShare: [], read: readTypes)
    }

    static func fetchLatestSamples() async -> [MetricSample] {
        var results: [MetricSample] = []
        for metric in quantityMetrics {
            if let sample = await fetchMostRecentSample(metric) {
                results.append(sample)
            }
        }
        if let steps = await fetchTodayStepTotal() {
            results.append(steps)
        }
        return results
    }

    // Most recent sample of each type, not "today's" — a watch can take a
    // while to sync, and this way we never send nothing just because today
    // has no reading yet.
    private static func fetchMostRecentSample(_ metric: QuantityMetric) async -> MetricSample? {
        guard let type = HKObjectType.quantityType(forIdentifier: metric.identifier) else { return nil }
        return await withCheckedContinuation { continuation in
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: false)
            let query = HKSampleQuery(sampleType: type, predicate: nil, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
                guard let sample = samples?.first as? HKQuantitySample else {
                    continuation.resume(returning: nil)
                    return
                }
                let value = sample.quantity.doubleValue(for: metric.unit) * metric.scale
                continuation.resume(returning: MetricSample(metricType: metric.metricType, value: value, recordedAt: isoDate(sample.startDate)))
            }
            store.execute(query)
        }
    }

    private static func fetchTodayStepTotal() async -> MetricSample? {
        guard let type = HKObjectType.quantityType(forIdentifier: .stepCount) else { return nil }
        let start = Calendar.current.startOfDay(for: Date())
        let predicate = HKQuery.predicateForSamples(withStart: start, end: Date())
        return await withCheckedContinuation { continuation in
            let query = HKStatisticsQuery(quantityType: type, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
                guard let sum = stats?.sumQuantity() else {
                    continuation.resume(returning: nil)
                    return
                }
                let value = sum.doubleValue(for: .count())
                continuation.resume(returning: MetricSample(metricType: "steps", value: value, recordedAt: isoDate(Date())))
            }
            store.execute(query)
        }
    }

    private static func isoDate(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .iso8601)
        formatter.timeZone = TimeZone.current
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: date)
    }
}
