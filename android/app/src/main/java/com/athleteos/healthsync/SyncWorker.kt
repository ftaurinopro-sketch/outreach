package com.athleteos.healthsync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.Constraints
import java.time.Instant
import java.time.Duration
import java.util.concurrent.TimeUnit

class SyncWorker(appContext: Context, params: WorkerParameters) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val accessToken = TokenStore.getValidAccessToken(applicationContext) ?: return Result.failure()

        if (HealthConnectManager.availability(applicationContext) != HealthConnectManager.Availability.AVAILABLE) {
            return Result.retry()
        }
        if (!HealthConnectManager.hasAllPermissions(applicationContext)) {
            // Permissions were revoked since last run — nothing to do until
            // the user re-grants them from the app.
            return Result.failure()
        }

        val samples = HealthConnectManager.readRecent(applicationContext)
        val sendResult = IngestApi.send(accessToken, samples)

        return if (sendResult.isSuccess) {
            TokenStore.setLastSync(applicationContext, Instant.now().toString())
            Result.success()
        } else {
            Result.retry()
        }
    }

    companion object {
        private const val UNIQUE_WORK_NAME = "athlete_os_health_sync"

        // Once a day — Health Connect data doesn't need tighter cadence for
        // a recovery/body-metrics dashboard, and it's gentler on battery.
        fun enablePeriodic(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = PeriodicWorkRequestBuilder<SyncWorker>(Duration.ofHours(24))
                .setConstraints(constraints)
                .setBackoffCriteria(androidx.work.BackoffPolicy.LINEAR, 30, TimeUnit.MINUTES)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                UNIQUE_WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                request,
            )
        }

        fun disablePeriodic(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(UNIQUE_WORK_NAME)
        }
    }
}
