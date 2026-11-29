# Training Center verified metrics catalog

This is a validation workflow, not a list of assumed field names. Candidate fields must be confirmed from private D1 coverage/schema evidence before they are marked verified or used in dashboards.

| Metric | Source candidate | Unit | Aggregation | Validation state |
|---|---|---|---|---|
| Daily steps | daily_records | steps | sum / daily value | pending schema audit |
| Resting heart rate | daily_records | bpm | daily value; avoid summing | pending schema audit |
| Sleep duration | daily_records | minutes or seconds | daily value | pending unit verification |
| HRV | daily_records | Garmin-defined unit | daily value / trend | pending semantic verification |
| Body Battery | daily_records | points | daily value | pending |
| Stress | daily_records | Garmin scale | daily value | pending |
| Weight | daily_records or garmin_records | kg | daily value | pending unit / source validation |
| VO2 max | garmin_records or daily_records | ml/kg/min | latest / trend | pending |
| Activity distance | activities | metres (DB field) | sum per activity / week | DB field exists; semantic review pending |
| Activity duration | activities | seconds (DB field) | sum per activity / week | DB field exists; semantic review pending |
| Activity average HR | activities | bpm | activity-weighted only if suitable; otherwise distribution | DB field exists; semantic review pending |
| Activity max HR | activities | bpm | max | DB field exists; semantic review pending |

## Verification criteria
For every metric, record:
1. exact dataset and field path,
2. value type and examples from private audit evidence,
3. date coverage and missingness,
4. confirmed unit and conversion (if applicable),
5. sensible aggregation and its caveats,
6. test query and expected response shape.

Do not commit live schema audit exports, raw examples, token values, or user data to this repository.
