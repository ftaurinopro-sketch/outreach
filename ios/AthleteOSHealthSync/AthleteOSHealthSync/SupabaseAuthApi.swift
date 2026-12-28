import Foundation

let SUPABASE_URL = "https://cuwysoobpenjfegtorrl.supabase.co"
let SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KQcQfrDE0U2hiyipWCafcA_LR1FRXak"

struct SupabaseSession {
    let accessToken: String
    let refreshToken: String
    let expiresInSeconds: Double
}

enum SupabaseAuthApi {
    static func signInWithGoogleIdToken(idToken: String, rawNonce: String) async throws -> SupabaseSession {
        try await postToken(grantType: "id_token", body: [
            "provider": "google",
            "token": idToken,
            "nonce": rawNonce,
        ])
    }

    static func refresh(refreshToken: String) async throws -> SupabaseSession {
        try await postToken(grantType: "refresh_token", body: ["refresh_token": refreshToken])
    }

    private static func postToken(grantType: String, body: [String: String]) async throws -> SupabaseSession {
        var request = URLRequest(url: URL(string: "\(SUPABASE_URL)/auth/v1/token?grant_type=\(grantType)")!)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(SUPABASE_PUBLISHABLE_KEY, forHTTPHeaderField: "apikey")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            let text = String(data: data, encoding: .utf8) ?? ""
            throw NSError(domain: "SupabaseAuth", code: (response as? HTTPURLResponse)?.statusCode ?? -1, userInfo: [NSLocalizedDescriptionKey: text])
        }
        guard
            let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
            let accessToken = json["access_token"] as? String,
            let refreshToken = json["refresh_token"] as? String
        else {
            throw URLError(.cannotParseResponse)
        }
        let expiresIn = (json["expires_in"] as? NSNumber)?.doubleValue ?? 3600
        return SupabaseSession(accessToken: accessToken, refreshToken: refreshToken, expiresInSeconds: expiresIn)
    }
}
