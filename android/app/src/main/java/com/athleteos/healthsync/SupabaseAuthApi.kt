package com.athleteos.healthsync

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

// Same Supabase project the website uses — the publishable key is a public,
// client-safe identifier (Supabase's own words: "safe to share publicly"),
// not a secret; it only lets this app call Supabase's own Auth API, nothing
// a Postgres row-level-security policy wouldn't otherwise allow.
const val SUPABASE_URL = "https://cuwysoobpenjfegtorrl.supabase.co"
const val SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KQcQfrDE0U2hiyipWCafcA_LR1FRXak"

data class SupabaseSession(val accessToken: String, val refreshToken: String, val expiresInSeconds: Long)

object SupabaseAuthApi {
    // Exchanges a Google ID token (from GoogleAuth.signIn) for a Supabase
    // session — the same account the website's "Continua con Google" login
    // creates, via Supabase's documented id_token grant.
    suspend fun signInWithGoogleIdToken(idToken: String, rawNonce: String): Result<SupabaseSession> =
        postToken(
            "id_token",
            JSONObject().put("provider", "google").put("token", idToken).put("nonce", rawNonce)
        )

    suspend fun refresh(refreshToken: String): Result<SupabaseSession> =
        postToken("refresh_token", JSONObject().put("refresh_token", refreshToken))

    private suspend fun postToken(grantType: String, body: JSONObject): Result<SupabaseSession> =
        withContext(Dispatchers.IO) {
            val url = URL("$SUPABASE_URL/auth/v1/token?grant_type=$grantType")
            val connection = url.openConnection() as HttpURLConnection
            try {
                connection.requestMethod = "POST"
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.setRequestProperty("apikey", SUPABASE_PUBLISHABLE_KEY)
                connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }

                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val text = stream?.bufferedReader()?.readText() ?: ""
                if (code !in 200..299) return@withContext Result.failure(Exception("Supabase auth $code: $text"))

                val json = JSONObject(text)
                Result.success(
                    SupabaseSession(
                        accessToken = json.getString("access_token"),
                        refreshToken = json.getString("refresh_token"),
                        expiresInSeconds = json.optLong("expires_in", 3600L),
                    )
                )
            } catch (e: Exception) {
                Result.failure(e)
            } finally {
                connection.disconnect()
            }
        }
}
