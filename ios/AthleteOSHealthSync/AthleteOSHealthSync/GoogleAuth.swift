import Foundation
import AuthenticationServices
import CryptoKit
import UIKit

// A Google OAuth client of type "iOS" registered for this app's bundle id in
// Google Cloud Console — separate from the "Web application" client the
// website and Supabase use, because Google only allows a custom URL-scheme
// redirect (needed for a native app with no server) on an installed-app
// client type, not a Web one. Its Client ID must also be added to Supabase's
// Google provider "Authorized Client IDs" (Dashboard → Authentication →
// Providers → Google) — the ID token's audience is this client, not the Web
// one Android/the site use, so Supabase needs to be told to trust it too.
// See ../README.md for the exact one-time setup steps.
let GOOGLE_IOS_CLIENT_ID = "REPLACE_WITH_IOS_CLIENT_ID.apps.googleusercontent.com"
let GOOGLE_IOS_REVERSED_CLIENT_ID = "com.googleusercontent.apps.REPLACE_WITH_IOS_CLIENT_ID"

struct GoogleIdResult {
    let idToken: String
    let rawNonce: String
}

enum GoogleAuthError: Error {
    case missingIdToken
    case notConfigured
}

final class GoogleAuth: NSObject, ASWebAuthenticationPresentationContextProviding {
    static let shared = GoogleAuth()
    private var session: ASWebAuthenticationSession?

    func signIn() async throws -> GoogleIdResult {
        if GOOGLE_IOS_CLIENT_ID.hasPrefix("REPLACE_WITH_") {
            throw GoogleAuthError.notConfigured
        }

        let rawNonce = UUID().uuidString
        let hashedNonce = SHA256.hash(data: Data(rawNonce.utf8)).map { String(format: "%02x", $0) }.joined()

        var components = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        components.queryItems = [
            URLQueryItem(name: "client_id", value: GOOGLE_IOS_CLIENT_ID),
            URLQueryItem(name: "redirect_uri", value: "\(GOOGLE_IOS_REVERSED_CLIENT_ID):/oauth2redirect"),
            URLQueryItem(name: "response_type", value: "id_token"),
            URLQueryItem(name: "scope", value: "openid email"),
            URLQueryItem(name: "nonce", value: hashedNonce),
            URLQueryItem(name: "prompt", value: "select_account"),
        ]

        let callbackURL: URL = try await withCheckedThrowingContinuation { continuation in
            let authSession = ASWebAuthenticationSession(
                url: components.url!,
                callbackURLScheme: GOOGLE_IOS_REVERSED_CLIENT_ID
            ) { url, error in
                if let url {
                    continuation.resume(returning: url)
                } else {
                    continuation.resume(throwing: error ?? URLError(.unknown))
                }
            }
            authSession.presentationContextProvider = self
            authSession.prefersEphemeralWebBrowserSession = false
            self.session = authSession
            authSession.start()
        }

        guard let idToken = Self.extractIdToken(from: callbackURL) else {
            throw GoogleAuthError.missingIdToken
        }
        return GoogleIdResult(idToken: idToken, rawNonce: rawNonce)
    }

    // Google's implicit flow puts the result in the URL fragment, not the query string.
    private static func extractIdToken(from url: URL) -> String? {
        guard let fragment = url.fragment else { return nil }
        for pair in fragment.split(separator: "&") {
            let parts = pair.split(separator: "=", maxSplits: 1)
            if parts.count == 2, parts[0] == "id_token" {
                return String(parts[1]).removingPercentEncoding
            }
        }
        return nil
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first ?? ASPresentationAnchor()
    }
}
