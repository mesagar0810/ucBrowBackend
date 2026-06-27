# Neoperk → UC Core: Soil Data Ingest API

This endpoint accepts a soil-scan payload from Neoperk and stores it as-is. One
HTTP `POST` per soil sample.

## Endpoint

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `https://<UC_CORE_HOST>/integrations/neoperk/ingest` |
| **Content-Type** | `application/json` |
| **Auth** | HTTP Basic |

> Replace `<UC_CORE_HOST>` with the host shared with you. Please call the
> endpoint over **HTTPS** so credentials and farmer details are encrypted in
> transit.

## Authentication

HTTP Basic Auth. Send an `Authorization` header with base64 of
`username:password`:

```
Authorization: Basic <base64(username:password)>
```

Credentials (shared separately / securely):

| Field | Value |
|---|---|
| Username | `neoperk_ingest` |
| Password | `neoperk_secure_key_2026` |

A missing/invalid header or wrong credentials returns **401**.

## Request body

Any JSON **object** (key/value). The full object is stored verbatim — unknown
or new fields are accepted and preserved, `null` values are fine. The body must
be a JSON object (not an array, string, or number), otherwise the API returns
**400**.

### Example payload

```json
{
  "project_id": "TT00",
  "sample_id": "TT000389",
  "scanner_sync_date": "23-02-2026",
  "scanner_sync_time": "22:20:05",
  "avl_n": "114.21",
  "avl_p": "11.56",
  "avl_k": "471.87",
  "avl_ca": "4",
  "avl_mg": "5",
  "avl_na": null,
  "avl_cu": "0.13",
  "avl_zn": "0.56",
  "avl_fe": "4.42",
  "avl_mn": "13.61",
  "avl_boron": "0.25",
  "avl_ec": "0.26",
  "avl_ph": "8.09",
  "avl_oc": "0.57",
  "avl_som": null,
  "avl_caco3": null,
  "avl_co3": null,
  "avl_hco3": null,
  "avl_so4": "68.39",
  "avl_no3": null,
  "avl_nh4": null,
  "avl_mo": null,
  "avl_cl": null,
  "na": null,
  "total_n": null,
  "operator_sync_date": "24-02-2026",
  "operator_sync_time": "06:39:58",
  "previous_yield_per_acre": null,
  "farm_area": null,
  "is_report_generated": true,
  "reports_delivered": true,
  "report_generation_date": "2026-05-03T10:18:17.771Z",
  "previous_fertilizer": "DAP",
  "block": "",
  "state": "Maharashtra",
  "operator_user": "USER-FA727A56",
  "operator_note": "jalgaon supe tal bar",
  "additional_notes": "",
  "farmer_name": "gauri khomne",
  "village": "jalgaon supe ",
  "district": "Pune",
  "mobile_number": "9712255189",
  "farmer_whatsapp_number": "9718255189",
  "soil_test_report_url": "SIGNED URL HERE",
  "data_source": null,
  "scanner_device": "NSD2",
  "location_coordinates": "0.0 0.0",
  "scanner_user": "USER-C65E7FAF",
  "scanner_note": "jarod, Vadodara ",
  "scanner_farmer_name": "IPL biologicals ltd.",
  "scanner_farmer_number": "8408816899",
  "upcoming_crop_cycle": "मका"
}
```

## Responses

### `201 Created` — stored

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Resource created successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "source": "NEOPERK",
    "receivedAt": "2026-06-16T10:30:00.000Z"
  },
  "timestamp": "2026-06-16T10:30:00.000Z",
  "path": "/integrations/neoperk/ingest"
}
```

- `data.id` — unique id of the stored record (use it for your own
  reconciliation).
- `data.receivedAt` — server time the payload was received.

### `400 Bad Request` — body is not a JSON object

```json
{ "success": false, "statusCode": 400, "message": "A JSON object payload is required" }
```

### `401 Unauthorized` — missing/invalid credentials

```json
{ "success": false, "statusCode": 401, "message": "Invalid credentials" }
```

## Example (curl)

```bash
curl -X POST "https://<UC_CORE_HOST>/integrations/neoperk/ingest" \
  -u "neoperk_ingest:neoperk_secure_key_2026" \
  -H "Content-Type: application/json" \
  -d @payload.json
```

(`curl -u user:pass` builds the Basic auth header automatically.)

## Notes

- **One request per sample.** Send each soil sample as its own `POST`.
- **Raw & immutable.** The payload is stored exactly as received; we do not
  transform it. Adding new fields later requires no change on our side.
- **Retries.** A non-`2xx` response (or network error) can be retried safely.
  Note that retries currently create separate stored records; include a stable
  `sample_id` in the payload so duplicates can be reconciled.
- **`soil_test_report_url`.** Send a working (signed) URL; we store the string
  as-is.
