-- Training Center: curated, read-only views over the immutable Garmin archive.
-- Safe/additive: no data writes, deletes, table rebuilds, or raw payload changes.
-- Apply only after review and a separate deployment decision.

CREATE VIEW IF NOT EXISTS vw_tc_daily_metrics AS
SELECT
  record_date AS metric_date,
  record_key,
  json_extract(raw_json, '$.movement.steps.value') AS steps,
  json_extract(raw_json, '$.movement.steps.goal') AS steps_goal,
  json_extract(raw_json, '$.movement.steps.distanceInMeters') AS steps_distance_m,
  json_extract(raw_json, '$.heartRate.minValue') AS heart_rate_min_bpm,
  json_extract(raw_json, '$.heartRate.maxValue') AS heart_rate_max_bpm,
  json_extract(raw_json, '$.heartRate.restingValue') AS resting_heart_rate_bpm,
  json_extract(raw_json, '$.calories.burnedActive') AS active_calories,
  json_extract(raw_json, '$.calories.burnedResting') AS resting_calories,
  json_extract(raw_json, '$.calories.burnedTotal') AS total_calories,
  json_extract(raw_json, '$.intensityMinutes.moderate') AS moderate_intensity_minutes,
  json_extract(raw_json, '$.intensityMinutes.vigorous') AS vigorous_intensity_minutes,
  json_extract(raw_json, '$.stress.avgLevel') AS stress_average,
  json_extract(raw_json, '$.stress.maxLevel') AS stress_maximum,
  json_extract(raw_json, '$.bodyBattery.minValue') AS body_battery_min,
  json_extract(raw_json, '$.bodyBattery.maxValue') AS body_battery_max,
  json_extract(raw_json, '$.bodyBattery.chargedValue') AS body_battery_charged,
  json_extract(raw_json, '$.bodyBattery.drainedValue') AS body_battery_drained,
  json_extract(raw_json, '$.pulseOx.avgValue') AS spo2_average,
  json_extract(raw_json, '$.respiration.avgValue') AS respiration_average,
  retrieved_at
FROM garmin_records
WHERE dataset = 'daily_summaries';

-- Keep sleep sources separate. The same calendar day can occur in both endpoints,
-- and null daily_sleep_detail payloads must not be interpreted as zero sleep.
CREATE VIEW IF NOT EXISTS vw_tc_sleep_metrics AS
SELECT
  record_date AS archive_date,
  record_key,
  json_extract(raw_json, '$.calendarDate') AS garmin_calendar_date,
  json_extract(raw_json, '$.sleepTimeSeconds') AS sleep_seconds,
  json_extract(raw_json, '$.napTimeSeconds') AS nap_seconds,
  json_extract(raw_json, '$.deepSleepSeconds') AS deep_sleep_seconds,
  json_extract(raw_json, '$.lightSleepSeconds') AS light_sleep_seconds,
  json_extract(raw_json, '$.remSleepSeconds') AS rem_sleep_seconds,
  json_extract(raw_json, '$.awakeSleepSeconds') AS awake_seconds,
  json_extract(raw_json, '$.avgSleepStress') AS sleep_stress_average,
  json_extract(raw_json, '$.avgHeartRate') AS sleep_heart_rate_average,
  json_extract(raw_json, '$.averageRespirationValue') AS respiration_average,
  json_extract(raw_json, '$.averageSpO2Value') AS spo2_average,
  json_extract(raw_json, '$.sleepScores.overall.value') AS sleep_score,
  json_extract(raw_json, '$.sleepScores.overall.qualifierKey') AS sleep_score_qualifier,
  json_extract(raw_json, '$.sleepNeed.baseline') AS sleep_need_baseline_seconds,
  json_extract(raw_json, '$.sleepNeed.actual') AS sleep_need_actual_seconds,
  dataset AS source_dataset,
  retrieved_at
FROM garmin_records
WHERE dataset IN ('sleep', 'daily_sleep_detail')
  AND json_valid(raw_json)
  AND json_type(raw_json) = 'object'
  AND json_extract(raw_json, '$.sleepTimeSeconds') IS NOT NULL;

CREATE VIEW IF NOT EXISTS vw_tc_hrv_daily AS
SELECT
  record_date AS archive_date,
  json_extract(raw_json, '$.hrvSummary.calendarDate') AS measurement_date,
  json_extract(raw_json, '$.hrvSummary.lastNightAvg') AS last_night_avg_ms,
  json_extract(raw_json, '$.hrvSummary.weeklyAvg') AS weekly_avg_ms,
  json_extract(raw_json, '$.hrvSummary.lastNight5MinHigh') AS last_night_5min_high_ms,
  json_extract(raw_json, '$.hrvSummary.status') AS hrv_status,
  json_extract(raw_json, '$.hrvSummary.baseline.lowUpper') AS baseline_low_upper,
  json_extract(raw_json, '$.hrvSummary.baseline.balancedLow') AS baseline_balanced_low,
  json_extract(raw_json, '$.hrvSummary.baseline.balancedUpper') AS baseline_balanced_upper,
  dataset AS source_dataset,
  record_key,
  retrieved_at
FROM garmin_records
WHERE dataset = 'daily_hrv_detail'
  AND json_valid(raw_json)
  AND json_type(raw_json) = 'object'
  AND json_extract(raw_json, '$.hrvSummary') IS NOT NULL;

-- The hrv endpoint contains arrays of summaries. Explode them while preserving
-- the source record key and each Garmin measurement date.
CREATE VIEW IF NOT EXISTS vw_tc_hrv_summaries AS
SELECT
  json_extract(item.value, '$.calendarDate') AS measurement_date,
  json_extract(item.value, '$.lastNightAvg') AS last_night_avg_ms,
  json_extract(item.value, '$.weeklyAvg') AS weekly_avg_ms,
  json_extract(item.value, '$.lastNight5MinHigh') AS last_night_5min_high_ms,
  json_extract(item.value, '$.status') AS hrv_status,
  json_extract(item.value, '$.baseline.lowUpper') AS baseline_low_upper,
  json_extract(item.value, '$.baseline.balancedLow') AS baseline_balanced_low,
  json_extract(item.value, '$.baseline.balancedUpper') AS baseline_balanced_upper,
  g.record_key AS source_record_key,
  g.record_date AS archive_date,
  g.retrieved_at
FROM garmin_records AS g,
     json_each(g.raw_json, '$.hrvSummaries') AS item
WHERE g.dataset = 'hrv'
  AND json_valid(g.raw_json)
  AND json_type(g.raw_json, '$.hrvSummaries') = 'array';

-- One row per scale measurement, not one row per daily summary.
CREATE VIEW IF NOT EXISTS vw_tc_weight_measurements AS
SELECT
  json_extract(metric.value, '$.calendarDate') AS measurement_date,
  json_extract(metric.value, '$.date') AS measurement_timestamp_ms,
  json_extract(metric.value, '$.weight') / 1000.0 AS weight_kg,
  json_extract(metric.value, '$.bmi') AS bmi,
  json_extract(metric.value, '$.bodyFat') AS body_fat_percent,
  json_extract(metric.value, '$.bodyWater') AS body_water_percent,
  json_extract(metric.value, '$.boneMass') AS bone_mass,
  json_extract(metric.value, '$.muscleMass') AS muscle_mass,
  json_extract(metric.value, '$.sourceType') AS source_type,
  json_extract(metric.value, '$.timestampGMT') AS timestamp_gmt_ms,
  json_extract(metric.value, '$.weightDelta') AS weight_delta,
  g.record_key AS source_record_key,
  g.record_date AS archive_date,
  g.retrieved_at
FROM garmin_records AS g,
     json_each(g.raw_json, '$.dailyWeightSummaries') AS day,
     json_each(day.value, '$.allWeightMetrics') AS metric
WHERE g.dataset = 'weight'
  AND json_valid(g.raw_json)
  AND json_type(g.raw_json, '$.dailyWeightSummaries') = 'array';

-- Garmin VO2 archive_date can be the retrieval/grouping date, not the measurement date.
-- Always use generic.calendarDate for longitudinal VO2 analysis.
CREATE VIEW IF NOT EXISTS vw_tc_vo2_measurements AS
SELECT
  json_extract(raw_json, '$.generic.calendarDate') AS measurement_date,
  json_extract(raw_json, '$.generic.vo2MaxPreciseValue') AS vo2_max_precise,
  json_extract(raw_json, '$.generic.vo2MaxValue') AS vo2_max,
  json_extract(raw_json, '$.generic.sport') AS sport,
  json_extract(raw_json, '$.generic.subSport') AS sub_sport,
  record_date AS archive_date,
  record_key,
  retrieved_at
FROM garmin_records
WHERE dataset = 'vo2_max'
  AND json_valid(raw_json)
  AND json_extract(raw_json, '$.generic.calendarDate') IS NOT NULL;
