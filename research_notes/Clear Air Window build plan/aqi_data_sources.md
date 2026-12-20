# Air-quality data sources for a "nearby AQ stations for campus cricket grounds" app (India winter smog), Dec 2026

Scope: data sources a developer can call from an AWS Lambda within 1-2 days, with station-level readings, last-reported timestamps, hourly forecasts, and Indian NAQI conversion. I ran live curl tests on 2026-12-19 (about 15:30 IST) from this machine. The results are marked **[LIVE TEST]**, and the source link is the exact request URL (with keys redacted where needed).

---

## 1. OpenAQ API v3: nearby stations, latest values, timestamps, key, limits

### Takeaway
OpenAQ v3 is the cleanest station-level "nearby" API. `GET /v3/locations?coordinates=lat,lon&radius=<=25000` returns stations with `datetimeLast`, and `GET /v3/locations/{id}/latest` returns per-sensor values with UTC and local datetimes. It requires a free API key sent in the `X-API-Key` header and allows 60 requests/min and 2,000/hour. v1 and v2 were retired in January 2025.

### Cited Findings
- **Auth is mandatory.** **[LIVE TEST]** A keyless request returns `HTTP/2 401` with `{"message": "Unauthorized. A valid API key must be provided in the X-API-Key header."}`. The request was `https://api.openaq.org/v3/locations?coordinates=28.61,77.21&radius=10000&limit=2`, served via CloudFront PoP DEL54.
- **Free tier rate limits:** 60 requests per minute and 2,000 per hour, scoped to the user's API key. Higher limits are available under a custom agreement (info@openaq.org). Sign up at explore.openaq.org/register. — [OpenAQ rate limits](https://docs.openaq.org/using-the-api/rate-limits)
- **Rate-limit headers:** `x-ratelimit-limit`, `x-ratelimit-used`, `x-ratelimit-remaining` and `x-ratelimit-reset`. Exceeding the limit returns HTTP 429, and repeated violations can lead to a temporary or permanent ban. — [OpenAQ rate limits](https://docs.openaq.org/using-the-api/rate-limits)
- **Geospatial query:** `coordinates` takes latitude first ("Y,X or latitude,longitude"), and `radius` is in meters with a **maximum of 25,000**. Both must be present. You cannot combine them with `bbox` (HTTP 422). `bbox` is `minLon,minLat,maxLon,maxLat`. Example: `?coordinates=35.14942,136.90610&radius=12000`. — [OpenAQ geospatial](https://docs.openaq.org/using-the-api/geospatial)
- **Location endpoints:** `GET /v3/locations`, `/v3/locations/{id}`, `/v3/locations/{id}/latest`, `/v3/locations/{id}/sensors` and `/v3/locations/{id}/flags`. — [OpenAQ locations](https://docs.openaq.org/resources/locations)
- **Location object fields:** `id`, `name`, `locality`, `timezone`, `country`, `owner`, `provider`, `isMobile`, `isMonitor`, `instruments`, `sensors[]` (each with `id`, `name`, `parameter{id,name,units,displayName}`), `coordinates`, `licenses`, `bounds`, `distance`, `datetimeFirst` and `datetimeLast`. Both datetime fields use the form `{"utc": "...Z", "local": "...+offset"}`. — [OpenAQ locations](https://docs.openaq.org/resources/locations)
- **`/latest` response:** an array with one entry per sensor, shaped `{"datetime":{"utc":"2024-09-25T22:00:00Z","local":"2024-09-25T16:00:00-06:00"},"value":29.0,"coordinates":{...},"sensorsId":3919,"locationsId":2178}`. There is also `GET /v3/parameters/{id}/latest`, which returns the latest value across all sensors for one parameter. — [OpenAQ latest](https://docs.openaq.org/resources/latest)
- **`/latest` freshness caveat:** "latest" is the last value in the series, which is not necessarily the most recent measurement OpenAQ ingested. Some providers report out of time order, so polling `/latest` does not guarantee complete coverage. — [OpenAQ latest](https://docs.openaq.org/resources/latest)
- **Unit IDs in `/latest`:** results carry only `sensorsId`, not the parameter name. You have to join with `location.sensors[]` (or call `/v3/locations/{id}/sensors`) to know which value is PM2.5. Per-sensor `datetimeLast` lives on the sensors resource. — [OpenAQ latest (search summary)](https://docs.openaq.org/resources/latest); [sensors](https://docs.openaq.org/resources/sensors)
- **India example:** OpenAQ's quick start uses location ID **8118** ("New Delhi", timezone Asia/Kolkata). — [OpenAQ quick start](https://docs.openaq.org/using-the-api/quick-start)
- **v1/v2 retired:** v1 and v2 were retired in January 2025, and requests to them return a "gone" status. — [OpenAQ errors/gone](https://docs.openaq.org/errors/gone). A third-party package says v2 stopped as of 1 Feb 2025. — [airpurifyr](https://github.com/numbats/airpurifyr)

### Inferences
- **Lambda call budget:** a nearby-stations call costs 1 request for locations plus N requests for `/latest`, one per station. Five grounds × 5 stations every 15 min is about 120 calls/hour, well under 2,000/hour. Cache per `locationsId` in DynamoDB or S3 for about 15-30 min.
- **Staleness check:** compare `datetimeLast.utc` (or `/latest` `datetime.utc`) with `now`. Mark a station "stale" if it is more than 2-3 hours old, because Indian CAAQMS feeds drop out often.
- **Upstream data:** OpenAQ values for Indian stations are hourly concentrations (µg/m³), not AQI. The app must compute NAQI itself (see section 6).

### Gaps
- I could not confirm from OpenAQ docs which Indian providers (CPCB CAAQMS, AirNow/US Embassy, low-cost networks) are ingested, how many Indian stations exist, or the typical ingestion lag for CPCB stations. Docs pages fetched did not state it, and the keyless live test was blocked by 401. Get a key and run `GET /v3/locations?iso=IN&limit=1000` (or `countries_id`) to check coverage and `datetimeLast` lag.
- The `/latest` query params (`datetime_min`, `limit`) were not confirmed from the docs page.

---

## 2. CPCB via data.gov.in: "Real time Air Quality Index from various locations"

### Takeaway
This is the official CPCB feed: resource ID `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`, one row per station per pollutant, with `last_update` plus min/avg/max. It is free with a data.gov.in key and updated hourly. In practice it is fragile. Every value is a string, the timestamp is `DD-MM-YYYY HH:MM:SS` with no timezone (IST), the sample key is capped at 10 rows, filters on city or state returned nothing in my test, the full feed held only about 94 rows at test time, and paginated calls timed out.

### Cited Findings
- **Endpoint:** `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=<KEY>&format=json&limit=N&offset=M`. Org: MoEFCC / Central Pollution Control Board. **[LIVE TEST]** Response metadata: `"title": "Real time Air Quality Index from various locations"`, `"updated_date": "2026-12-18T21:02:48Z"`, `"version": "2.2.0"`. — [data.gov.in API](https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=SAMPLE&format=json&limit=3); [dataset page](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations)
- **Granularity:** hourly, with CPCB as the reference source. — [dataset page](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations)
- **Field schema** **[LIVE TEST]**: `country`, `state`, `city`, `station`, `last_update`, `latitude`, `longitude`, `pollutant_id`, `pollutant_min` (record key **`min_value`**), `pollutant_max` (**`max_value`**), `pollutant_avg` (**`avg_value`**). All fields are typed `keyword` (string). The field list gives display names, but the records use the `*_value` keys.
- **Example record** **[LIVE TEST]**: `{"country":"India","state":"Andhra Pradesh","city":"Ongole","station":"Jakrama Nagar, Ongole - APPCB","last_update":"19-12-2026 15:00:00","latitude":"15.499868","longitude":"80.046599","pollutant_id":"PM2.5","min_value":"22","max_value":"295","avg_value":"54"}`. Pollutant IDs seen: `PM2.5`, `PM10`, `NO2`, `NH3`, `SO2`, `OZONE` (CO is presumably present too). — [live request](https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=SAMPLE&format=json&limit=4)
- **Freshness** **[LIVE TEST]**: at about 15:20-15:30 IST, all rows showed `last_update` "19-12-2026 15:00:00", so the lag was under 1 hour on the hour boundary.
- **Sample key cap** **[LIVE TEST]**: the public sample key (`579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b`) returned only 10 records even with `limit=4000`. A community tutorial confirms that the sample key "has a limitation of 10 records it can fetch at a single run". A personal key comes from data.gov.in → Dashboard → My Account. — [ListenData tutorial](https://www.listendata.com/2022/07/pollution-in-india-real-time-aqi-data.html)
- **Reliability problems observed** **[LIVE TEST]**:
  - `filters[city]=Delhi`, `filters[state]=Delhi`, `filters[city]=Patna` and `filters[state]=Uttar_Pradesh` all returned `total: 0`.
  - Unfiltered `total` was only 92-94 rows across two calls minutes apart. A full national feed (hundreds of stations × about 7 pollutants) would be thousands of rows, so the feed was partial or mid-refresh at that moment.
  - A paginated loop hit a 30 s socket read timeout.
- **No history:** the API does not return historical AQI, only the current hourly snapshot. — [ListenData tutorial](https://www.listendata.com/2022/07/pollution-in-india-real-time-aqi-data.html)
- **Related resource:** "Sameer (National Air Quality Index)" is a separate data.gov.in resource. — [data.gov.in Sameer](https://www.data.gov.in/resource/sameer-national-air-quality-index)

### Inferences
- **Field meanings:** `avg_value` is most likely the 24-hour running average used for the sub-index. `min_value`/`max_value` look like min/max hourly values over that window (Ongole PM2.5 min 22, max 295, avg 54). If so, `avg_value` can be plugged straight into the NAQI sub-index formula. Verify before relying on it.
- **Lambda integration:** the robust pattern is a scheduled Lambda (EventBridge, hourly at about :20). It pulls the whole feed with a personal key and `limit=` large, retries with backoff, and filters by lat/lon distance locally (lat/lon are strings, so parse them). Store a snapshot in S3/DynamoDB and serve the app from there. Do not call data.gov.in on the user request path.
- **Filter keys:** filter values probably need the exact case and spelling in the feed (for example state "Delhi", city "Delhi"). The 0 results might also come from feed incompleteness, so verify with a full key.

### Gaps
- I could not reach an official rate-limit figure for personal data.gov.in keys. The official API docs and issue tracker were not found.
- Whether `avg_value` is a 24 h average or hourly is not officially documented in sources I reached.
- The full station count when the feed is healthy, and how often it is empty or partial, were not established. A one-time test cannot settle this, so monitor it over several hours.

---

## 3. WAQI / aqicn.org API

### Takeaway
WAQI offers `/feed/geo:lat;lng/` (nearest station) and `/map/bounds?latlng=` (all stations in a box) with a `time` object. It needs a free token, and the "demo" token only returns Shanghai. Values are on the **US EPA** scale (Indian stations converted since 2016), not Indian NAQI. The terms bar paid apps and redistributing cached data, and require attribution to WAQI and the originating EPA (for example CPCB).

### Cited Findings
- **Demo token** **[LIVE TEST]**:
  - `https://api.waqi.info/feed/geo:28.61;77.21/?token=demo` (Delhi) returned **Shanghai** (`idx 1437`), so the demo token ignores geo.
  - `https://api.waqi.info/map/bounds?token=demo&latlng=28.4,76.9,28.9,77.4` returned `{"status":"error","data":"Invalid key"}`.
  - A wrapper's documentation also says the demo token only works for Shanghai. — [aqicn-api npm](https://www.npmjs.com/package/aqicn-api)
- **Feed response shape** **[LIVE TEST]**:
  - Top level: `{"status":"ok","data":{"aqi":34,"idx":1437,"attributions":[{url,name}...],"city":{"geo":[lat,lon],"name":...,"url":...},"dominentpol":"pm25","iaqi":{"pm25":{"v":34},"pm10":{"v":6},"no2":{"v":10.1},"t":{"v":5},"h":{"v":86},"w":{"v":7.7},...},"time":{"s":"2026-12-19 17:00:00","tz":"+08:00","v":1797699600,"iso":"2026-12-19T17:00:00+08:00"},"forecast":{"daily":{"pm25":[{"avg":82,"day":"2026-12-19","max":121,"min":44},...],"pm10":[...],"uvi":[...]}},"debug":{"sync":"..."}}}`.
  - The key is spelled `dominentpol` (sic).
  - `iaqi` values are per-pollutant **AQI sub-indices**, not concentrations.
  - The forecast is **daily** (avg/min/max), not hourly.
  - Source: [live request](https://api.waqi.info/feed/shanghai/?token=demo)
- **Endpoints:** a `/map/bounds/` GET takes `latlng` (lat1,lng1,lat2,lng2) and `token`. — [apis.io WAQI Map API](https://apis.io/apis/waqi/waqi-map-api/). The official page lists geolocation by lat/lng or IP, map-bounds queries, search, and 3-8 day forecasts. — [aqicn API](https://aqicn.org/api/doc/)
- **Quota:** the official API page says "1,000 requests per second". — [aqicn API](https://aqicn.org/api/doc/). The ToS page says "max 1000 (one thousand) requests per minute (~16RPS) and with burst up to 60 requests". — [aqicn ToS](https://aqicn.org/api/tos/). **These conflict, so plan for the stricter 1,000/min.**
- **Terms of use:** "The data can not be used in paid applications or services." "The data can not be redistributed as cached or archived data." "Attribution to the World Air Quality Index Project as well as originating EPA is mandatory." For-profit public use needs an explicit agreement, and non-profit public use needs prior notice by email. — [aqicn ToS](https://aqicn.org/api/tos/)
- **AQI scale:** since 8 Jan 2016 WAQI has used a scale aligned with the US EPA standard for all Indian stations. DPCC New Delhi stations were already on US EPA. A PM2.5 NAQI of 500 is about 420 on US EPA. Portal values capped at 500 NAQI therefore top out at 420 in WAQI. DPCC stations report uncapped raw concentrations. — [aqicn India NAQI FAQ](https://aqicn.org/faq/2015-05-15/india-national-air-quality-index)
- **Why AQI numbers differ:** news coverage notes that private apps often convert hourly or near-real-time concentrations using the US formula, while CPCB uses a 24-h rolling average. This makes the same city show very different "AQI" numbers. — [Business Today, Nov 2026](https://www.businesstoday.in/india/story/one-delhi-two-aqi-numbers-why-government-and-private-platforms-show-such-different-pollution-readings-566462-2026-11-09); [Outlook India](https://www.outlookindia.com/national/why-delhis-pollution-gets-three-different-aqi-scores)

### Inferences
- **Hackathon fit:** a free hackathon app is probably fine under the ToS (non-paid, attribution shown, notify by email if public). The "no redistribution as cached data" clause, however, conflicts with a DynamoDB cache-and-serve design. Keep caches short-lived and internal.
- **Unit mismatch:** because `iaqi.pm25.v` is a US-EPA sub-index, mixing WAQI numbers with NAQI computed from CPCB or OpenAQ concentrations will confuse users. Either back-convert US AQI to µg/m³ (piecewise inverse of the EPA breakpoints) or show WAQI only as a cross-check.
- **Timestamp handling:** `time.iso` (or `time.v` epoch + `time.tz`) gives the station's last-reported time directly.

### Gaps
- The official `/json-api/doc/` page rendered only "Loading..." to the fetcher, so exact optional params (for example `networks=` on map/bounds) and the map/bounds response fields (`station.time`?) are unconfirmed. Test with a real token.

---

## 4. Other sources (modeled and forecast data, commercial, low-cost)

### Takeaway
For the "when to practice in the next 24-48 h" feature, **Open-Meteo Air Quality** is the zero-friction choice: no key, hourly PM2.5/PM10/US-AQI up to 7 days, from CAMS global at about 45 km. Expect it to be coarse and likely biased low for Indian winter smog, so use it for *relative* hour-to-hour timing rather than absolute values. **Google Air Quality API** gives a 500 m grid, current conditions, history and an hourly forecast up to 96 h, but needs billing.

### Cited Findings
- **Open-Meteo source data:** CAMS Global (0.4°, ~45 km, 3-hourly, 5-day forecast, updated every 12 h) and CAMS Europe (0.1°, Europe only). `forecast_days` is 0-7 (default 5) and `past_days` is 0-92. Hourly variables include `pm10`, `pm2_5`, `us_aqi` (+ per-pollutant), `european_aqi`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`, `dust`, `uv_index`. US AQI for PM2.5/PM10 uses **24-hour rolling averages**. — [Open-Meteo AQ docs](https://open-meteo.com/en/docs/air-quality-api)
- **Open-Meteo licence:** no key is needed for non-commercial use. Commercial use needs a key (`customer-` host prefix). Attribution to CAMS ENSEMBLE and Open-Meteo is required. — [Open-Meteo AQ docs](https://open-meteo.com/en/docs/air-quality-api)
- **Open-Meteo Delhi test** **[LIVE TEST]**: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.61&longitude=77.21&hourly=pm2_5,pm10,us_aqi&current=pm2_5,pm10,us_aqi,european_aqi&timezone=Asia%2FKolkata&forecast_days=2`
  - Response: `"current":{"time":"2026-12-19T15:30","interval":3600,"pm2_5":51.1,"pm10":53.1,"us_aqi":168,"european_aqi":68}`. The hourly `time[]` array runs from 2026-12-19T00:00 to 2026-12-20T23:00 in local time without an offset, with `utc_offset_seconds: 19800`.
  - Hourly PM2.5 early that day was 90-113 µg/m³.
  - The grid point snapped to 28.6, 77.2.
- **Open-Meteo Patna test** **[LIVE TEST]**: lat 25.6, lon 85.1 with `forecast_days=5` returned 120 hourly steps (to 2026-12-23T23:00 IST) and current `pm2_5: 83.8`, `us_aqi_pm2_5: 232`. — [live request](https://air-quality-api.open-meteo.com/v1/air-quality?latitude=25.6&longitude=85.1&current=pm2_5,pm10,us_aqi_pm2_5&hourly=pm2_5&forecast_days=5&domains=cams_global&timezone=Asia%2FKolkata)
- **Google Air Quality API:** endpoints are `currentConditions:lookup`, `forecast:lookup` (hourly, **up to 96 hours**), `history:lookup` (up to 30 days hourly) and `heatmapTiles`. Resolution is "500 x 500 meters". — [Google AQ overview](https://developers.google.com/maps/documentation/air-quality/overview)
- **Google billing and limits:** pay-as-you-go, with an API key and billing enabled. The QPM limit is 6,000 requests/min per method. The $200 monthly credit was replaced by per-SKU free usage thresholds from about March 2025. — [Google AQ usage & billing](https://developers.google.com/maps/documentation/air-quality/usage-and-billing?authuser=9)
- **WAQI daily forecast** **[LIVE TEST]**: WAQI feeds include daily (not hourly) PM2.5/PM10 forecasts (avg/min/max per day), as seen in the Shanghai sample above.

### Inferences
- **Open-Meteo resolution:** at about 45 km, all grounds in one city get essentially the same Open-Meteo value. It cannot rank nearby grounds; only stations can. Use it to pick the **time window**, typically the afternoon dip when the boundary layer is deepest. Station data then picks the **place**.
- **Low bias suspicion:** the Delhi CAMS "current" PM2.5 of about 51 µg/m³ at 15:30 IST in mid-December looks low against typical Delhi winter station readings. I did not fetch a station value to compare (OpenAQ needed a key and the CPCB feed had no Delhi rows), so this is a suspicion only.
- **Google vs. Open-Meteo:** Google AQ is the best "fill the gap where no station exists" option at 500 m, but billing setup and cost make it a stretch goal for a 1-2 day build.

### Gaps (not researched within the tool budget; no sourced claims)
- **Google local index:** whether Google AQ supports an Indian local index (the `ind_cpcb` code is widely cited but I did not verify it), its India pricing per 1,000 calls, and its free cap.
- **IQAir/AirVisual API:** free "Community" tier limits, nearest-city vs. station endpoints, US AQI.
- **PurpleAir:** points-based paid API with sparse India coverage. **Sensor.Community:** open low-cost sensor JSON, sparse in India. I did not verify either.
- **Copernicus CAMS ADS:** direct GRIB/NetCDF access needs a CDS/ADS account. It is too heavy for 1-2 days; Open-Meteo wraps it.
- **SAFAR/IITM:** no public documented API found or checked. Also check SAFAR's current status, since reports suggest it was being wound down in favour of IITM's AQEWS, which is unverified.
- **Forecast accuracy:** no sourced numbers for CAMS or Google accuracy in Indian winter smog.

---

## 5. Hourly forecasts for picking a practice slot (24-48 h)

### Takeaway
Only two sources give **hourly** AQ forecasts without heavy setup: Open-Meteo (CAMS, no key, up to 7 days, ~45 km) and Google AQ (up to 96 h, 500 m, billed). WAQI gives only daily forecasts. CPCB/data.gov.in and OpenAQ give observations only.

### Cited Findings
- Open-Meteo: hourly to `forecast_days` ≤ 7. The global CAMS input is 3-hourly and updated every 12 h. — [Open-Meteo AQ docs](https://open-meteo.com/en/docs/air-quality-api). **[LIVE TEST]** returned 48 hourly values for `forecast_days=2` and 120 for 5.
- Google AQ `forecast:lookup`: hourly, up to 96 h. — [Google AQ overview](https://developers.google.com/maps/documentation/air-quality/overview)
- WAQI: `forecast.daily.pm25/pm10/uvi` with `avg`/`min`/`max` per `day`. **[LIVE TEST]** — [live request](https://api.waqi.info/feed/shanghai/?token=demo)
- data.gov.in CPCB feed: current snapshot only, no history or forecast. — [ListenData tutorial](https://www.listendata.com/2022/07/pollution-in-india-real-time-aqi-data.html)

### Inferences
- **Hybrid scoring:** take the latest station PM2.5 (CPCB or OpenAQ) as the "now" anchor. Compute the ratio of the Open-Meteo forecast hour to the Open-Meteo current hour, and apply it to the station anchor. This bias-corrects the coarse model. It is a simple heuristic, not validated.
- **Averaging choice:** for a 2-hour practice slot, rank hours by the **hourly** PM2.5 forecast, not the 24-h-averaged `us_aqi`. The 24-h average smooths away the intraday dip you are trying to find.

### Gaps
- No sourced skill scores for CAMS hourly PM2.5 forecasts over the Indo-Gangetic Plain in winter.

---

## 6. Indian National AQI (NAQI): breakpoints, sub-index, categories, vs. US AQI

### Takeaway
NAQI has six categories. Sub-indices use 24-h averages for PM, and the overall AQI is the highest sub-index. The PM2.5 breakpoints are much lower than the US EPA's at the clean end but compress the severe end (PM2.5 > 250 = Severe 401-500). For the same air, WAQI or US-style numbers will differ from CPCB/Sameer numbers.

### Cited Findings
- **Breakpoint table (µg/m³, 24-h):** — [IES Arthapedia, NAQI](https://ies.gov.in/arthapedia/concept/national-air-quality-index)

  | Category | AQI | PM10 | PM2.5 |
  |---|---|---|---|
  | Good | 0-50 | 0-50 | 0-30 |
  | Satisfactory | 51-100 | 51-100 | 31-60 |
  | Moderately polluted | 101-200 | 101-250 | 61-90 |
  | Poor | 201-300 | 251-350 | 91-120 |
  | Very poor | 301-400 | 351-430 | 121-250 |
  | Severe | 401-500 | 430+ | 250+ |

  The same table covers NO2, O3 (8-h), CO (8-h, mg/m³), SO2, NH3 and Pb.
- **Overall AQI:** the worst sub-index. It requires at least 3 pollutants, one of which must be PM2.5 or PM10. Each sub-index needs at least 16 hours of data. Sub-indices use 24-h averages (8-h for CO and O3). — [IES Arthapedia](https://ies.gov.in/arthapedia/concept/national-air-quality-index)
- **Sub-index formula:** linear interpolation within the category. The source's worked example: PM2.5 = 150 → 300 + (150 − 120) × 100/130 ≈ 323. — [IES Arthapedia](https://ies.gov.in/arthapedia/concept/national-air-quality-index). Use the standard form `I = I_lo + (C − BP_lo) × (I_hi − I_lo) / (BP_hi − BP_lo)`. Note that the source's second example ("30 + (45−30)×50/30 = 75") has an arithmetic or typo error. The correct result for 45 µg/m³ is about 74-75, using 51 + (45−31)×49/29 ≈ 74.7 or 50 + 15×50/30 = 75.
- **Category names:** Good, Satisfactory, Moderately Polluted, Poor, Very Poor, Severe. A 2026 PIB document lists ranges Good 0-50, Satisfactory 51-100, Moderate 101-200, Poor 201-300, consistent with the table above. — [PIB doc, Sep 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/sep/doc_9816_20260907_20291701.pdf) (from search snippet)
- **NAQI vs. US EPA:**
  - A PM2.5 NAQI of 500 is about 420 US AQI.
  - The category mapping differs: US "Moderate" (51-100) corresponds to NAQI "Satisfactory", and US 100-150 "Unhealthy for Sensitive Groups" corresponds to NAQI "Moderate".
  - Source: [aqicn India NAQI FAQ](https://aqicn.org/faq/2015-05-15/india-national-air-quality-index)
- **Averaging difference:** CPCB uses rolling 24-h averages, while many apps apply the US formula to hourly values. Indian public numbers therefore differ across platforms. — [Business Today, Nov 2026](https://www.businesstoday.in/india/story/one-delhi-two-aqi-numbers-why-government-and-private-platforms-show-such-different-pollution-readings-566462-2026-11-09)

### Inferences
- **Practice-slot index:** for choosing a practice slot, compute an "instant NAQI-equivalent" from **hourly** PM2.5 using the same breakpoints. Label it clearly as not the official 24-h AQI.
- **Severe cap:** for PM2.5 > 250 (Severe), NAQI interpolates 401-500 over 250-380 under the common CPCB convention. Cap the display at 500.

### Gaps
- **Official colours:** I could not fetch the official CPCB PDF (cpcb.nic.in refused connection) to source the category colours. The commonly used CPCB palette (dark green, light green, yellow, orange, red, maroon) is unverified here, as is the upper bound used for Severe interpolation.

---

## 7. Practical curl cheat-sheet (verified where marked)

### Takeaway
These are copy-paste requests. Only Open-Meteo and the data.gov.in sample key work without signup, and both were verified live. OpenAQ and WAQI need free keys or tokens.

### Cited Findings
- **[LIVE TEST] Open-Meteo**, no key: `curl "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.61&longitude=77.21&hourly=pm2_5,pm10,us_aqi&current=pm2_5,pm10,us_aqi&timezone=Asia%2FKolkata&forecast_days=2"` — [Open-Meteo AQ docs](https://open-meteo.com/en/docs/air-quality-api)
- **[LIVE TEST] CPCB/data.gov.in:** `curl "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=$DATAGOV_KEY&format=json&limit=1000&offset=0"`. The sample key returns at most 10 rows. — [dataset page](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations)
- **OpenAQ nearby (key required):** `curl -H "X-API-Key: $OPENAQ_KEY" "https://api.openaq.org/v3/locations?coordinates=28.61,77.21&radius=25000&limit=100"`, then `curl -H "X-API-Key: $OPENAQ_KEY" "https://api.openaq.org/v3/locations/8118/latest"`. — [geospatial](https://docs.openaq.org/using-the-api/geospatial); [latest](https://docs.openaq.org/resources/latest)
- **WAQI (token required; demo returns Shanghai only):**
  - `curl "https://api.waqi.info/feed/geo:28.61;77.21/?token=$WAQI_TOKEN"`
  - `curl "https://api.waqi.info/map/bounds?latlng=28.4,76.9,28.9,77.4&token=$WAQI_TOKEN"`
  - Source: [apis.io WAQI Map API](https://apis.io/apis/waqi/waqi-map-api/)

### Inferences
- **Recommended stack for 1-2 days:**
  - **(a) Stations:** OpenAQ v3 as primary, for clean JSON, geo-radius and UTC timestamps. CPCB data.gov.in as secondary, snapshotted hourly by a scheduled Lambda because it is unreliable on the request path. WAQI as an optional cross-check with attribution.
  - **(b) Timing:** Open-Meteo hourly forecast.
  - **(c) Index:** compute NAQI in-app from PM2.5/PM10 concentrations.
- **Timezones:** OpenAQ and WAQI give an ISO timestamp with offset. CPCB gives naive IST `DD-MM-YYYY HH:MM:SS`, so parse it with `Asia/Kolkata`. Open-Meteo gives naive local time plus `utc_offset_seconds`.

### Gaps
- OpenAQ India responses and WAQI map/bounds responses were not live-verified, for lack of keys.
