package com.athleteos.healthsync

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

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

    var token by remember { mutableStateOf("") }
    var permissionsGranted by remember { mutableStateOf(false) }
    var syncEnabled by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("") }

    val permissionLauncher = rememberLauncherForActivityResult(
        HealthConnectManager.requestPermissionsContract()
    ) { granted ->
        permissionsGranted = granted.containsAll(HealthConnectManager.PERMISSIONS)
        status = if (permissionsGranted) "Permessi Salute concessi." else "Permessi non concessi del tutto."
    }

    LaunchedEffect(Unit) {
        TokenStore.getToken(context)?.let { token = it }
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
            "Incolla qui il token generato nella pagina Connessioni di Athlete OS, concedi i permessi Salute e sincronizza.",
            style = MaterialTheme.typography.bodyMedium,
        )

        OutlinedTextField(
            value = token,
            onValueChange = { token = it },
            label = { Text("Token di ingest") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
        )

        Button(
            onClick = {
                scope.launch {
                    TokenStore.setToken(context, token)
                    status = "Token salvato."
                }
            },
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Salva token") }

        Button(
            onClick = { permissionLauncher.launch(HealthConnectManager.PERMISSIONS) },
            modifier = Modifier.fillMaxWidth(),
        ) { Text(if (permissionsGranted) "Permessi Salute concessi ✓" else "Richiedi permessi Salute") }

        Button(
            onClick = {
                scope.launch {
                    status = "Sincronizzazione in corso…"
                    val samples = HealthConnectManager.readRecent(context)
                    val result = IngestApi.send(token, samples)
                    status = if (result.isSuccess) {
                        "Inviati ${result.getOrNull()} valori."
                    } else {
                        "Errore: ${result.exceptionOrNull()?.message}"
                    }
                }
            },
            modifier = Modifier.fillMaxWidth(),
            enabled = token.isNotBlank() && permissionsGranted,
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
