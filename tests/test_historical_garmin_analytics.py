#!/usr/bin/env python3
"""Regression tests for the read-only Garmin analytics views.

Uses synthetic fixtures only. No personal Garmin export is required.
"""
import json
import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SQL_FILE = ROOT / "sql" / "002_historical_garmin_analytics_views.sql"


def payload(dataset, key, date, raw):
    return (dataset, key, date, json.dumps(raw), "2026-12-07T00:00:00Z")


class AnalyticsViewsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(":memory:")
        cls.db.execute("""
            CREATE TABLE garmin_records (
                dataset TEXT NOT NULL,
                record_key TEXT NOT NULL,
                record_date TEXT,
                raw_json TEXT NOT NULL,
                retrieved_at TEXT
            )
        """)
        rows = [
            payload("daily_summaries", "daily:2026-01-01", "2026-01-01", {
                "movement": {"steps": {"value": 8123, "goal": 9000, "distanceInMeters": 6100}},
                "heartRate": {"minValue": 48, "maxValue": 155, "restingValue": 52},
                "calories": {"burnedActive": 500, "burnedResting": 1700, "burnedTotal": 2200},
                "intensityMinutes": {"moderate": 30, "vigorous": 10},
                "stress": {"avgLevel": 25, "maxLevel": 70},
                "bodyBattery": {"minValue": 20, "maxValue": 90, "chargedValue": 60, "drainedValue": 45},
                "pulseOx": {"avgValue": 97}, "respiration": {"avgValue": 14}
            }),
            payload("sleep", "sleep:2026-01-01", "2026-01-01", {
                "calendarDate": "2026-01-01", "sleepTimeSeconds": 27000,
                "deepSleepSeconds": 6000, "lightSleepSeconds": 15000,
                "remSleepSeconds": 6000, "awakeSleepSeconds": 900,
                "sleepScores": {"overall": {"value": 82, "qualifierKey": "GOOD"}},
                "sleepNeed": {"baseline": 28800, "actual": 27000}
            }),
            payload("daily_sleep_detail", "sleepdetail:2026-01-01", "2026-01-01", {
                "calendarDate": "2026-01-01", "sleepTimeSeconds": 27000
            }),
            payload("daily_sleep_detail", "sleepdetail:null", "2026-01-02", {
                "calendarDate": "2026-01-02", "sleepTimeSeconds": None
            }),
            payload("daily_hrv_detail", "hrvd:2026-01-01", "2026-01-01", {
                "hrvSummary": {"calendarDate": "2026-01-01", "lastNightAvg": 55,
                    "weeklyAvg": 52, "lastNight5MinHigh": 80, "status": "BALANCED",
                    "baseline": {"lowUpper": 45, "balancedLow": 46, "balancedUpper": 60}}
            }),
            payload("hrv", "hrv:2026-01-02", "2026-01-02", {
                "hrvSummaries": [
                    {"calendarDate": "2026-01-02", "lastNightAvg": 57,
                     "weeklyAvg": 53, "lastNight5MinHigh": 81, "status": "BALANCED",
                     "baseline": {"lowUpper": 45, "balancedLow": 46, "balancedUpper": 60}},
                    {"calendarDate": "2026-01-03", "lastNightAvg": 58}
                ]
            }),
            payload("weight", "weight:2026-01-01", "2026-01-01", {
                "dailyWeightSummaries": [{"allWeightMetrics": [
                    {"calendarDate": "2026-01-01", "date": 1767225600000,
                     "weight": 78000, "bmi": 24.6, "bodyFat": 20.0,
                     "bodyWater": 55.0, "boneMass": 3.2, "muscleMass": 59.0,
                     "sourceType": "MANUAL", "timestampGMT": 1767225600000,
                     "weightDelta": -200}
                ]}]
            }),
            payload("vo2_max", "vo2:archive-date", "2026-01-05", {
                "generic": {"calendarDate": "2026-01-04", "vo2MaxPreciseValue": 48.7,
                    "vo2MaxValue": 49, "sport": "RUNNING", "subSport": "GENERIC"}
            })
        ]
        cls.db.executemany("INSERT INTO garmin_records VALUES (?, ?, ?, ?, ?)", rows)
        cls.db.executescript(SQL_FILE.read_text(encoding="utf-8"))

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def scalar(self, sql):
        return self.db.execute(sql).fetchone()[0]

    def test_all_six_views_exist(self):
        names = {row[0] for row in self.db.execute(
            "SELECT name FROM sqlite_master WHERE type='view'"
        )}
        expected = {
            "vw_tc_daily_metrics", "vw_tc_sleep_metrics", "vw_tc_hrv_daily",
            "vw_tc_hrv_summaries", "vw_tc_weight_measurements",
            "vw_tc_vo2_measurements"
        }
        self.assertTrue(expected.issubset(names))

    def test_daily_metrics_extract_nested_values(self):
        self.assertEqual(self.scalar(
            "SELECT steps FROM vw_tc_daily_metrics"
        ), 8123)
        self.assertEqual(self.scalar(
            "SELECT resting_heart_rate_bpm FROM vw_tc_daily_metrics"
        ), 52)

    def test_sleep_keeps_sources_separate_and_omits_null_duration(self):
        self.assertEqual(self.scalar(
            "SELECT COUNT(*) FROM vw_tc_sleep_metrics"
        ), 2)
        sources = {r[0] for r in self.db.execute(
            "SELECT source_dataset FROM vw_tc_sleep_metrics"
        )}
        self.assertEqual(sources, {"sleep", "daily_sleep_detail"})

    def test_hrv_views_extract_daily_and_array_summaries(self):
        self.assertEqual(self.scalar("SELECT last_night_avg_ms FROM vw_tc_hrv_daily"), 55)
        self.assertEqual(self.scalar("SELECT COUNT(*) FROM vw_tc_hrv_summaries"), 2)

    def test_weight_explodes_measurements_and_converts_grams_to_kg(self):
        self.assertEqual(self.scalar("SELECT COUNT(*) FROM vw_tc_weight_measurements"), 1)
        self.assertAlmostEqual(self.scalar(
            "SELECT weight_kg FROM vw_tc_weight_measurements"
        ), 78.0)

    def test_vo2_uses_measurement_date_not_archive_date(self):
        row = self.db.execute(
            "SELECT measurement_date, archive_date, vo2_max FROM vw_tc_vo2_measurements"
        ).fetchone()
        self.assertEqual(row, ("2026-01-04", "2026-01-05", 49))

    def test_source_archive_is_unchanged(self):
        self.assertEqual(self.scalar("SELECT COUNT(*) FROM garmin_records"), 8)


if __name__ == "__main__":
    unittest.main(verbosity=2)
