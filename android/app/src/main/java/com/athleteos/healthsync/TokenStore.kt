package com.athleteos.healthsync

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "athlete_os_health_sync")

const val SERVER_BASE_URL = "https://myathleteos.vercel.app"

// A Supabase access token is short-lived (default 1h) — refresh a bit early
// so a sync started right before expiry doesn't race it.
private const val REFRESH_SKEW_SECONDS = 60L

object TokenStore {
    private val ACCESS_TOKEN_KEY = stringPreferencesKey("supabase_access_token")
    private val REFRESH_TOKEN_KEY = stringPreferencesKey("supabase_refresh_token")
    private val EXPIRES_AT_KEY = longPreferencesKey("supabase_expires_at_epoch_s")
    private val USER_EMAIL_KEY = stringPreferencesKey("signed_in_email")
    private val LAST_SYNC_KEY = stringPreferencesKey("last_sync_at")

    suspend fun saveSession(context: Context, session: SupabaseSession, email: String?) {
        context.dataStore.edit {
            it[ACCESS_TOKEN_KEY] = session.accessToken
            it[REFRESH_TOKEN_KEY] = session.refreshToken
            it[EXPIRES_AT_KEY] = System.currentTimeMillis() / 1000 + session.expiresInSeconds
            if (email != null) it[USER_EMAIL_KEY] = email
        }
    }

    suspend fun signOut(context: Context) {
        context.dataStore.edit {
            it.remove(ACCESS_TOKEN_KEY)
            it.remove(REFRESH_TOKEN_KEY)
            it.remove(EXPIRES_AT_KEY)
            it.remove(USER_EMAIL_KEY)
        }
    }

    fun emailFlow(context: Context): Flow<String?> = context.dataStore.data.map { it[USER_EMAIL_KEY] }

    suspend fun isSignedIn(context: Context): Boolean =
        context.dataStore.data.map { it[REFRESH_TOKEN_KEY] }.first() != null

    // Returns a currently-valid access token, refreshing first if it's
    // expired or close to it. Null means the user needs to sign in again
    // (the refresh token itself was rejected — e.g. revoked from the web).
    suspend fun getValidAccessToken(context: Context): String? {
        val prefs = context.dataStore.data.first()
        val accessToken = prefs[ACCESS_TOKEN_KEY]
        val refreshToken = prefs[REFRESH_TOKEN_KEY] ?: return null
        val expiresAt = prefs[EXPIRES_AT_KEY] ?: 0L
        val now = System.currentTimeMillis() / 1000

        if (accessToken != null && now < expiresAt - REFRESH_SKEW_SECONDS) {
            return accessToken
        }

        val refreshed = SupabaseAuthApi.refresh(refreshToken)
        return refreshed.fold(
            onSuccess = { session ->
                saveSession(context, session, email = null)
                session.accessToken
            },
            onFailure = { null },
        )
    }

    fun lastSyncFlow(context: Context): Flow<String?> = context.dataStore.data.map { it[LAST_SYNC_KEY] }

    suspend fun setLastSync(context: Context, iso: String) {
        context.dataStore.edit { it[LAST_SYNC_KEY] = iso }
    }
}
