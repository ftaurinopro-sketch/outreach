import Foundation
import Security

let SERVER_BASE_URL = "https://myathleteos.vercel.app"
private let REFRESH_SKEW_SECONDS: Double = 60

// Keychain-backed, same role as the Android app's DataStore TokenStore: the
// Supabase session (access/refresh token), not a per-app ingest token.
enum TokenStore {
    private static let service = "com.athleteos.healthsync"
    private static let accessTokenKey = "supabase_access_token"
    private static let refreshTokenKey = "supabase_refresh_token"
    private static let expiresAtKey = "supabase_expires_at"
    private static let emailKey = "signed_in_email"
    private static let lastSyncKey = "last_sync_at"

    static func saveSession(_ session: SupabaseSession, email: String?) {
        setString(session.accessToken, for: accessTokenKey)
        setString(session.refreshToken, for: refreshTokenKey)
        setString(String(Date().timeIntervalSince1970 + session.expiresInSeconds), for: expiresAtKey)
        if let email {
            setString(email, for: emailKey)
        }
    }

    static func signOut() {
        delete(accessTokenKey)
        delete(refreshTokenKey)
        delete(expiresAtKey)
        delete(emailKey)
    }

    static var signedInEmail: String? { getString(emailKey) }

    static var isSignedIn: Bool { getString(refreshTokenKey) != nil }

    static func getValidAccessToken() async -> String? {
        guard let refreshToken = getString(refreshTokenKey) else { return nil }
        let expiresAt = Double(getString(expiresAtKey) ?? "0") ?? 0
        let now = Date().timeIntervalSince1970
        if let accessToken = getString(accessTokenKey), now < expiresAt - REFRESH_SKEW_SECONDS {
            return accessToken
        }
        guard let refreshed = try? await SupabaseAuthApi.refresh(refreshToken: refreshToken) else {
            return nil
        }
        saveSession(refreshed, email: nil)
        return refreshed.accessToken
    }

    static var lastSyncAt: String? { getString(lastSyncKey) }

    static func setLastSync(_ iso: String) {
        setString(iso, for: lastSyncKey)
    }

    // MARK: - Keychain primitives

    private static func setString(_ value: String, for key: String) {
        let data = Data(value.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
        var attributes = query
        attributes[kSecValueData as String] = data
        SecItemAdd(attributes as CFDictionary, nil)
    }

    private static func getString(_ key: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess, let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private static func delete(_ key: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
    }
}
