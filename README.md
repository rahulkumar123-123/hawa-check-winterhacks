# Clear Air Window

**Pick a cricket practice time and ground through winter smog, and know how much to trust the number.**

Built for WeMakeDevs × AWS WinterHacks (Dec 17–20, 2026), idea card *Clear Air Window*.

- Live app: _TBD (Amplify Hosting URL)_
- Demo video: _TBD_

## The problem

A campus cricket captain in Delhi has three grounds and a smoggy December week. AQI apps show one number per city or per station, but not which station, how far away, or how old the reading is. One ground has a monitor next door that reported 20 minutes ago. Another's nearest monitor is kilometres away and last reported hours ago. Comparing those two numbers as if they were equal is how a team ends up running sprints in Very Poor air.

## What it does

One screen, time first and ground second:

- **Recommendation**: e.g. *2–4 PM at St. Stephen's ground · likely Moderate · Caution: keep it to ~90 min · High confidence: station 0.4 km away, 20 min ago*.
- **Every ground shows its provenance**: which station, how far, how long ago, plus a freshness badge (Live ≤1 h, Recent 1–3 h, Stale 3–6 h, Old >6 h).
- **Plausible range, not a point**: a P20–P80 bar per ground. Wider and fainter means less certain.
- **Confidence with a reason**: High / Medium / Low, set by the weakest of distance, report age, sensor type, and station agreement.
- **Too close to call**: when two grounds' ranges overlap, the app says so and picks on data quality instead of noise.
- **Practice windows strip**: the day's 2-hour slots coloured by CPCB category, best slot outlined. In Delhi winter the afternoon dip usually matters more than which nearby ground you pick.
- **Suspension override**: if GRAP/CAQM suspends outdoor sports, the answer is Indoors regardless of the estimate.
- **Replay mode**: a recorded real smog morning, so the hard case is always demonstrable.

## How it handles the hard part

Stale or distant readings aren't thrown away and aren't trusted blindly. The forecast supplies the hour-to-hour shape; stations supply the local level.

1. **Prior**: hourly PM2.5 forecast for each ground from CAMS (via Open-Meteo).
2. **Station correction**: each nearby station contributes the ratio *measured ÷ forecast* at the hour it reported (clamped to 0.33–3), with weight
   `w = q · exp(−distance / 3 km) · exp(−age / 3 h)` (q = 1 reference monitor, 0.5 low-cost).
3. **Shrinkage**: `log ratio = Σ w·ln r / (0.3 + Σ w)`. With little evidence the estimate falls back to the raw forecast.
4. **Uncertainty**: log-space σ blends each station's distance and age uncertainty, disagreement between stations, the forecast's own spread (σ ≈ 0.5 when uncorrected), and lead time. P20/P80 = estimate · e^(∓0.84σ).
5. **Decision**: rank every (ground, 2-hour window) on P80, or P90 when confidence is Low. A stale low reading can't win on luck.
6. **Advice**: CPCB PM2.5 bands on the decision value. Good/Satisfactory → Go; Moderate/Poor → Caution; Very Poor/Severe → Indoors.

A 5-hour-old reading 8 km away still says something useful ("the forecast is running low around here today") without its morning level being carried into the afternoon.

**The numbers are engineering priors, not published constants.** The shape follows the literature: Delhi stations correlate strongly (r ≈ 0.6–0.9) but levels differ ~1.7× across NCR; hourly PM2.5 persistence drops from ~0.97 at 1 h toward ~0.5 by 12 h. The exact scales (3 km, 3 h, k = 0.3) are untuned and are the first thing to validate with leave-one-station-out tests.

## Architecture

```mermaid
flowchart LR
  EB[Amazon EventBridge<br/>every 15 min] --> ING[Lambda: ingest]
  ING -->|stations + latest PM2.5| OAQ[(OpenAQ v3)]
  ING -->|hourly forecast| OM[(Open-Meteo / CAMS)]
  ING --> DDB[(Amazon DynamoDB<br/>ClearAir table)]
  UI[Next.js on AWS Amplify Hosting] -->|GET ?mode=live/replay| URL[Lambda Function URL]
  URL --> REC[Lambda: recommend]
  REC --> DDB
```

| AWS service | Role |
|---|---|
| Amazon EventBridge | 15-minute schedule that triggers ingestion (defined with Amplify Gen 2 `schedule`) |
| AWS Lambda | `ingest` pulls OpenAQ + Open-Meteo and writes snapshots; `recommend` scores grounds behind a Function URL |
| Amazon DynamoDB | One table: `SNAPSHOT/LATEST`, timestamped snapshots (3-day TTL, for replay and as-of queries), per-station readings keyed on the station's own timestamp (7-day TTL) |
| AWS Amplify (Gen 2 + Hosting) | Infrastructure as code for all of the above, plus CI/CD and hosting for the frontend |

Freshness always comes from the station's own `observedAt`, never from when we fetched it. A station that stops reporting writes no new readings, so its gap is visible.

## Data sources

- **OpenAQ v3** (openaq.org): station locations and latest PM2.5, aggregating CPCB/DPCC monitors and other providers.
- **Open-Meteo Air Quality API**: hourly PM2.5 forecast from the Copernicus Atmosphere Monitoring Service (CAMS), CC BY 4.0. Non-commercial use.

## Built vs not built

| Built | Not built (yet) |
|---|---|
| Scheduled ingestion into DynamoDB | Alerts when a clear window opens (SNS) |
| Confidence-weighted estimate with ranges | Leave-one-station-out tuning of the priors |
| P80 ranking, tie detection, suspension override | Map view |
| Provenance, freshness, and evidence table per ground | Per-station history sparkline |
| Replay of a recorded smog morning | Official 24-hour NAQI (we show an hourly equivalent) |
| Unit tests for the scoring engine | |

## Known limits

- CAMS runs at ~45 km, so every ground on one campus gets the same forecast; only the stations differentiate grounds.
- Categories apply CPCB 24-hour PM2.5 breakpoints to hourly values ("hourly NAQI-equivalent"), not the official AQI.
- OpenAQ "latest" is the last value in a sensor's series, not necessarily the most recently ingested.
- Not medical advice.

## Run it

```bash
npm install
npm test                                   # scoring engine tests
npx ampx sandbox secret set OPENAQ_API_KEY # once
npx ampx sandbox                           # deploys backend, writes amplify_outputs.json
npm run dev                                # frontend at localhost:3000
```

`scripts/snapshot.ts` prints each ground's nearby stations with distance and report age, and can save a snapshot as a replay fixture.

## Cost

Runs within the AWS Free Tier: ~2,900 scheduled Lambda invocations/month, a few MB in DynamoDB, static hosting.

## AI tools used

- **Claude Code** (Anthropic): research on data sources and methods, planning, and writing code, tests and this README with the developer reviewing.
