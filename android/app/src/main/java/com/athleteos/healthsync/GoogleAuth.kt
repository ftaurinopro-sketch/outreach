package com.athleteos.healthsync

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import java.security.MessageDigest
import java.util.UUID

// The Web client ID from Supabase's Google provider config (Auth → Sign In /
// Providers → Google → Client IDs) — the Google ID token's `aud` claim must
// match this (or another ID Supabase has listed) for signInWithIdToken to
// accept it. Public identifier, not a secret.
const val GOOGLE_WEB_CLIENT_ID = "800260224931-uf6mjs5n6rgrmogofv40jibshbblme53.apps.googleusercontent.com"

object GoogleAuth {
    data class GoogleIdResult(val idToken: String, val rawNonce: String)

    // Shows the system account picker (Credential Manager), returns the
    // chosen account's Google ID token plus the raw nonce used to request
    // it — Supabase's id_token grant needs both (it hashes the raw nonce
    // itself and compares against the token's nonce claim).
    suspend fun signIn(context: Context): GoogleIdResult {
        val rawNonce = UUID.randomUUID().toString()
        val hashedNonce = MessageDigest.getInstance("SHA-256")
            .digest(rawNonce.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }

        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(GOOGLE_WEB_CLIENT_ID)
            .setNonce(hashedNonce)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        val response = CredentialManager.create(context).getCredential(context, request)
        val googleIdTokenCredential = GoogleIdTokenCredential.createFrom(response.credential.data)
        return GoogleIdResult(idToken = googleIdTokenCredential.idToken, rawNonce = rawNonce)
    }
}
