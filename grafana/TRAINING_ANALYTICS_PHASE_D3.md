# Phase D3 · Activity table source

Panel 8 is wired to the bounded, read-only paginated endpoint:

`/training/activities?from=$from&to=$to&limit=200`

The endpoint returns activity summary fields and pagination metadata without raw payloads. Infinity query mapping remains a live validation item.
