# Clear Air Window: AWS Serverless Architecture, MVP Scope and Competitive Scan

Research date: 2026-12-19. Scope: the fastest buildable AWS serverless stack (EventBridge, Lambda, DynamoDB, Amplify) for a 1-3 day hackathon, plus data sources, value-adds, costs, competitors and a prioritized MVP.

Labeling convention: items under "Cited Findings" have a source. Items under "Inferences" are design proposals or reasoning built on those findings, or prior knowledge not re-verified this session, and are marked that way.

---

## 1. Architecture and tooling: is Amplify Gen 2 still the fastest way to get EventBridge + Lambda + DynamoDB + Amplify?

### Takeaway
Yes, if you pick **Amplify Gen 2** deliberately. One TypeScript backend gives you scheduled Lambdas (EventBridge under the hood), DynamoDB (via `defineData`/AppSync), and Amplify Hosting. Note the timing: **Amplify Gen 3 launched at re:Invent 2026 (about 30 Nov - 1 Dec 2026)**, and the docs now recommend it for new web apps. Gen 3, however, is built on **PostgreSQL and has no cron, no standalone functions and no CDK escape hatch**, so it would drop EventBridge, Lambda and DynamoDB from the story. Stay on Gen 2 and say why in one line.

### Cited Findings
**Amplify Gen 2 scheduled functions**
- Gen 2 schedules a function by adding `schedule` to `defineFunction`, e.g. `defineFunction({ name: "weekly-digest", schedule: "every week" })`. Handlers are typed with `EventBridgeHandler` from `aws-lambda` (install `@types/aws-lambda`) — [Amplify docs: Scheduling functions](https://docs.amplify.aws/react/build-a-backend/functions/scheduling-functions/)
- Supported schedule formats: natural language with the "every" prefix and units `m`, `h`, `day`, `week`, `month`, `year` (e.g. `"every 1h"`), standard cron strings such as `"0 17 ? * 3 *"`, and arrays that mix the two — [Amplify docs](https://docs.amplify.aws/react/build-a-backend/functions/scheduling-functions/)
- "Under the hood" the schedules run on **Amazon EventBridge rules**. Schedules can't be set through `defineFunction` for Custom Functions (Docker/other runtimes) — [Amplify docs](https://docs.amplify.aws/react/build-a-backend/functions/scheduling-functions/)

**Amplify Gen 2 data access from Lambda**
- A function gets access to Gen 2 Data (AppSync + DynamoDB) through `allow.resource(fn)` on the **schema object**, which grants query, mutation and subscription access. `.to(['query','listen'])` narrows it — [Amplify docs: Grant Lambda access to API](https://docs.amplify.aws/react/build-a-backend/data/customize-authz/grant-lambda-function-access-to-api/)
- In the handler, `getAmplifyDataClientConfig(env)` plus `Amplify.configure(...)` plus `generateClient<Schema>()` lets the Lambda call `client.models.X.create/list`. The config comes from an S3 bucket created at deploy time — [Amplify docs](https://docs.amplify.aws/react/build-a-backend/data/customize-authz/grant-lambda-function-access-to-api/)
- Custom CDK resources go in `amplify/backend.ts` via `backend.createStack('MyCustomResources')`, with any CDK construct (the example uses SQS and SNS). Values can be exposed with `backend.addOutput({ custom: {...} })` — [Amplify docs: Custom resources](https://docs.amplify.aws/react/build-a-backend/add-aws-services/custom-resources/)
- The Gen 2 docs pages now carry a banner: "For new web apps, we recommend Amplify Gen 3 for managed hosting, database, and auth" — [Amplify docs: Custom resources](https://docs.amplify.aws/react/build-a-backend/add-aws-services/custom-resources/)

**Amplify Gen 3 (new, Dec 2026): why it doesn't fit this brief**
- Gen 3 was relaunched at re:Invent 2026 (InfoQ article dated 7 Dec 2026). It bundles hosting, managed PostgreSQL, auth and an auto-generated Data API. It "dropped the AppSync and DynamoDB foundation" for PostgreSQL + Better Auth + PostgREST. Plans: Basic $0 (25 apps, two backends), Pro $20/mo, Pro Plus $45/mo. It is GA in nine regions including **Asia Pacific (Mumbai)**. Existing Gen 2 apps keep running, and an Amplify team member said there is "no deprecation timeline for Amplify Hosting and Gen 2 apps" — [InfoQ](https://infoq.com/news/2026/12/aws-amplify-relaunch-postgres)
- Gen 3 has "no cron jobs or standalone functions" and "no CDK escape hatch". Compute is a Node.js API under `/api`. Config lives in `amplify.jsonc` plus SQL migrations. The backend sleeps after 5 minutes idle (cold start on the next request), and a free-plan backend unused for 7 days is paused until `backend resume` — [AWS Builder Center: Gen 3 in practice](https://builder.aws.com/content/3MvaWd5QFhnBQnb0g1LGW2Pb0uv/aws-amplify-gen-3-in-practice-postgres-sign-in-and-bedrock-ai-in-one-app-and-what-changed-from-gen-2)
- Gen 3 does connect Bedrock with one command (the example used Nova Lite) and injects `BEDROCK_MODEL_ID`/`BEDROCK_REGION`. Anthropic models need an AWS Marketplace subscription on first use — [AWS Builder Center](https://builder.aws.com/content/3MvaWd5QFhnBQnb0g1LGW2Pb0uv/aws-amplify-gen-3-in-practice-postgres-sign-in-and-bedrock-ai-in-one-app-and-what-changed-from-gen-2)
- One Reddit user reported that activating Gen 3 left no way back to the Gen 2 console, and no Gen 2 to Gen 3 migration path is documented — [InfoQ](https://infoq.com/news/2026/12/aws-amplify-relaunch-postgres)

**Reference architecture from a comparable winning-style AWS AQI hackathon project**
- "Saans Compass" (WeMakeDevs x AWS Environmental Hacks, Air track, Bharat Builds Tour 2026) used API Gateway, a Lambda Flask app in ap-south-1, DynamoDB to cache station readings and forecasts with TTL, Cognito, Location Service for AQ-scored routes, Cedar policies encoding Delhi GRAP rules, EventBridge Scheduler (6 am / 7 pm) triggering a Lambda that sends SNS alerts, Parameter Store for keys, and CloudWatch, X-Ray and Budgets — [AWS Builder Center: Saans Compass](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)
- Their lessons: the government feed (data.gov.in) "simply refused connections from the cloud" for long stretches, so they added a backup network and labeled which source was shown. **Bedrock access was blocked during the hackathon**, so the live site ran on Gemini. The LLM called AQI 218 "moderate" when it is Poor, which led them to the rule "let the AI explain, never let it decide" — [AWS Builder Center](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)

**Data sources (what the ingest Lambda fetches)**
- **OpenAQ v3**: free key, 60 requests/min and 2,000/hour per key, HTTP 429 on overage. Endpoints include `/v3/locations` and `/v3/locations/{id}/latest` — [OpenAQ docs: rate limits](https://docs.openaq.org/using-the-api/rate-limits)
- **WAQI (aqicn.org)**: token required. Supports geo lat/lng queries, stations within map bounds, and search by name. Default quota is "1,000 requests per second". Terms: data can't be sold, used in paid apps, or "redistributed as cached or archived data". Attribution to WAQI and the originating EPA is mandatory. Non-profit public use needs prior email notice — [WAQI API](https://aqicn.org/api/)
- **CPCB via data.gov.in**: resource "Real time Air Quality Index from various locations", hourly. A tutorial shows resource ID `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` with an `api-key` parameter and a per-station `last_update` field, but no historical data — [data.gov.in resource](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations); [ListenData tutorial (2022)](https://www.listendata.com/2022/07/pollution-in-india-real-time-aqi-data.html?m=1). CEEW says CPCB live data updates every 15 minutes and isn't quality-checked before publication — [CEEW](https://www.ceew.in/blogs/india%E2%80%99s-air-pollution-democratising-air-quality-data)
- **Open-Meteo Air Quality API**: no key needed for non-commercial use. Variables include `pm2_5`, `pm10`, `us_aqi`, `european_aqi`, and the forecast runs 5 days by default, up to 7. It is **model data (CAMS)**, not station data, at 0.4° (~45 km) global resolution. Example: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=..&longitude=..&hourly=pm10,pm2_5` — [Open-Meteo docs](https://open-meteo.com/en/docs/air-quality-api)
- IQAir publishes hourly and PurpleAir every 10 minutes. IQAir puts the last-update time under each station widget and advises using forecast data when a station's reading is old — [IQAir KB: last updated](https://www.iqair.com/eu/support/knowledge-base/where-can-i-see-when-a-locations-data-last-updated); [PurpleAir community](https://community.purpleair.com/t/unreliable-sharing-with-iqair/4250)

### Inferences
- **Recommended stack: Amplify Gen 2 in ap-south-1, Next.js or React (Vite) frontend on Amplify Hosting.**
  - `amplify/functions/ingest/resource.ts`: `defineFunction({ name: 'ingest', schedule: 'every 15m', timeoutSeconds: 60, environment: { OPENAQ_KEY, WAQI_TOKEN } })`. Secrets should use Amplify `secret('WAQI_TOKEN')` (prior knowledge, not re-verified).
  - `amplify/data/resource.ts`: models `Ground`, `Station`, `Reading`, `Window` with `allow.publicApiKey()` for read, so there is no login in the demo, and `allow.resource(ingest)` for writes.
  - A second function, `recommend`, exposed as a custom query (`a.query().handler(a.handler.function(recommend))`) computes windows on demand and optionally calls Bedrock. This is prior knowledge of the Gen 2 custom-query API, not re-verified.
  - Optional `backend.createStack('Alerts')` with an SNS topic. Grant the ingest Lambda `sns:Publish` through `backend.ingest.resources.lambda.addToRolePolicy(...)` (prior knowledge).
- **Single-table caveat with Gen 2**: `defineData` creates one DynamoDB table per model, not one table for everything. With TTL as a hard requirement, two simple paths exist:
  - (a) Use `defineData` models plus Gen 2's escape hatch to enable TTL on the `Reading` table's L1 construct (`backend.data.resources.cfnResources.amplifyDynamoDbTables['Reading'].timeToLiveAttribute = { attributeName: 'ttl', enabled: true }`). This is prior knowledge, so verify against the docs.
  - (b) Create one raw `dynamodb.Table` with PK/SK and TTL in `backend.createStack('Data')`, pass `table.tableName` into the Lambdas' environment via `backend.ingest.addEnvironment(...)`, grant with `table.grantReadWriteData(backend.ingest.resources.lambda)`, and expose the API with a **Lambda Function URL** (`backend.api.resources.lambda.addFunctionUrl({ authType: NONE, cors })`).
  - (b) matches the single-table design below and gives a clean judge-facing diagram. (a) gives auto-generated typed clients and real-time subscriptions for free. **Pick (b) if one teammate knows CDK, otherwise (a).**
- **API choice**:
  - A Function URL is the fastest: zero extra resources and one `fetch()` from the frontend.
  - API Gateway HTTP API adds throttling and routes but takes about 30-60 minutes more.
  - AppSync (Gen 2 Data) is "free" if you go with (a) and earns judge points for live subscriptions ("the map updates when ingest runs").
  - All of these are judgments; no benchmark was found.
- **Gen 2 vs SAM vs CDK**: SAM (`AWS::Serverless::Function` with `Events: Schedule`, `AWS::DynamoDB::Table` with TTL) is very fast for backend-only work, but hosting then needs a separate Amplify Hosting app or S3 + CloudFront. Plain CDK is the most flexible and the slowest to write. Gen 2 is the only option where one `git push` deploys frontend and backend together and `npx ampx sandbox` gives a per-dev cloud stack. Recommendation: Gen 2. If the team already has a working SAM template from the prior AQI project, reusing it is fine.
- **Data source strategy**: For India, **primary = WAQI** (one geo call returns nearest station plus `time` fields; fast; includes CPCB stations), **secondary = OpenAQ v3** (metadata, multiple nearby stations, `datetimeLast`), **forecast = Open-Meteo** (hourly 5-day modeled PM2.5 per ground lat/lng, no key). Treat **data.gov.in CPCB as optional**, given the Saans Compass report of cloud-IP refusals.
  - WAQI's "no caching/redistribution" term technically conflicts with storing readings in DynamoDB. Mitigations: keep only short-TTL caching, attribute visibly, and notify WAQI (non-profit). Or lean on OpenAQ (open data) for stored history.
- **Use the 15-minute schedule** (`every 15m`), matching CPCB's ~15-minute update cadence. 30 minutes wastes demo freshness.

### Gaps
- Not verified this session: the exact Gen 2 API for enabling TTL on `defineData` tables, `addFunctionUrl` wiring, and `secret()` usage. Check docs.amplify.aws before building.
- The WAQI API doc page (`/json-api/doc/`) didn't render, so the exact `time.s`/`time.v`/`time.iso` field semantics are unconfirmed.
- Whether the data.gov.in endpoint (resource 3b01bcb8...) is live in Dec 2026 is unconfirmed. The page shows last-modified 29/04/2025.
- Whether Amplify Gen 2 scheduled functions now use EventBridge **Scheduler** or classic EventBridge **rules**: the docs say "rules".

---

## 2. DynamoDB single-table design for station readings with TTL

### Takeaway
Use one table, `ClearAir`, with `PK`/`SK` strings and a `ttl` Number attribute (epoch seconds). Store readings as `STATION#id / R#<iso-ts>` items so "latest" is `Query ScanIndexForward=false Limit=1` and "last 24h" is `SK BETWEEN`. Also write a denormalized `LATEST` item per station so the dashboard is a single query. Always filter expired items in queries, because TTL deletion is lazy.

### Cited Findings
- TTL lets you set a per-item expiry. DynamoDB "automatically deletes expired items within a few days of their expiration time, without consuming write throughput" — [DynamoDB TTL docs](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html)
- The TTL attribute must be a **Number in Unix epoch seconds**. Non-Number TTL attributes are ignored — [DynamoDB TTL docs](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html)
- Expired items "might be deleted by the system at any time, typically within a few days after their expiration". Use filter expressions to remove expired items from Query/Scan results — [DynamoDB TTL docs](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html)
- The Saans Compass AWS hackathon project cached station readings and forecasts in DynamoDB with TTL — [AWS Builder Center](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)

### Inferences (proposed design)

| Entity | PK | SK | Key attributes | TTL |
|---|---|---|---|---|
| Ground | `GROUND#<groundId>` | `META` | name, lat, lng, campus, preferredSlots | none |
| Ground to station link | `GROUND#<groundId>` | `STATION#<stationId>` | distanceKm, bearing, source | none |
| Station meta | `STATION#<stationId>` | `META` | name, lat, lng, source (waqi/openaq/cpcb), provider id | none |
| Reading (time series) | `STATION#<stationId>` | `R#2026-12-19T06:15:00Z` | pm25, pm10, aqi, observedAt (source time), ingestedAt, source | now + 7 days |
| Latest snapshot | `STATION#<stationId>` | `LATEST` | same fields as reading plus `ageMinutes` at ingest | none (overwritten) |
| Forecast (per ground) | `GROUND#<groundId>` | `F#2026-12-19T07:00Z` | pm25_model, us_aqi_model (Open-Meteo) | now + 2 days |
| Recommendation / window | `GROUND#<groundId>` | `W#<date>#<slot>` | score, confidence, reasons[], generatedAt | now + 2 days |
| Alert subscription | `CAPTAIN#<id>` | `SUB#<groundId>` | channel, threshold, quietHours | none |
| Global index of grounds | GSI1PK=`TYPE#GROUND` | GSI1SK=name | list all grounds | none |

Query patterns:
- **Latest reading per station**: `GetItem(PK=STATION#x, SK=LATEST)`. Or `Query(PK=STATION#x, SK begins_with "R#", ScanIndexForward=false, Limit=1)`.
- **Readings for the last 24 hours**: `Query(PK=STATION#x, SK BETWEEN "R#<now-24h>" AND "R#<now>")` plus `FilterExpression ttl > :now`.
- **Everything for one ground (stations, forecast, windows)**: `Query(PK=GROUND#g)` returns stations, forecasts and windows in one call; partition the results by SK prefix.
- **All grounds**: Query GSI1 with `TYPE#GROUND`.
- Size estimate: 10 stations x 96 readings/day x 7 days is about 6.7k items, well inside free tier.
- Use **observedAt** (the station's own timestamp) for freshness, never `ingestedAt`. This is the core of the "hours-old distant station" story.
- Idempotency: `PutItem` with `ConditionExpression attribute_not_exists(SK)` on the `R#<observedAt>` key, so a stale station re-reporting the same hour doesn't create duplicates. The same mechanism detects "station hasn't updated since last poll."

### Gaps
- No AWS-published single-table time-series reference specific to air quality was found. The design above is standard single-table practice applied to this case, not a sourced template.

---

## 3. Optional value-adds judges like: alerts, Bedrock, Location Service

### Takeaway
In priority order:
1. **Alert when a clear window opens** (EventBridge-scheduled evaluator, then SNS email/SMS or a Telegram bot). It's cheap and demos well.
2. **Bedrock plain-language recommendation**, with the decision made by code and the LLM only explaining it. Have a template-string fallback ready because Bedrock access may be blocked.
3. **Amazon Location Service maps**: nice but optional. Leaflet with OSM tiles is faster.

### Cited Findings
- Saans Compass used EventBridge Scheduler at fixed times to trigger a Lambda that sends SNS alerts, plus Polly (voice) and Translate (Hindi) — [AWS Builder Center](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)
- The same team found **Bedrock access blocked during the hackathon** and fell back to Gemini. The LLM mislabeled an AQI band, so they now attach the band to every number and post-check band words: "let the AI explain, never let it decide" — [AWS Builder Center](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)
- Gen 3 Bedrock example used Nova Lite. Anthropic models on Bedrock need an AWS Marketplace subscription on first use — [AWS Builder Center: Gen 3 in practice](https://builder.aws.com/content/3MvaWd5QFhnBQnb0g1LGW2Pb0uv/aws-amplify-gen-3-in-practice-postgres-sign-in-and-bedrock-ai-in-one-app-and-what-changed-from-gen-2)
- Nova Micro price (third-party aggregator citing LiteLLM, Oct 2026): $0.035 per 1M input tokens and $0.14 per 1M output tokens (US). APAC is $0.037/$0.148. Not confirmed on AWS's own pricing table — [Future AGI model card](https://futureagi.com/models/bedrock/amazon-nova-micro-v1-0/); official page: [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/)
- Amazon Location Service free usage: the pricing page says new accounts choose a free or paid plan and the free plan lasts six months. Other AWS pages describe a three-month free trial. A cached pricing variant lists 500,000 map tiles and 5,000 static maps per month for three months. Sources conflict — [Location pricing](https://aws.amazon.com/location/pricing); [Location dev guide: pricing](https://docs.aws.amazon.com/location/latest/developerguide/pricing.html)

### Inferences
| Add-on | Build time | Cost at hackathon scale | Demo value |
|---|---|---|---|
| **SNS email alert** ("Clear window opens at Ground B, 07:00-08:30, confidence High") from the evaluator Lambda after each ingest | 1-2 h (topic, subscription, publish on state change from not-clear to clear) | Effectively $0 (SNS email free tier; prior knowledge) | High. Show a real email arriving on screen. |
| **Telegram bot alert** (HTTPS POST to the Bot API from Lambda) | 1 h | $0 | Very high for an Indian campus audience. No AWS approval needed, unlike SMS sender IDs. |
| SMS / WhatsApp via AWS End User Messaging | 3-6 h plus registration delays | Per-message charges | Risky in 1-3 days because of registration. Skip. |
| **Bedrock (Nova Micro/Lite, or Claude Haiku if Marketplace access is already enabled)**: one Converse call that turns `{ground, window, pm25, band, confidence, stationAge}` into 2 sentences of captain-friendly advice | 1-2 h, plus fallback template | Fractions of a cent per call (from token prices above) | Medium-high. Judges like "AI", but it must not decide. Request model access on **day 0**. |
| Amazon Location Service maps (MapLibre + Location API key) | 2-3 h | Free tier / trial | Medium. It ticks an AWS box, but Leaflet + OSM takes 30 min. |
| Polly voice briefing / Translate (Hindi) | 1 h each | ~$0 | Nice garnish; only if ahead of schedule. |
| EventBridge Scheduler one-off schedule "remind captain 30 min before chosen window" (`at()` expression) | 1-2 h | $0 | Shows Scheduler beyond cron. Good "EventBridge depth" talking point. |

### Gaps
- No official AWS 2026 price was confirmed for Nova Micro, SNS or SES; the numbers above are either third-party or prior knowledge.
- No confirmation that Bedrock model access is instant on new 2025/2026 free-plan accounts. The Saans Compass report suggests it may be blocked.

---

## 4. Free Tier costs at hackathon scale

### Takeaway
Effectively **$0**. EventBridge Scheduler (14M invocations/mo free), Lambda (1M requests/mo) and DynamoDB (25 GB) are always-free at this scale. New accounts also get $100-$200 in credits. The main risks are Bedrock or Location charges on a free-plan account, and free-plan account closure after the trial. Set an AWS Budget of $5 on day 0.

### Cited Findings
- EventBridge Scheduler includes 14,000,000 free invocations per month (counted across all regions), then $1.00 per million — [EventBridge pricing](https://aws.amazon.com/eventbridge/pricing/)
- Lambda's always-free allowance is 1M requests and 400,000 GB-seconds per month. DynamoDB's is 25 GB storage plus monthly read/write capacity. These don't draw down credits — [Rackspace summary of AWS Free Tier 2026](https://spot.rackspace.com/blog/aws-free-tier); [AWS Free Tier FAQs](https://aws.amazon.com/free/faqs/)
- Accounts opened after 15 Jul 2025 pick a Free or Paid plan and get $100 in credits plus up to $100 more for activities. Credits last up to 6 months. Free-plan accounts close at the end of the trial and are deleted after 90 days unless upgraded — [AWS News Blog](https://aws.amazon.com/blogs/aws/aws-free-tier-update-new-customers-can-get-started-and-explore-aws-with-up-to-200-in-credits/); [AWS Builder Center: Free Tier 2026](https://builder.aws.com/content/3Iv9tJEEumjb9aFubl1zmd53SlP/the-aws-free-tier-changed-what-every-new-account-gets-in-2026-and-the-five-things-to-set-up-on-day-one)
- Amplify Gen 3 Basic plan is $0. Overage billing is off by default, and Bedrock and S3 are billed separately — [InfoQ](https://infoq.com/news/2026/12/aws-amplify-relaunch-postgres)

### Inferences
- Load estimate: a 15-minute schedule is 2,880 invocations/month for ingest and 2,880 for the evaluator, about 0.04% of the Scheduler free tier. A Lambda at 512 MB for 3 s per run is about 4,300 GB-s/month, about 1% of the Lambda free tier. DynamoDB holds under 10k items (a few MB).
- External API budgets fit comfortably. OpenAQ allows 2,000/hour; polling 10 stations every 15 minutes is 40/hour. WAQI quota is not a concern. Open-Meteo is called once per ground per ingest.
- Amplify Hosting build minutes, storage and data transfer are likely within free tier or credits for a demo (prior knowledge; Gen 2 hosting pricing not re-verified).
- The only realistic cost is Bedrock tokens (cents) and an accidental Location Service paid plan. Cache LLM output per window in DynamoDB to avoid repeat calls.

### Gaps
- Amplify Hosting (Gen 2) 2026 free-tier numbers were not re-fetched.

---

## 5. Existing apps and projects, and the gap "ground + time window + confidence" fills

### Takeaway
Plenty of apps show **current AQI and a "last updated" timestamp** (IQAir, aqi.in, True AQI, SAFAR-Air, Skymet). Several hackathon projects (including ones from **this same AWS/WeMakeDevs hackathon series**) do "best time to go outside" for **one location**. None found **compares specific named venues side by side, weighs station distance and report age into an explicit confidence score, and blends stale stations with a forecast**. That freshness-aware, multi-venue decision ("Ground A at 7:30, High confidence; Ground B looks cleaner but its only station is 9 km away and 4 h old, so Low confidence") is the differentiator.

### Cited Findings
**Consumer apps**
- **True AQI** (iOS) turns live CPCB station readings into exercise advice (go ahead vs. train indoors) and shows live AQI beside the official 24-hour average. It covers current conditions only, with no forecast — [App Store](https://apps.apple.com/app/id6740210050)
- **SkyAQI** offers hourly weather plus live AQI and markets hour-by-hour help for workouts. Its listing doesn't describe an hourly AQI forecast — [App Store](https://apps.apple.com/us/app/-/id6755594705)
- **SAFAR-Air** (Ministry of Earth Sciences) gives current plus 1-3 day AQ forecasts — [App Store](https://apps.apple.com/in/app/safar-air/id982823016)
- **Skymet AQI** gives exercise advisories and hourly historical data — [Krishi Jagran](https://krishijagran.com/industry-news/skymet-weather-launches-real-time-air-quality-index-app/?amp=1)
- **AQI (aqi.in)** shows data from nearest monitors. An App Store review complains readings were hours old, which is direct evidence of the staleness pain point — [App Store](https://apps.apple.com/ca/app/aqi/id1439684571)
- **IQAir** shows a last-update time under each station widget and advises using forecasts when data is old. It also explains AQI differences between nearby stations — [IQAir KB: last updated](https://www.iqair.com/eu/support/knowledge-base/where-can-i-see-when-a-locations-data-last-updated); [IQAir KB: stations differ](https://www.iqair.com/support/knowledge-base/why-is-the-aqi-different-in-my-area-compared-to-stations-around-me)
- **AirML Forecast** (iOS) is an ML air-quality forecast app — [App Store](https://apps.apple.com/au/app/airml-forecast/id6470841573)
- **Plume Labs Flow**: last app update was 4 Jan 2025, and a user review says the app no longer opens. That suggests it's unmaintained, but no formal discontinuation notice was found — [AppsHunter listing](https://appshunter.io/ios/app/1332618814)
- **Feed reliability**: PurpleAir users report sensors stopping sending to IQAir "off and on for hours or days" (anecdotal) — [PurpleAir community](https://community.purpleair.com/t/unreliable-sharing-with-iqair/4250)

**Hackathon / Devpost / AWS Builder projects (likely competitors)**
- **Saans Compass** (WeMakeDevs x AWS Environmental Hacks, Air track, Bharat Builds Tour 2026): hourly window planner for one-place days, AQ-scored routes, GRAP rules in Cedar, SNS alerts. It labels which source is shown but uses **no explicit staleness threshold** — [AWS Builder Center](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)
- **BreatheWise** (AWS Builder Center, 11 Oct 2026): Amplify Hosting only, Open-Meteo data, 24-hour AQ forecast, activity guidance, city comparison, browser alerts, "data source and update timestamp". No station-level freshness and no official station data — [AWS Builder Center](https://builder.aws.com/content/3KY4KfL3ZR7zJWQnrg7fmwaMHgB/breathewise-building-an-air-quality-action-planner-with-aws-amplify)
- Other AWS Builder Center AQI posts from the same cohort: **Chiku.AI** (its first planner "picked the cleanest hour", which the author later found inadequate), **AirSafe** (dose = exposure x activity), **VayuSaathi**, **India Air Advisor** — [Chiku.AI](https://builder.aws.com/content/3KYmF0tdqAnpSHKOcWAt1XgfCZT/chikuai); [AirSafe](https://builder.aws.com/content/3KYTsvWsSt1jp3fdVC6M4ILFuNY/a-runner-and-a-park-bench-breathe-the-same-air-but-not-the-same-dose-how-we-built-airsafe-on-aws); [VayuSaathi](https://builder.aws.com/content/3KY15yZ5Pyeg3CrCvCA8tHWC6hB/from-an-aqi-to-decisions-building-vayusaathi); [India Air Advisor](https://builder.aws.com/content/3KYkyoV6zy30Rov3Q6KFVj7AZxA/india-air-advisor-asking-the-air-before-you-go-out)
- Devpost: **Atmosphere** (AI picks best times for outdoor activities), **RunSafe** (least-polluted option for travel), **AirWise** (Gemini activity recommendations), **SkyScan** (risk factor by activity/time), **Outdoorsie** (city AQI 1-5) — [Atmosphere](https://devpost.com/software/atmosphere-jd583o); [RunSafe](https://devpost.com/software/runsafe); [AirWise](https://devpost.com/software/airwise-x6hsu8); [SkyScan](https://devpost.com/software/skyscan); [Outdoorsie](https://devpost.com/software/outdoorsie-an-outdoor-tracker)

### Inferences
- The "best time to go out" idea is **crowded** at this hackathon series. Leading with "we find the cleanest hour" won't stand out; Chiku.AI's author said as much.
- **The gap**: existing tools answer "what's the air where I am?" or "when is the cleanest hour here?". None found answers "**which of my two or three specific grounds, at which slot, and how much should I trust that answer given which station reported when and how far away it is?**". Making data uncertainty a first-class, visible output is novel, and it's honest about a pain users actually complain about (the aqi.in "hours old" review, IQAir's own stale-data guidance).
- Differentiators to build:
  1. **Freshness badge per ground**: "Station 300 m away, 12 min ago" (green) vs "Nearest station 9.4 km, last reported 4 h 10 min ago" (amber/red).
  2. **Confidence score**, e.g. `confidence = f(distance) x f(age) x agreement(station, Open-Meteo model)`, shown as High/Medium/Low with the reasons listed.
  3. **Fallback blending**: when station age exceeds 2 h, weight toward the Open-Meteo forecast and say so.
  4. **Team-sport framing**: captain picks practice slots (e.g. 06:30-08:00 or 16:00-17:30), with GRAP or college-rule overlays optional.
  5. **"Notify me when a window opens"** alerts.
  6. An "AI explains, rules decide" note on screen, a credible-engineering signal given Saans Compass's band-mislabel lesson.

### Gaps
- Couldn't verify any "best time to go out" feature in Google Fit or Strava (Strava heatmaps concern activity, not air quality). No sources were fetched on these, so treat any such claim as unverified.
- SAMEER app (CPCB) feature details weren't fetched. Its data.gov.in "Sameer" resource has no API — [data.gov.in Sameer](https://www.data.gov.in/resource/sameer-national-air-quality-index)
- No judging results for the WeMakeDevs x AWS Environmental Hacks were found, so it's unknown which projects won.

---

## 6. Prioritized MVP feature list, hour estimates, and demo storyline

### Takeaway
A 2-3 person team can ship the must-haves in about 16-20 focused hours: 2 grounds, 15-minute ingest, freshness-aware confidence, recommended window, map. Add the alert and the Bedrock explanation as should-haves on day 2. Keep a seeded "smog morning" replay so the demo never depends on live data behaving.

### Cited Findings
- Comparable hackathon lessons: government feeds can refuse cloud connections, so have a backup source and label it. Bedrock may be blocked, so have a fallback. The LLM can mislabel AQI bands, so code decides and the AI explains — [AWS Builder Center: Saans Compass](https://builder.aws.com/content/3KYepS8KwMHLrsf8TZeefAMlayV/three-days-one-question-what-should-i-do-about-the-air-today)
- A green deploy isn't a working feature: in the Gen 3 write-up, deployments passed health checks but Bedrock returned 403s — [AWS Builder Center](https://builder.aws.com/content/3MvaWd5QFhnBQnb0g1LGW2Pb0uv/aws-amplify-gen-3-in-practice-postgres-sign-in-and-bedrock-ai-in-one-app-and-what-changed-from-gen-2)
- The first-version "cleanest hour" planner was judged inadequate by its own author — [Chiku.AI](https://builder.aws.com/content/3KYmF0tdqAnpSHKOcWAt1XgfCZT/chikuai)

### Inferences (proposed plan; estimates are judgment, not sourced)

**Must-have (about 16-20 h)**
| # | Feature | Hours |
|---|---|---|
| 1 | Amplify Gen 2 scaffold (`npm create amplify@latest`), sandbox, Hosting connected to GitHub, ap-south-1 | 1.5 |
| 2 | Seed 2-3 campus grounds (lat/lng, preferred slots) plus nearest-station discovery (WAQI geo/bounds, OpenAQ `/v3/locations`) and stored ground-to-station links with distance | 2 |
| 3 | Ingest Lambda `schedule: 'every 15m'`: fetch latest per linked station (WAQI primary, OpenAQ backup), store `R#` + `LATEST` with `observedAt`, TTL 7 days, idempotent put | 3 |
| 4 | Open-Meteo hourly PM2.5 forecast per ground (next 24-48 h) stored as `F#` items | 1 |
| 5 | Recommendation engine (pure function): for each ground and slot, compute expected PM2.5 (station nowcast blended with forecast, weighted by freshness), band (CPCB/US AQI), and a confidence score from distance, age and model agreement, with reasons | 3 |
| 6 | API: Function URL or Gen 2 custom query `getWindows(date)` | 1 |
| 7 | Frontend: ground cards with freshness badge ("updated 12 min ago, 0.3 km" vs "4 h ago, 9 km"), a slot timeline heat-strip, top recommendation banner, Leaflet map with ground and station markers and distance lines | 5 |
| 8 | Demo-safety: a "replay smog morning" toggle that loads a recorded snapshot from DynamoDB/JSON | 1 |
| 9 | Architecture diagram plus README plus attribution (WAQI/OpenAQ/Open-Meteo) | 1 |

**Should-have (about 5-7 h)**
- "Notify me when a clear window opens": evaluator runs after each ingest, detects a state change, and sends SNS email or a Telegram message. 2 h.
- Bedrock Converse (Nova Micro/Lite) for a two-sentence captain message, with band words injected and post-checked, a template fallback, and output cached per window. 2 h.
- 24-hour sparkline per station (Query `R#` range) showing the station's reporting gaps visually, which proves the freshness story. 1.5 h.
- Mobile-first polish and PWA "add to home screen". 1 h.

**Nice-to-have (only if ahead)**
- EventBridge Scheduler one-off `at()` reminder 30 minutes before the chosen slot. 1.5 h.
- Amazon Location Service map style instead of OSM. 2 h.
- Hindi output via Translate, voice via Polly. 1 h each.
- GRAP stage overlay (Delhi NCR) or college rule ("no outdoor practice above AQI 300"). 1 h.
- Team roster page with a share link or WhatsApp-share of the recommended slot. 1 h.
- Wind and fog from the Open-Meteo weather API (winter inversions). 1 h.

**Suggested 3-day schedule**
- Day 1: items 1-4, plus requesting Bedrock model access and creating the Telegram bot. End state: data is flowing.
- Day 2: items 5-7 and the alert. End state: a working app.
- Day 3: Bedrock text, sparkline, replay mode, diagram, 2-minute video, buffer.
- For a 1-day version: items 1, 3 (WAQI only), 4, 5 (simplified), 7 (cards only, no map), 8.

**Demo-video storyline (about 2-3 min)**
1. **Hook (15 s)**: "It's 6 am in December. Our captain has two grounds and one AQI app that says 'Moderate'. But that number is from a station 9 km away, last updated at 2 am." Show the real stale timestamp from a consumer app.
2. **Problem (20 s)**: grounds differ, stations differ, and timestamps are hidden. Choosing wrong means 22 players breathing smog for 90 minutes.
3. **Solution walkthrough (60-75 s)**: open Clear Air Window, show two ground cards: Ground A (station next door, 12 min old, High confidence) vs Ground B (distant, 4 h old, Low confidence, so the forecast is blended). Show the recommendation: "Ground A, 07:30-09:00". Show the timeline strip and map.
4. **Magic moment (20 s)**: trigger ingest (or wait for the 15-minute tick), the window flips to clear, and a phone shows the Telegram/email alert arriving.
5. **Architecture (20 s)**: diagram of EventBridge, Lambda ingest, DynamoDB (TTL time series), Lambda recommend (+ Bedrock explains), Amplify Hosting. Say "AI explains, rules decide" and give the cost: "$0/month on Free Tier".
6. **Close (10 s)**: who else this helps (school PE, morning-walk groups, running clubs) and the next step (more campuses, crowd-reported ground conditions).
- Tips: record with replay mode so data is deterministic, put the freshness badge on screen within the first 30 seconds (it's the differentiator), and show one real CloudWatch log or the EventBridge schedule console for proof it's live.

### Gaps
- Hour estimates are judgment-based. No benchmark data for hackathon build times exists.
- The hackathon's judging criteria (for "winterhacks") weren't available. Weighting of AWS-service usage vs UX vs impact is unknown.
