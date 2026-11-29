# Phase E · Training data catalog

**GET /training/catalog** returns a read-only, authenticated catalog of datasets in the two Garmin data stores.

Per dataset: record count, distinct date count, earliest/latest dates, empty-payload count. It does not expose raw payloads, identifiers, or example values.

Contract: `training-catalog-v1`. Intended to let Grafana/analysis clients discover data coverage without sharing sensitive record contents.

Live database validation and field/unit discovery remain pending. This endpoint is metadata only, not a verified semantic metric catalog.


## Completeness disclosure

Each source list is bounded to 500-dataset cap. The response exposes `completeness.datasetLimit`, `garminRecordsMayBeTruncated`, and `dailyRecordsMayBeTruncated` so clients can detect if either list reaches the cap. This does not guarantee full catalog coverage when the cap is reached.
