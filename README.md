# Clear Air Window

**Is the air safe for outdoor sport right now, at the sports complexes near you, and how much should you trust that answer?**

Built for WeMakeDevs × AWS WinterHacks (Dec 17–20, 2026), idea card *Clear Air Window*.

- Live app: _TBD (Amplify Hosting URL)_
- Demo video: _TBD_

## The problem

Every winter, coaches, school PE teachers, club captains and runners across India have to decide whether to take people outside. AQI apps show one number per city or per station, but not which station it came from, how far away it is, or how old the reading is. One stadium has a monitor next door that reported 20 minutes ago. Another's nearest monitor is 15 km away and last reported hours ago, and a third has none at all. Treating those numbers as equally trustworthy is how a team ends up running sprints in Very Poor air.

## What it does

A map of India showing **2,532 stadiums and sports centres** (from OpenStreetMap):

- **Safe / Caution / Unsafe right now** for every complex. The colour is the CPCB band of a pessimistic estimate, and the dot fades when confidence is low.
- **Use my location** or **tap anywhere in India**. The panel then shows:
  - the air at that spot right now, with its plausible range and a confidence reason;
  - the **best 2-hour window today** among the sports complexes within 25 km (or the nearest ones within 75 km);
  - every nearby complex with its range bar, freshness badge, and the station reports behind it.
- **Provenance on every answer**: "Station ITO, New Delhi - CPCB, 0.9 km away, 2 h ago (+62 more)", or "Forecast only: no station within 25 km".
- **Too close to call**: when complexes' ranges overlap, the app says so and picks on data quality instead of noise.
- **Restriction override**: if a local order (e.g. GRAP in NCR) restricts outdoor activity, everything reads Unsafe whatever the estimate.
- **Replay mode**: a recorded all-India snapshot from the night of 19 Dec 2026, so the hard cases can always be demonstrated.
- **Shareable**: the chosen spot is kept in the URL (`#28.6286,77.241`).

## How it handles the hard part

Stale or distant readings aren't thrown away and aren't trusted blindly. The forecast supplies the hour-to-hour shape; stations supply the local level.

1. **Prior**: hourly PM2.5 forecast from CAMS (via Open-Meteo) for the 0.5° grid cell the place sits in.
2. **Station correction**: each station within 25 km contributes the ratio *measured ÷ forecast* at the hour it reported (clamped to 0.33–3), with weight
   `w = q · exp(−distance / 3 km) · exp(−age / 3 h)` (q = 1 reference monitor, 0.5 low-cost).
3. **Shrinkage**: `log ratio = Σ w·ln r / (0.3 + Σ w)`. With little evidence the estimate falls back to the raw forecast.
4. **Uncertainty**: log-space σ blends each station's distance and age uncertainty, disagreement between stations, the forecast's own spread (σ ≈ 0.5 when uncorrected), and lead time. P20/P80 = estimate · e^(∓0.84σ).
5. **Decision**: judge every place and 2-hour window on P80, or P90 when confidence is Low. A stale low reading can't make a place look safe.
6. **Advice**: CPCB PM2.5 bands on the decision value. Good/Satisfactory → Safe; Moderate/Poor → Caution; Very Poor/Severe → Unsafe.
7. **Confidence**: High / Medium / Low, set by the weakest of distance, report age, sensor type, and agreement between nearby stations. Central Delhi can be Low even with a station next door: on the recorded night, stations within 2 km of ITO read anywhere from 167 to 279 µg/m³.

**The numbers are engineering priors, not published constants.** The shape follows the literature: Delhi stations correlate strongly (r ≈ 0.6–0.9) but levels differ ~1.7× across NCR; hourly PM2.5 persistence drops from ~0.97 at 1 h toward ~0.5 by 12 h. The exact scales (3 km, 3 h, k = 0.3) are untuned and are the first thing to validate with leave-one-station-out tests.

### Coverage on the recorded night (19 Dec 2026, 11:31 PM IST)

| | |
|---|---|
| Live PM2.5 stations in India (reported in last 2 days) | 569 |
| Sports complexes with a station within 1.5 km / 5 km / 25 km | 13% / 45% / 67% |
| Complexes rated Safe / Caution / Unsafe at the time | 315 / 1,481 / 736 |
| Complexes rated Low confidence | 1,611 of 2,532 |

## Architecture

```mermaid
flowchart LR
  EB[Amazon EventBridge<br/>every 30 min] --> ING[Lambda: ingest]
  ING -->|all Indian PM2.5 stations + latest readings| OAQ[(OpenAQ v3)]
  ING -->|hourly forecast per 0.5° cell,<br/>refreshed every 3 h| OM[(Open-Meteo / CAMS)]
  ING -->|gzipped snapshot| DDB[(Amazon DynamoDB<br/>ClearAir table)]
  UI[Next.js + Leaflet on AWS Amplify Hosting] -->|?view=map / ?lat=&lon=| URL[Lambda Function URL]
  URL --> REC[Lambda: recommend]
  REC --> DDB
```

| AWS service | Role |
|---|---|
| Amazon EventBridge | 30-minute schedule that triggers ingestion (defined with Amplify Gen 2 `schedule`) |
| AWS Lambda | `ingest` pulls OpenAQ + Open-Meteo and writes snapshots; `recommend` scores all complexes (map) or a chosen point (near-me) behind a Function URL |
| Amazon DynamoDB | One table: `SNAPSHOT/LATEST` and timestamped snapshots (gzip, ~70 KB, 3-day TTL, for replay and as-of queries), per-station readings keyed on the station's own timestamp (7-day TTL) |
| AWS Amplify (Gen 2 + Hosting) | Infrastructure as code for all of the above, plus CI/CD and hosting for the frontend |

Design notes:

- **Few API calls for the whole country.** One OpenAQ `/locations?iso=IN` call lists the stations. OpenAQ's per-parameter `latest` endpoint ignores country filters, so ingest pages through it (~22 calls, ~17 s) and keeps India's sensors. That's far fewer than one call per station.
- **Forecasts only where the complexes are.** Forecasts are fetched only for the 437 grid cells that hold a sports complex, and only every 3 hours (CAMS itself updates twice a day). This keeps Open-Meteo well under its free daily limit. A point the user picks outside those cells gets its cell fetched on demand.
- **Freshness comes from the station.** It always uses the station's own `observedAt`, never the time we fetched it. A station that stops reporting writes no new readings, so its gap is visible.
- **The map stays cheap.** The map response (~2,500 complexes) is memoised per snapshot and gzipped in transit. A bucketed station index keeps scoring every complex under a couple of seconds.

## Data sources

- **OpenAQ v3** (openaq.org): station locations and latest PM2.5, aggregating CPCB/SPCB monitors and other providers.
- **Open-Meteo Air Quality API**: hourly PM2.5 forecast from the Copernicus Atmosphere Monitoring Service (CAMS), CC BY 4.0. Non-commercial use.
- **OpenStreetMap** via Overpass: named `leisure=stadium` and `leisure=sports_centre` features in India, built once by `scripts/build-complexes.mts` into `data/complexes.json`. © OpenStreetMap contributors, ODbL. Map tiles © OpenStreetMap.

## Built vs not built

| Built | Not built (yet) |
|---|---|
| Scheduled all-India ingestion into DynamoDB | Alerts when a nearby complex turns Safe (SNS) |
| Confidence-weighted estimate with ranges at any point in India | Leave-one-station-out tuning of the priors |
| Safety map of 2,532 sports complexes | Individual pitches/grounds (OSM `leisure=pitch`, hundreds of thousands) |
| Use-my-location and tap-anywhere checks | Per-station history sparkline |
| Best window today, P80/P90 ranking, tie detection, restriction override | Official 24-hour NAQI (we show an hourly equivalent) |
| Provenance, freshness, and evidence table per complex | Automatic GRAP stage feed |
| Replay of a recorded all-India smog night | |
| Unit tests for scoring, geo index, and responses | |

## Known limits

- CAMS runs at ~45 km, so nearby places share one forecast; only stations differentiate them. Seven of India’s million-plus cities (e.g. Ranchi, Madurai, Jamshedpur) had no live station within 25 km of the centre on the recorded night, so they are forecast-only and Low confidence.
- OSM coverage of sports facilities is uneven, and names and locations are only as good as the map.
- "Safe" is the CPCB band of a pessimistic hourly estimate (hourly NAQI-equivalent), not the official AQI and not medical advice.
- OpenAQ "latest" is the last value in a sensor's series, not necessarily the most recently ingested.

## Run it

```bash
npm install
npm test                                   # scoring, geo and response tests
npm run dev                                # without an API it runs on the recorded fixture in the browser
npx ampx sandbox secret set OPENAQ_API_KEY # once
npx ampx sandbox                           # deploys backend, writes amplify_outputs.json
```

- `OPENAQ_API_KEY=... npx tsx scripts/snapshot.mts [out.json]` takes a live all-India snapshot, prints how the complexes come out, and can save it as the replay fixture.
- `npx tsx scripts/build-complexes.mts` rebuilds `data/complexes.json` from Overpass.

## Cost

Runs within the AWS Free Tier: ~1,450 scheduled ingest runs/month, small gzipped items in DynamoDB, on-request scoring, static hosting.

## AI tools used

- **Claude Code** (Anthropic): research on data sources and methods, planning, and writing code, tests and this README with the developer reviewing.
