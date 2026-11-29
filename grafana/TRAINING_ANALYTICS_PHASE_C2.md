# Phase C2 · Daily archive metadata aggregation

The normalized summary now groups daily_records by date and dataset and returns record counts plus latest update timestamps. This reduces redundant rows in dashboard tables while retaining metadata only.

The route declares a 5000-group ceiling and sets dailyRecordGroupsMayBeTruncated when the ceiling is reached. It does not claim completeness if that ceiling is reached. Activity aggregates remain date-bounded.

A contract test asserts grouping, disclosure of the cap and absence of raw payload reads in the summary route.
