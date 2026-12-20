# Estimating Air Quality at a Cricket Ground from Uneven Stations, and Communicating Uncertainty

Scope: confidence-weighted comparison of PM2.5/AQI at campus cricket grounds from nearby monitors that differ in distance and data age, for a north Indian winter smog context, plus UX and decision framing for a non-expert captain. Research was done with web search plus fetches of primary pages (about 17 tool calls). Where no source was found, the claim sits under Inferences or Gaps.

---

## 1. Spatial representativeness: how fast does PM2.5 correlation decay with distance (Delhi / IGP winter)?

### Takeaway
In Delhi, winter PM2.5 is dominated by a regional, city-wide signal. Station-to-station correlations are high (about 0.6–0.98), and a Gaussian-process fit over Delhi monitors found a length scale of about 98 km. Local hotspots still produce meaningful level differences (about 1.5–1.7x between stations, and up to ±25% within 1–2.5 km elsewhere). So a distant station tracks the timing of changes well but is less reliable on the absolute level at a specific ground. That argues for modelling level offset uncertainty growing with distance, not "correlation goes to zero at X km".

### Cited Findings
- Long-term Delhi analysis (2007–2021): pairwise correlations between sites were 0.62–0.92, interpreted as weak spatial variability. Each station correlated 0.81–0.95 with the all-station mean, which the authors call the best representative city value. — [AAQR, Trends and Variability of PM2.5 over Delhi](https://aaqr.org/articles/aaqr-22-04-ssea-0191)
- Five Delhi stations had pairwise correlations of 0.873–0.977 (pandemic-period study). — [ResearchGate, Effect of meteorological parameters... Delhi](https://www.researchgate.net/publication/393750267_Effect_of_meteorological_parameters_and_air_pollutants_association_with_health_risk_assessment_during_the_pandemic_in_Delhi_India)
- A Delhi-NCR multi-station assessment reported roughly 1.67-fold variation in PM2.5 across stations, so high correlation does not mean equal levels. — [ResearchGate, Four-year assessment... Delhi-NCR](https://www.researchgate.net/publication/337800679_Four-year_assessment_of_ambient_particulate_matter_and_trace_gases_in_the_Delhi-NCR_region_of_India)
- Delhi's regulatory network (2018 data) was found to have uneven representativeness and coverage. — [Verghese & Nema 2023, Env. Eng. Sci.](https://journals.sagepub.com/doi/10.1089/ees.2023.0029?icid=int.sj-full-text.similar-articles.6)
- Gaussian-process calibration of a Delhi low-cost network (10 low-cost nodes + 22 reference stations) fitted a spatial length scale of about 98 km. The authors say the model "majorly captures a regional trend rather than fine-grained local variations." — [Zheng et al. 2019, AMT 12, 5161](https://amt.copernicus.org/articles/12/5161/2019/amt-12-5161-2019.html)
- A 2026 PNAS study with a 49-site PurpleAir network along a 160 km transect found that rural PM2.5 in the Delhi region can exceed urban levels. It also found short-term variability driven by local sources (especially household combustion) that regulatory monitors and remote sensing systematically underestimate. — [PNAS 2026, Rural outdoor air pollution exceeds urban levels in the Delhi megacity region](https://www.pnas.org/doi/10.1073/pnas.2526851123)
- 28-sensor Delhi work concluded the public network is insufficient to find all hotspots. — [ResearchGate, Modeling fine-grained spatio-temporal pollution maps with low-cost sensors](https://www.researchgate.net/publication/364375148_Modeling_fine-grained_spatio-temporal_pollution_maps_with_low-cost_sensors)
- Method reference (Varese, Italy, not India). 16 sites in a 2 × 2 km domain around one traffic station. A spherical semivariogram for PM2.5 gave a **range of 2,500 m**, with ±25% deviation from the station (C/C_station within 0.75–1.25) used as the "representative" criterion. The station was representative for PM2.5 mass across most of the domain except two hotspots, but not for source apportionment. Limitation: one day of data. — [Representativeness of an AQ monitoring station for PM2.5, PMC6988503](https://pmc.ncbi.nlm.nih.gov/articles/PMC6988503/)
- The AirNow FAQ notes that monitors and sensors "reflect only the conditions at their specific location" and smoke "can vary considerably – even over small distances and times." — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)

### Inferences
- For a campus 1–5 km from a station, in Delhi-like winter conditions, the station will almost always get the **trend and category roughly right**. The main error is a **level offset** from local sources (a road next to the ground, biomass burning in adjacent settlements, construction dust). A reasonable hackathon assumption, consistent with the ±25% representativeness criterion and the 1.67x inter-station spread, is relative uncertainty of about ±10–15% for a station under 1 km away, growing to about ±25–35% at 5 km and about ±40–50% beyond 10 km. These are engineering priors, not published values, and should be labeled as such in the app.
- The literature does not support a hard cutoff. The 98 km GP length scale and the 2.5 km Varese range describe different things: regional co-variation versus fine-scale hotspot structure. Use a short length (about 2–5 km) for "how much do I trust this station's *level* at my ground" and accept that the *timing* signal is shared city-wide.
- Because two campus grounds are usually close together (often under 2 km apart), the true difference between them is often smaller than the uncertainty of either estimate. The app should expect "tie" to be a common honest answer (see section 5).

### Gaps
- No published empirical semivariogram range for PM2.5 specifically in Delhi or the IGP in winter was found. The PNAS 2026 supplement may contain one but was not fetched.
- No study quantified "% error vs distance" for a single CPCB station predicting a point 1–5 km away in India.

---

## 2. Temporal autocorrelation and the north Indian winter diurnal cycle: how stale is too stale?

### Takeaway
Hourly PM2.5 is strongly persistent. Lag-1h autocorrelation is about 0.96–0.97, falling to about 0.56 at 12 h in a Beijing dataset. Delhi winter has a pronounced bimodal diurnal cycle: a night and early-morning maximum under shallow inversions, an afternoon minimum when the boundary layer is deepest, and an evening rise. A 1 h old reading is nearly as good as current. A 3 h old reading is fine if it was taken at the same phase of the diurnal cycle, but is biased if it crosses the morning-to-afternoon transition. A 6 h+ old reading should be treated as a different regime and corrected with a model or diurnal profile, not persisted.

### Cited Findings
- Delhi winter: ventilation peaks in the afternoon, when boundary-layer height and wind speed are at their diurnal maxima. Shallow inversions (<100 m) are common at night and in the morning. — [ACP 19, 6843 (2019), IIT Delhi](https://acp.copernicus.org/articles/19/6843/2019/)
- Delhi PM2.5 highs coincide with rush-hour traffic and a shallow nocturnal boundary layer, while afternoon lows reflect dilution from a deeper boundary layer and less traffic. — [AAQR, Trends and Variability of PM2.5 over Delhi](https://aaqr.org/articles/aaqr-22-04-ssea-0191)
- SAFAR-based work found a **bimodal** December PM2.5 diurnal pattern in New Delhi (2013 and 2015). — [Search summary pointing to core.ac.uk/SAFAR paper](https://core.ac.uk/download/151499573.pdf) (figure not directly inspected)
- NCR (Faridabad) 2024: morning and evening PM2.5 peaks linked to traffic and stable winter boundary layers. — [MAPAN / Springer 2023](https://link.springer.com/10.1007/s12647-023-00656-8)
- Persistence statistics (indicative, from single-site projects, not peer-reviewed): Beijing hourly PM2.5 autocorrelation was 0.97 at 1 h and 0.56 at 12 h. A Singapore site was 0.96 at 1 h, 0.39 at 24 h and about 0 at one week. A Delhi-area nowcast project reports beating persistence by about 30–37% from 1–12 h, losing its edge at 24 h. — [GilbertOwen/beijing-pm25-forecasting](https://github.com/GilbertOwen/beijing-pm25-forecasting); [HJ291206/vayu](https://github.com/HJ291206/vayu)
- EPA forecasting guidance: persistence is a valid baseline against which other methods are compared, and "should not be used as the only forecasting method." — [EPA-456/R-03-002](https://www.airnow.gov/sites/default/files/2020-06/aq-forecasting-guidance-1016.pdf)
- EPA's NowCast deliberately "uses longer averages during periods of stable air quality and shorter averages when air quality is changing rapidly." This is an established precedent for weighting recent hours more heavily when conditions change. — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- Berlinghieri et al. evaluated six PM2.5 forecasts (physical, ensemble, AI) on two individual decisions: whether to go outside, and *when* to go outside for lowest exposure. They introduced a metric for the "when" task and concluded there is "meaningful room for improvement". Forecasts are not yet reliably good at picking the best hour. — [arXiv:2409.05866](https://arxiv.org/abs/2409.05866)

### Inferences
- Suggested staleness tiers for the app (engineering choice informed by the autocorrelation figures above):
  - **≤1 h**: "Live". Weight about 1.0.
  - **1–3 h**: "Recent". Weight decays, e.g. `exp(-age_h/3)`. Fine to use if still in the same diurnal phase.
  - **3–6 h**: "Stale". Adjust by the model's predicted change since the reading (see section 3) instead of persisting it raw. Widen uncertainty.
  - **>6 h**: "Old". Do not use it as the level. Use it only to bias-correct the model, or drop it.
- The diurnal cycle is the biggest single lever for a captain. In Delhi winter, the afternoon window (roughly 1–5 PM per the boundary-layer literature) is typically the cleanest. Choosing the *time* will usually matter more than choosing between two nearby *grounds*. The app should lead with the time window.
- A morning reading (e.g., 8 AM, near the peak) persisted to 3 PM will overstate afternoon pollution. An afternoon reading persisted into evening will understate it. Staleness error is therefore *directional*, which makes a simple "model delta" adjustment worthwhile.

### Gaps
- No peer-reviewed Delhi-specific hourly autocorrelation function or "error vs data age" curve was found. Numbers above come from Beijing and Singapore projects (GitHub) and should be labeled indicative.
- The exact hour of the afternoon minimum in Delhi winter was not extracted from a figure. The 1–5 PM window is inferred from boundary-layer timing descriptions.

---

## 3. Simple interpolation / fusion methods feasible in a Lambda (Python/JS)

### Takeaway
The most defensible method that is quick to build is **"model prior + station-anchored bias correction"**. Take an hourly gridded forecast (e.g., CAMS via the Open-Meteo Air Quality API) at each ground. Compute the model's bias at each nearby station (obs − model at the station's location and reading hour). Spread that bias to the ground with inverse-distance and age weights that shrink toward zero (fall back to the raw model) as stations get farther or staler. This is a lightweight version of the residual-kriging / Kalman-filter bias correction used operationally. It handles both "station next door" and "distant, hours-old reading" within one formula.

### Cited Findings
- Operational post-processing that kriges observed residuals (obs − model) at monitoring sites into a gridded correction field cut day-1 PM2.5 bias from −4.00 to −0.13 µg/m³. It relies on short-term persistence of bias. — [Atmos. Environ., Application of a statistical post-processing technique to a gridded operational AQ forecast](https://www.sciencedirect.com/science/article/abs/pii/S1352231014006967)
- Kalman-filter bias correction at station locations, then kriging of the biases, has been applied to CMAQ PM2.5 forecasts (PM2.5 test used only 3 stations). — [NOAA repository, PM2.5 analog forecast and Kalman filter post-processing for CMAQ](https://repository.library.noaa.gov/view/noaa/68213/noaa_68213_DS1.pdf)
- A Kalman filter has been used to estimate and subtract the hourly bias of CAMS ozone forecasts. — [ResearchGate, Kalman-filter bias correction... surface ozone](https://www.researchgate.net/publication/227694738_A_Kalman-filter_bias_correction_method_applied_to_deterministic_ensemble_averaged_and_probabilistic_forecasts_of_surface_ozone)
- Over India, CAMS reanalysis shows significant bias against 219 CPCB stations (ozone study; ML correction left residual bias). This supports *not* trusting raw CAMS levels in India. — [ResearchGate, Bias correction of ozone reanalysis over India](https://www.researchgate.net/publication/393417150_Assessment_of_bias_correction_technique_to_improve_ozone_reanalysis_dataset_over_India)
- A 2026 preprint downscales CAMS PM2.5 to about 1 km using station-guided pseudo-supervision (European test set). — [arXiv:2607.05292](https://arxiv.org/pdf/2607.05292)
- A Gaussian-process regression has been applied in Delhi to fuse and calibrate low-cost and reference PM sensors. This is a precedent for GP/kriging in this exact city, though the learned length scale (about 98 km) shows the fit captured mainly regional structure. — [Zheng et al. 2019, AMT](https://amt.copernicus.org/articles/12/5161/2019/amt-12-5161-2019.html)

### Inferences
Recommended algorithm (pure Python or JS, no heavy dependencies, runs in milliseconds in a Lambda):

```
For each ground g and each candidate hour t:
  M_g(t)   = model PM2.5 forecast at g, hour t           (CAMS / Open-Meteo prior)
  For each station s with latest reading O_s at time t_s:
     b_s   = O_s - M_s(t_s)                              (model bias at station, at the hour it was observed)
     w_s   = q_s * exp(-d_gs / L) * exp(-age_s / T)      (L≈3 km, T≈3 h; q_s=1 reference, 0.5 corrected low-cost)
  b_g      = Σ w_s b_s / (k + Σ w_s)                     (k≈0.3: shrink toward 0 → fall back to model when evidence is weak)
  Est_g(t) = M_g(t) + b_g        (or multiplicative: M_g(t) * ratio_g — often better for skewed PM2.5)
  σ_g(t)   = sqrt( σ_model² · k/(k+Σw)  +  spread_of_b_s² + σ_dist² + σ_age² )
```

- Using the *bias* rather than the raw reading means a 6 h old morning reading still contributes useful information ("CAMS is running 40% low today near campus") without being wrongly persisted into the afternoon. This addresses the core problem statement directly.
- Multiplicative (ratio) correction is usually more stable for PM2.5 because errors scale with concentration. Clamp the ratio (e.g., 0.33–3) to resist a single faulty sensor.
- Plain **IDW on raw readings** is a fine fallback when no model is available, but it cannot handle staleness or the diurnal cycle. Weight with the same `exp(-d/L)·exp(-age/T)` and report the weighted spread as uncertainty.
- **Full kriging or GP** is feasible (scikit-learn `GaussianProcessRegressor`, or a hand-rolled 2×2 to 10×10 solve). With only 2–6 stations near a campus, though, the variogram cannot be estimated reliably, so it adds complexity without defensible gains. Present it as "future work".
- **Nearest-station only** is the simplest option, but it makes the "next-door vs distant-and-stale" comparison unfair. The model-prior approach is what makes the two grounds comparable on the same footing.

### Gaps
- No India-specific evaluation of CAMS PM2.5 bias-correction with CPCB stations using Kalman or kriging was found. The method is transferred from US/EU and ozone work.
- Exact parameter values (L, T, k, q) have no literature source for this setting. They are tunable priors and should be validated by leave-one-station-out cross-validation on a few days of CPCB data if time permits.

---

## 4. Constructing a confidence score / uncertainty interval, and how existing products show it

### Takeaway
Combine four factors (distance, data age, sensor type, and agreement between sources) into one interval, then map that to a three-level confidence label (High / Medium / Low). EPA's AirNow Fire and Smoke Map is the best documented precedent. It encodes **device type by marker size**, **missing data by gray**, applies QC and a correction equation to low-cost sensors, drops sensors that disagree with neighbours, and uses a **10% buffer around category breakpoints** before calling a trend. All of these transfer directly.

### Cited Findings
- AirNow Fire and Smoke Map marker encoding: **large circles** = permanent regulatory-grade monitors; **medium circles with "T"** = temporary smoke monitors; **small circles** = low-cost sensors meeting performance targets (PurpleAir, Clarity, etc.). "If a circle is gray, that indicates the data is not available." — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- Low-cost sensor pipeline: QC checks remove data when a sensor's internal channels disagree; a US-wide correction equation is applied; then NowCast averaging. Indoor and malfunctioning sensors are excluded. The correction was built from PurpleAir sensors co-located with monitors in both ambient and smoke conditions. — [EPA, Technical approaches for sensor data on the Fire and Smoke Map](https://www.epa.gov/air-sensor-toolbox/technical-approaches-sensor-data-airnow-fire-and-smoke-map)
- Sensors that agencies flag as strongly influenced by local sources, long-term erroneous compared with nearby sensors, or mislocated may be removed. Newly registered sensors may take up to 48 h to appear. — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- Trend labels (Stable / Variable / Worsening / Improving) are derived from whether nearby sensors all sit within, above, below, or on both sides of the current category. A **10% buffer** around each breakpoint prevents small fluctuations being labeled as a change. — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- The primary display is the NowCast AQI, which updates hourly, because it links to health messaging. A separate rapidly refreshed "trend" view uses short-average sensor data. — [EPA PurpleAir/smoke webinar, 2021](https://www.epa.gov/sites/default/files/2021-05/documents/toolsresourceswebinar_purpleairsmoke_210519b.pdf)

### Inferences
Suggested confidence construction (transparent, explainable to judges):

| Factor | High | Medium | Low |
|---|---|---|---|
| Nearest usable source distance | <1.5 km | 1.5–5 km | >5 km or model-only |
| Age of that reading | ≤1 h | 1–3 h | >3 h |
| Sensor type | Reference (CPCB CAAQMS) | Corrected low-cost | Uncorrected low-cost / model only |
| Agreement (spread of station-implied bias, or station vs model) | <15% | 15–35% | >35% or single source |

- Confidence = the *worst* of the factors (a weakest-link rule), or an evidence weight `W = Σw_s` bucketed. The weakest-link rule is easier to explain on a card: "Medium confidence: nearest station is 4 km away."
- Show the interval as an **AQI category range** ("Poor to Very Poor") rather than ±µg/m³. Non-experts act on categories, and NAQI health text is per category.
- Borrow AirNow's 10% breakpoint buffer: if the estimate's interval straddles a category breakpoint, show both categories rather than snapping to one.
- Products such as IQAir, Google Air Quality API and BreezoMeter do interpolate or model between stations. No public documentation was found on how (or whether) they show per-location confidence, so they should not be cited as precedent for confidence display.

### Gaps
- No primary documentation was found for IQAir, Google AQ or BreezoMeter interpolation uncertainty. These were not searched in depth given the call budget.
- The exact AirNow rule for when a sensor reading becomes "not available" (gray) by age was not found in the FAQ text.

---

## 5. Decision framing: best time window + ground, ties, go / caution / indoors

### Takeaway
Recommend a **(time window, ground) pair** and rank on the *conservative* end of the interval (the upper bound), not the point estimate. Declare a tie when intervals overlap substantially, and break ties on practical factors (confidence first, then convenience). Map outcomes to three actions keyed to NAQI categories, with a rule that low confidence near a threshold rounds toward caution.

### Cited Findings
- Research on everyday uncertain decisions (bus arrival) found that **quantile dotplots and CDF plots** led to better decisions than textual uncertainty or no-uncertainty displays. Quantile dotplots with 50 outcomes gave expected payoffs at 97% of optimal. — [Fernandes et al., CHI 2018, Uncertain bus decisions](https://mucollective.northwestern.edu/files/2018-UncertainBusDecisions-CHI.pdf); [UW IDL summary](https://idl.uw.edu/papers/uncertainty-bus)
- Quantile dotplots reduced variance of probabilistic estimates about 1.15x compared with density plots on small mobile screens. — [Kay et al., CHI 2016, When(ish) is my bus?](https://idl.uw.edu/papers/when-ish-is-my-bus)
- The "count k dots from the risky end" heuristic ("if we are willing to miss a bus 2 out of 20 times... count up 2 dots") is a ready-made pattern for risk-tolerance decisions. — [Vega quantile dotplot example](https://vega.github.io/vega/examples/quantile-dot-plot)
- Forecast skill at picking the lowest-exposure hour is limited. Berlinghieri et al. built a dedicated metric for the "when to go outside" decision and found "meaningful room for improvement." — [arXiv:2409.05866](https://arxiv.org/abs/2409.05866)

### Inferences
- **Ranking rule**: score each (ground, 2 h window) by the upper bound of the interval, e.g. P80 PM2.5. This penalizes uncertain options, so a distant, stale ground cannot "win" just because its stale reading happened to be low.
- **Tie rule**: if the two grounds' P20–P80 intervals overlap by more than about 50%, say "No meaningful difference between grounds at 3–5 PM; pick by convenience". Then name the higher-confidence ground as the tie-breaker. This honest answer directly addresses "one ground has a station next door and another has only a distant reading."
- **Time-first framing**: present "Best window today: 2–4 PM (Moderate to Poor)" first and ground choice second, since the diurnal swing is typically larger than the spatial difference between nearby grounds (see section 2).
- **Action mapping** (NAQI-based; see section 6 for sources):
  - **Go** (NAQI Good / Satisfactory, 0–100): normal practice.
  - **Caution** (Moderate 101–200, and Poor 201–300 with short, lighter sessions): shorten, cut sprint and bowling volume, longer breaks, skip for asthmatic players.
  - **Move indoors / cancel outdoor** (Very Poor ≥301, Severe ≥401, or whenever GRAP Stage IV / an official sports suspension is in force): no outdoor session regardless of estimate.
  - **Uncertainty rule**: if confidence is Low and the interval crosses into the next-worse action band, recommend the worse band ("Probably Caution, could be Indoors: data is 5 h old from 6 km away").

### Gaps
- No sports-specific guidance was found on how long practice can safely run at a given AQI. Durations are inferences from EPA "reduce prolonged or heavy exertion" wording.
- No study was found on how non-experts interpret AQI *ranges* (e.g., "Poor–Very Poor") versus point values.

---

## 6. Health guidance for vigorous outdoor exercise, and cricket / sports smog precedents

### Takeaway
Indian NAQI health statements escalate from "breathing discomfort on prolonged exposure" (Poor) to "respiratory illness on prolonged exposure" (Very Poor) to effects on healthy people (Severe). US EPA guidance is more explicit for exertion: everyone should reduce prolonged or heavy exertion from "Unhealthy" (US AQI 151+, roughly PM2.5 >55 µg/m³). That is well below Delhi winter's typical "Poor/Very Poor" levels. Cricket and Delhi authorities have real precedents: the 2017 Kotla Test stoppage, Bangladesh training in masks in 2019, and CAQM's December 2025 order suspending all outdoor sports in Delhi-NCR.

### Cited Findings
- NAQI categories and health statements (CPCB): Good 0–50, Satisfactory 51–100, Moderate 101–200, Poor 201–300 ("breathing discomfort to most people on prolonged exposure"), Very Poor 301–400 ("respiratory illness on prolonged exposure"), Severe 401–500 ("affects healthy people and seriously impacts those with existing diseases"). — [CPCB AQI Bulletin 2020-11-09](https://cpcb.nic.in//upload/Downloads/AQI_Bulletin_20201109.pdf); [NIUA, National AQI report](https://smartnet.niua.org/sites/default/files/resources/Air%20Quality%20Index.pdf)
- The MoHFW advisory wording differs slightly for Severe ("respiratory illness in healthy people on prolonged exposure..."). It notes that Poor can cause discomfort in vulnerable people even on short exposure. — [NCDC/MoHFW Advisory on Air Pollution and Health](https://ncdc.mohfw.gov.in/wp-content/uploads/2024/05/1-ADVISORY-ON-AIR-POLLUTION-AND-HEALTH.pdf)
- NAQI was launched on 17 October 2014. — [IES Arthapedia, National AQI](https://ies.gov.in/index.php/arthapedia/concept/national-air-quality-index)
- US EPA Air Quality Guide for Particle Pollution: USG (101–150), sensitive groups (heart/lung disease, older adults, children, and in later versions people with diabetes and lower-SES groups) reduce prolonged or heavy exertion. Unhealthy (151–200): sensitive groups avoid prolonged or heavy exertion, everyone else reduces it. Very Unhealthy (201–300): sensitive groups avoid all outdoor physical activity, everyone else avoids prolonged or heavy exertion. EPA notes that reducing level and/or duration of exertion reduces inhaled dose. — [AirNow Air Quality Guide for Particle Pollution (2023)](https://www.airnow.gov/sites/default/files/2023-03/air-quality-guide-for-particle-pollution_0.pdf); [2015 version](https://www.airnow.gov/sites/default/files/2021-03/air-quality-guide_pm_2015_0.pdf). Wording differs across versions.
- **Dec 2017, India vs Sri Lanka 3rd Test, Feroz Shah Kotla, Delhi**: Sri Lankan fielders wore masks and play was halted for about 20 minutes after complaints of breathing difficulty. Sri Lanka at one point had too few fit fielders. — [ESPNcricinfo](https://www.espncricinfo.com/story/delhi-pollution-interrupts-india-sri-lanka-test-1128301); [SBS](https://www.sbs.com.au/language/punjabi/en/article/cricketers-wear-pollution-masks-during-india-sri-lanka-delhi-test-match/kkaru6u6o)
- Described by PTI as the first time in Test history a side took the field in masks. Air quality was reported at about 18x the WHO safe level. The ICC asked its medical committee for guidance. The BCCI accused Sri Lanka of a "big fuss" but said it would factor pollution into future Delhi scheduling. — [ESPNcricinfo, ICC to take up pollution issue](https://www.espncricinfo.com/print/story/1128775); [WEF](https://www.weforum.org/stories/geographies-in-depth/an-international-cricket-match-is-halted-by-indias-toxic-smog/)
- **3 Nov 2019, India vs Bangladesh 1st T20I, Arun Jaitley Stadium, Delhi**: played during a declared public health emergency (schools and construction shut from 1 Nov). Bangladesh players and coach Daniel Vettori trained in masks. Environmentalists asked BCCI president Sourav Ganguly to shift the game. It went ahead with 25,000+ spectators. — [ESPNcricinfo, Pollution-related emergency but T20I to go ahead](https://www.espncricinfo.com/ci/content/story/1205374.html); [DNA India](https://www.dnaindia.com/cricket/report-thinking-about-getting-more-masks-bangladesh-team-struggle-to-cope-with-delhi-smog-2799671); [Outlook India](https://www.outlookindia.com/amp/story/sports/ind-vs-ban-1st-t20i-focus-on-players-safety-as-bcci-decides-against-shifting-venue-amid-severe-air-pollution-in-delhi-news-341267)
- Ganguly acknowledged "tough conditions" for the 2019 T20I. — [ESPNcricinfo](https://www.espncricinfo.com/print/story/1205633)
- **Dec 14, 2025**: CAQM ordered an immediate suspension of all outdoor physical sports in Delhi-NCR, writing to the chief secretaries of Delhi, Haryana, Rajasthan and UP. It noted some schools and institutions were still holding outdoor sports despite earlier instructions and a Supreme Court order of 19 Nov. Issued alongside GRAP Stage IV. — [Tribune India](https://www.tribuneindia.com/news/delhi/caqm-warns-of-health-risks-orders-suspension-of-outdoor-sports-in-delhi-ncr); [Business Today](https://www.businesstoday.in/india/story/amid-toxic-air-caqm-orders-halt-on-school-sports-in-delhi-ncr-warns-of-health-dangers-506590-2025-12-14); [News On Air](https://www.newsonair.gov.in/caqm-orders-ban-on-outdoor-sports-in-ncr)
- Nov 2025: the Delhi government ordered schools to suspend outdoor sports until December. Delhi schools and colleges suspended outdoor sports over severe pollution. — [AsiaNews](https://www.asianews.it/news-en/Delhi-schools-halt-outdoor-sports-due-to-air-pollution-64334.html); [Free Press Journal](https://www.freepressjournal.in/education/delhi-schools-colleges-suspend-outdoor-sports-activities-over-severe-air-pollution)
- GRAP Stage IV (AQI >450 "Severe+") bans construction and demolition and non-essential truck entry, and lets states consider closing educational institutions. — [Business Standard](https://www.business-standard.com/india-news/delhi-s-aqi-turns-severe-plus-grap-stage-vi-rules-kick-in-key-points-124111800170_1.html); [Deccan Herald](https://www.deccanherald.com/amp/story/india%2Fdelhi%2Fgrap-4-invoked-in-delhi-as-aqi-crosses-400-what-this-means-for-schools-metros-and-buses-3831194)

### Inferences
- NAQI is much more permissive than US AQI at the same concentration: NAQI "Moderate" covers 61–90 µg/m³ PM2.5 (24 h), which EPA would call Unhealthy. Cricket practice is prolonged (2–3 h) vigorous exertion with mouth breathing, so the app should treat NAQI **Poor (201+) as "Caution/shorten"**, not "fine". Citing both scales is defensible.
- The app should include an **override flag**: if GRAP IV or a CAQM/state outdoor-sports suspension is active, show "Outdoor sports suspended by order" regardless of estimates. This is a legal and institutional fact, not an estimate.
- The 2017 Test is a strong demo-story hook: a decision was made on a city-level AQI number while players on the field experienced something else, which is exactly the point-estimate-vs-uncertainty problem.

### Gaps
- No BCCI formal policy on air quality thresholds for play was found. ICC said it would consult its medical committee in 2017, but no resulting guideline was located.
- WHO 2021 guideline values (PM2.5 24 h = 15 µg/m³, annual = 5 µg/m³) were not re-fetched in this session. They are well known, but the report writer should cite the WHO 2021 AQG document directly.
- The CPCB NAQI PM2.5 breakpoints (0–30, 31–60, 61–90, 91–120, 121–250, 250+ µg/m³ 24 h) are from background knowledge and were not verified against a fetched CPCB page in this session.

---

## 7. UX patterns for data freshness and confidence

### Takeaway
Keep the last value visible but visually degrade it as it ages (fade or dim, a clock icon, "3 h ago"). Use gray only for "no data". Encode source quality with marker size, as AirNow does. Show uncertainty as a category range or a small quantile dotplot rather than prose. Never silently present a stale number with the same visual weight as a live one.

### Cited Findings
- AirNow: gray marker = data not available. Marker size = device class (regulatory > temporary > low-cost sensor). — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- AirNow trend arrows: down = improving, up = worsening, horizontal = stable, with a 10% breakpoint buffer. — [AirNow Fire and Smoke Map FAQs](https://document.airnow.gov/airnow-fire-and-smoke-map-faqs.pdf)
- Practitioner guidance: keep the last value but mark it as old "right on the value: dim it, add an icon, and show when it last updated". Staleness should get more visually prominent the older it gets, because a frozen number looks exactly like a live one. — [Learn Dashboard Design, Empty, Error and Stale States](https://learndashboarddesign.com/blog/designing-only-for-good-data/)
- Distinguish four states: current reading, stale last reading, unavailable device, unknown value. A reading that stays "green" after the device stopped reporting is misleading. — [AI Dream Builders, sensor dashboard staleness](https://www.aidreambuilders.com/blog/sensor-dashboard-stale-readings)
- Show "Updating…" during refresh and "Last updated 2m ago" when serving cached data, and never silently swap visible numbers. — [Stale-while-revalidate UI patterns](https://blog.michaelsam94.com/web-performance-stale-ui-patterns/)
- In time-series charts, show a labeled gap where data stopped instead of a flat line. — [Learn Dashboard Design](https://learndashboarddesign.com/blog/designing-only-for-good-data/)
- Quantile dotplots and CDF plots outperform textual uncertainty for everyday decisions on mobile. — [Fernandes et al., CHI 2018](https://mucollective.northwestern.edu/files/2018-UncertainBusDecisions-CHI.pdf); [Kay et al., CHI 2016](https://idl.uw.edu/papers/when-ish-is-my-bus)

### Inferences
Concrete UI pattern for the captain view:
- **Recommendation card**: "Best: Ground B, 2:00–4:00 PM · Moderate to Poor · Caution: keep it to 90 min". Confidence chip: "Medium: nearest station 3.2 km, 40 min ago".
- **Per-ground row**: AQI color band drawn as a *range bar* (P20–P80), not a dot. The bar is wider and more transparent when confidence is lower.
- **Source line** under each ground: "Based on CPCB station 0.4 km away · 20 min ago" versus "Based on CAMS forecast corrected by station 6 km away · 5 h ago". This plain-language provenance is the single most important honesty feature.
- **Freshness badge** tiers matching section 2: Live (≤1 h, solid), Recent (1–3 h, normal), Stale (3–6 h, dimmed + clock icon), Old (>6 h, hatched/greyed, "not used for level").
- **Tie state**: an explicit "Too close to call" chip, with a sentence on why ("both grounds within the same range; Ground A's data is fresher").
- **Hour strip**: a 24 h ribbon of AQI category colors for today with the recommended window outlined. Uncertainty is shown by striping cells where the interval spans two categories.
- **Map markers** (if a map is shown): size = sensor class (AirNow convention); opacity = freshness; gray = no data.

### Gaps
- No peer-reviewed study specifically on visualizing *data age* (as opposed to forecast uncertainty) for air quality was found. Freshness guidance above is practitioner-level.
- PurpleAir's and IQAir's exact staleness display rules (e.g., when a marker greys out) were not verified.
