package com.athleteos.healthsync

import android.os.Bundle
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import org.json.JSONObject

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxWidth()) {
                    SyncScreen()
                }
            }
        }
    }
}

@Composable
fun SyncScreen() {
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = rememberCoroutineScope()

    val signedInEmail by TokenStore.emailFlow(context).collectAsState(initial = null)
    var permissionsGranted by remember { mutableStateOf(false) }
    var syncEnabled by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("") }
    var signingIn by remember { mutableStateOf(false) }

    val permissionLauncher = rememberLauncherForActivityResult(
        HealthConnectManager.requestPermissionsContract()
    ) { granted ->
        permissionsGranted = granted.containsAll(HealthConnectManager.PERMISSIONS)
        status = if (permissionsGranted) "Permessi Salute concessi." else "Permessi non concessi del tutto."
    }

    LaunchedEffect(Unit) {
        permissionsGranted = HealthConnectManager.hasAllPermissions(context)
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text("Athlete OS — Health Sync", style = MaterialTheme.typography.headlineSmall)
        Text(
            "Accedi con lo stesso account Google di Athlete OS, concedi i permessi Salute e sincronizza — nessun codice da incollare.",
            style = MaterialTheme.typography.bodyMedium,
        )

        if (signedInEmail != null) {
            Text("Account: $signedInEmail", style = MaterialTheme.typography.bodySmall)
            OutlinedButton(
                onClick = { scope.launch { TokenStore.signOut(context) } },
                modifier = Modifier.fillMaxWidth(),
            ) { Text("Esci") }
        } else {
            Button(
                onClick = {
                    signingIn = true
                    scope.launch {
                        try {
                            val google = GoogleAuth.signIn(context)
                            val session = SupabaseAuthApi.signInWithGoogleIdToken(google.idToken, google.rawNonce)
                            session.fold(
                                onSuccess = { s ->
                                    TokenStore.saveSession(context, s, email = decodeEmailFromJwt(google.idToken))
                                    status = "Accesso riuscito."
                                },
                                onFailure = { e -> status = "Errore di accesso: ${e.message}" },
                            )
                        } catch (e: Exception) {
                            status = "Errore di accesso: ${e.message}"
                        } finally {
                            signingIn = false
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                enabled = !signingIn,
            ) { Text(if (signingIn) "Accesso…" else "Accedi con Google") }
        }

        Button(
            onClick = { permissionLauncher.launch(HealthConnectManager.PERMISSIONS) },
            modifier = Modifier.fillMaxWidth(),
        ) { Text(if (permissionsGranted) "Permessi Salute concessi ✓" else "Richiedi permessi Salute") }

        Button(
            onClick = {
                scope.launch {
                    status = "Sincronizzazione in corso…"
                    val accessToken = TokenStore.getValidAccessToken(context)
                    if (accessToken == null) {
                        status = "Devi accedere di nuovo con Google."
                        return@launch
                    }
                    val samples = HealthConnectManager.readRecent(context)
                    val result = IngestApi.send(accessToken, samples)
                    status = if (result.isSuccess) {
                        "Inviati ${result.getOrNull()} valori."
                    } else {
                        "Errore: ${result.exceptionOrNull()?.message}"
                    }
                }
            },
            modifier = Modifier.fillMaxWidth(),
            enabled = signedInEmail != null && permissionsGranted,
        ) { Text("Sincronizza ora") }

        Column {
            Text("Sincronizzazione automatica giornaliera")
            Switch(
                checked = syncEnabled,
                onCheckedChange = {
                    syncEnabled = it
                    if (it) SyncWorker.enablePeriodic(context) else SyncWorker.disablePeriodic(context)
                },
            )
        }

        if (status.isNotBlank()) {
            Text(status, style = MaterialTheme.typography.bodySmall)
        }
    }
}

private fun decodeEmailFromJwt(jwt: String): String? {
    return try {
        val parts = jwt.split(".")
        if (parts.size < 2) return null
        val payload = Base64.decode(parts[1], Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
        val email = JSONObject(String(payload, Charsets.UTF_8)).optString("email", "")
        email.ifBlank { null }
    } catch (e: Exception) {
        null
    }
}
