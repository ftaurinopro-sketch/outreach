import SwiftUI

struct ContentView: View {
    @State private var signedInEmail: String? = TokenStore.signedInEmail
    @State private var lastSync: String? = TokenStore.lastSyncAt
    @State private var isSyncing = false
    @State private var isSigningIn = false
    @State private var statusMessage: String?

    var body: some View {
        VStack(spacing: 16) {
            Text("Athlete OS — Health Sync")
                .font(.headline)

            if let signedInEmail {
                Text("Account: \(signedInEmail)")
                    .font(.subheadline)
                Button("Esci") {
                    TokenStore.signOut()
                    self.signedInEmail = nil
                }
            } else {
                Button(isSigningIn ? "Accesso in corso…" : "Accedi con Google") {
                    Task { await signIn() }
                }
                .buttonStyle(.borderedProminent)
                .disabled(isSigningIn)
            }

            Button(isSyncing ? "Sincronizzazione…" : "Sincronizza ora") {
                Task { await sync() }
            }
            .buttonStyle(.bordered)
            .disabled(signedInEmail == nil || isSyncing)

            if let lastSync {
                Text("Ultima sincronizzazione: \(lastSync)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            if let statusMessage {
                Text(statusMessage)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
        }
        .padding()
        .task {
            try? await HealthKitManager.requestAuthorization()
        }
    }

    private func signIn() async {
        isSigningIn = true
        defer { isSigningIn = false }
        do {
            let google = try await GoogleAuth.shared.signIn()
            let session = try await SupabaseAuthApi.signInWithGoogleIdToken(idToken: google.idToken, rawNonce: google.rawNonce)
            let email = decodeEmail(fromJwt: google.idToken)
            TokenStore.saveSession(session, email: email)
            signedInEmail = email
            statusMessage = nil
        } catch GoogleAuthError.notConfigured {
            statusMessage = "Manca ancora il Client ID Google per iOS — vedi ios/README.md."
        } catch {
            statusMessage = "Accesso non riuscito: \(error.localizedDescription)"
        }
    }

    private func sync() async {
        isSyncing = true
        defer { isSyncing = false }
        let ok = await SyncRunner.runSync()
        statusMessage = ok ? "Sincronizzato." : "Sincronizzazione non riuscita — verifica di aver concesso i permessi Salute."
        lastSync = TokenStore.lastSyncAt
    }

    private func decodeEmail(fromJwt jwt: String) -> String? {
        let parts = jwt.split(separator: ".")
        guard parts.count >= 2 else { return nil }
        var base64 = String(parts[1])
        base64 = base64.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while base64.count % 4 != 0 { base64 += "=" }
        guard
            let data = Data(base64Encoded: base64),
            let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
            let email = json["email"] as? String
        else { return nil }
        return email
    }
}

#Preview {
    ContentView()
}
