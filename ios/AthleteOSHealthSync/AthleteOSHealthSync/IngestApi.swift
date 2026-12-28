import Foundation

enum IngestApi {
    static func send(accessToken: String, samples: [MetricSample]) async throws {
        let url = URL(string: "\(SERVER_BASE_URL)/api/connections/ios-health/ingest")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        let body: [String: Any] = [
            "metrics": samples.map { ["metric_type": $0.metricType, "value": $0.value, "recorded_at": $0.recordedAt] }
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            let text = String(data: data, encoding: .utf8) ?? ""
            throw NSError(domain: "IngestApi", code: (response as? HTTPURLResponse)?.statusCode ?? -1, userInfo: [NSLocalizedDescriptionKey: text])
        }
    }
}
