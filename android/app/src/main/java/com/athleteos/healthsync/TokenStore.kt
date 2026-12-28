package com.athleteos.healthsync

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "athlete_os_health_sync")

// The server base URL is fixed to the app's own deployment — only the
// per-user token (pasted from the Connessioni page) is configurable here.
const val SERVER_BASE_URL = "https://myathleteos.vercel.app"

object TokenStore {
    private val TOKEN_KEY = stringPreferencesKey("ingest_token")
    private val LAST_SYNC_KEY = stringPreferencesKey("last_sync_at")

    fun tokenFlow(context: Context): Flow<String?> =
        context.dataStore.data.map { it[TOKEN_KEY] }

    suspend fun getToken(context: Context): String? =
        context.dataStore.data.map { it[TOKEN_KEY] }.first()

    suspend fun setToken(context: Context, token: String) {
        context.dataStore.edit { it[TOKEN_KEY] = token }
    }

    fun lastSyncFlow(context: Context): Flow<String?> =
        context.dataStore.data.map { it[LAST_SYNC_KEY] }

    suspend fun setLastSync(context: Context, iso: String) {
        context.dataStore.edit { it[LAST_SYNC_KEY] = iso }
    }
}
