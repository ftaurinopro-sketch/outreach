package com.athleteos.healthsync

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object IngestApi {
    // Posts every sample in one request (the server accepts up to 500 at
    // once) — plain HttpURLConnection to avoid pulling in an HTTP library
    // just for one POST.
    suspend fun send(token: String, samples: List<MetricSample>): Result<Int> = withContext(Dispatchers.IO) {
        if (samples.isEmpty()) return@withContext Result.success(0)

        val metrics = JSONArray()
        samples.forEach { s ->
            metrics.put(
                JSONObject()
                    .put("metric_type", s.metricType)
                    .put("value", s.value)
                    .put("recorded_at", s.recordedAt)
            )
        }
        val payload = JSONObject().put("metrics", metrics).toString()

        val url = URL("$SERVER_BASE_URL/api/connections/android-health/ingest")
        val connection = url.openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json")
            connection.setRequestProperty("Authorization", "Bearer $token")
            connection.outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }

            val code = connection.responseCode
            if (code in 200..299) {
                Result.success(samples.size)
            } else {
                val errorBody = connection.errorStream?.bufferedReader()?.readText() ?: "HTTP $code"
                Result.failure(Exception(errorBody))
            }
        } catch (e: Exception) {
            Result.failure(e)
        } finally {
            connection.disconnect()
        }
    }
}
