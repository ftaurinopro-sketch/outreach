package com.athleteos.healthsync

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.Vo2MaxRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

// One row per Health Connect reading, shaped exactly like the ingest
// endpoint's body: { metric_type, value, recorded_at }. metric_type values
// match src/lib/bodyMetrics/types.ts on the server.
data class MetricSample(
    val metricType: String,
    val value: Double,
    val recordedAt: String, // yyyy-MM-dd, device-local date
)

// Health Connect's HRV record is RMSSD, not Apple HealthKit's SDNN — a
// different computation of the same underlying signal. Stored in the same
// hrv_ms slot since the server has no separate column for it; worth knowing
// if you ever compare the two side by side.
object HealthConnectManager {
    private val DATE_FMT = DateTimeFormatter.ISO_LOCAL_DATE

    val PERMISSIONS = setOf(
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        HealthPermission.getReadPermission(HeartRateVariabilityRmssdRecord::class),
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(Vo2MaxRecord::class),
    )

    enum class Availability { AVAILABLE, NEEDS_UPDATE, UNAVAILABLE }

    fun availability(context: Context): Availability = when (
        HealthConnectClient.getSdkStatus(context)
    ) {
        HealthConnectClient.SDK_AVAILABLE -> Availability.AVAILABLE
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> Availability.NEEDS_UPDATE
        else -> Availability.UNAVAILABLE
    }

    fun client(context: Context): HealthConnectClient = HealthConnectClient.getOrCreate(context)

    fun requestPermissionsContract() =
        PermissionController.createRequestPermissionResultContract()

    suspend fun hasAllPermissions(context: Context): Boolean {
        val granted = client(context).permissionController.getGrantedPermissions()
        return granted.containsAll(PERMISSIONS)
    }

    // Reads the last `days` days (inclusive of today) and returns one sample
    // per reading, except steps which are summed per device-local day.
    suspend fun readRecent(context: Context, days: Long = 2): List<MetricSample> {
        val hc = client(context)
        val zone = ZoneId.systemDefault()
        val end = Instant.now()
        val start = end.minusSeconds(days * 24 * 60 * 60)
        val range = TimeRangeFilter.between(start, end)
        val samples = mutableListOf<MetricSample>()

        fun dateOf(instant: Instant) = DATE_FMT.format(instant.atZone(zone).toLocalDate())

        hc.readRecords(ReadRecordsRequest(WeightRecord::class, range)).records.forEach {
            samples += MetricSample("weight_kg", it.weight.inKilograms, dateOf(it.time))
        }

        hc.readRecords(ReadRecordsRequest(RestingHeartRateRecord::class, range)).records.forEach {
            samples += MetricSample("resting_hr", it.beatsPerMinute.toDouble(), dateOf(it.time))
        }

        hc.readRecords(ReadRecordsRequest(HeartRateVariabilityRmssdRecord::class, range)).records.forEach {
            samples += MetricSample("hrv_ms", it.heartRateVariabilityMillis, dateOf(it.time))
        }

        hc.readRecords(ReadRecordsRequest(Vo2MaxRecord::class, range)).records.forEach {
            samples += MetricSample("vo2max", it.vo2MillilitersPerMinuteKilogram, dateOf(it.time))
        }

        val stepsByDay = linkedMapOf<String, Long>()
        hc.readRecords(ReadRecordsRequest(StepsRecord::class, range)).records.forEach {
            val day = dateOf(it.startTime)
            stepsByDay[day] = (stepsByDay[day] ?: 0L) + it.count
        }
        stepsByDay.forEach { (day, count) -> samples += MetricSample("steps", count.toDouble(), day) }

        return samples
    }
}
