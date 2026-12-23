# AUmustship

Live shop-floor dashboard for items left to ship before Wednesday, Dec 23, 2026 at 5:30 PM CST.

The page polls `GET /api/status` every 30 seconds and updates in place. The countdown ticks every second.

## Status API

`GET /api/status` is public and returns:

```json
{
  "itemsLeft": 6618,
  "deadline": "2026-12-23T17:30:00-06:00",
  "topCategories": [
    { "name": "Layflat", "left": 2451 },
    { "name": "Hardcover", "left": 2234 },
    { "name": "7x7s (Everyday Photo Book)", "left": 954 },
    { "name": "Signature Layflat", "left": 871 }
  ],
  "asOf": "Monday, Dec 21, 2026 at 11:22 AM CST",
  "updatedAt": "2026-12-21T17:22:00.000Z"
}
```

`POST /api/status` writes a new snapshot. Send `Authorization: Bearer <MUST_SHIP_WRITE_TOKEN>` and JSON. If `MUST_SHIP_WRITE_TOKEN` is unset, the route falls back to `UPDATE_API_TOKEN`. Leading and trailing whitespace on the token is ignored. `deadline` is optional; when omitted, the stored deadline is left unchanged.

```json
{
  "itemsLeft": 6618,
  "topCategories": [
    { "name": "Layflat", "left": 2451 },
    { "name": "Hardcover", "left": 2234 },
    { "name": "7x7s (Everyday Photo Book)", "left": 954 },
    { "name": "Signature Layflat", "left": 871 }
  ],
  "asOf": "Monday, Dec 21, 2026 at 11:22 AM CST",
  "deadline": "2026-12-23T17:30:00-06:00"
}
```

A successful write returns `200 OK` with the same JSON shape as `GET /api/status`.
