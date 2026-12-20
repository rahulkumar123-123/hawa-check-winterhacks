# WeMakeDevs x AWS Winter Hacks (Bharat Builds Tour, Event 03): Rules, Judging, Deliverables, and the "Clear Air Window" Track

Research date: 2026-12-19 (Saturday). Build period ends at midnight IST on Sunday, Dec 20, so about 1.5 days remain.
Main sources: the official event page https://www.wemakedevs.org/aws/winter, the tour rulebook https://www.wemakedevs.org/aws/rules (last updated Dec 16, 2026), and the earlier events' project and winner pages.
Labels: **[OFFICIAL]** means stated on a WeMakeDevs page. **[INFERRED]** means my reasoning.

---

## 1. Timeline, deadline, deliverables, team size, eligibility

### Takeaway
Winter Hacks runs online Dec 17–20, 2026. Submissions close at midnight IST on Sunday, Dec 20, through the event's own form. Each team submits three things: a public repo, a short writeup, and a public or unlisted YouTube demo under 3 minutes. Teams have 1–4 members, all Indian university students aged 18+, and each member must verify student status on AWS Builder Center. There is no live demo, so judges see only what you submit, and a feature that appears only in the writeup does not count.

### Cited Findings
- **Dates and format [OFFICIAL]:** Online from anywhere in India, Dec 17–20, 2026, free to enter. Hosted by WeMakeDevs with AWS Builder Center. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Day-by-day plan [OFFICIAL]:** Thu Dec 17: clock starts 8 AM IST; form a team, pick an idea, create the repo. Fri Dec 18: full build day; ask for help on Discord. Sat Dec 19: get it working end to end and start the demo video. Sun Dec 20: submissions close at midnight; submit the repo, writeup, and a demo video under 3 minutes. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **FAQ, "When does it start and end?" [OFFICIAL]:** Starts Thursday, Dec 17 at 8 AM IST. Submissions close at midnight on Sunday, Dec 20. "The form closes at midnight IST. Repo, writeup and a demo video under three minutes." — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Three required parts [OFFICIAL, rulebook]:** a public repository, a demo video of up to 3 minutes, and a short writeup. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Writeup [OFFICIAL]:** Must cover the problem, the build, and where AWS fits. The rules set no length or format limit. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Video [OFFICIAL]:** Upload to YouTube, keep it under 3 minutes, and set it to public or unlisted. Check the link in a signed-out browser before submitting. It must show what the project does, who it's for, and where AWS fits. — [Rules](https://www.wemakedevs.org/aws/rules); [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Judging basis [OFFICIAL]:** Only what is submitted counts. There is no live demo or call. Features shown only in the writeup, and not in the video, don't count. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Form [OFFICIAL]:** Submit on the hackathon's own form, once per team, before the deadline shown there. The form closes at the deadline with no exceptions. — [Rules](https://www.wemakedevs.org/aws/rules)
- **No submission form link on the public page [OBSERVED]:** The only form linked is the credits request form (`/forms/winter-hacks-credits-request`). The submission form is presumably reached after check-in or sign-in (`/sign-in?next=/aws/winter?resume=register`). — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Teams [OFFICIAL]:**
  - Solo or up to 4 members, who can be from different universities or cities. Each member must qualify individually.
  - Each member registers with their own account; a captain cannot register others.
  - One submission per team, and one team per person per hackathon.
  - — [Rules](https://www.wemakedevs.org/aws/rules)
- **Eligibility [OFFICIAL]:**
  - University students in India aged 18 or over.
  - Each person needs a WeMakeDevs account and an AWS Builder Center profile with verified enrollment.
  - One tour registration covers all events; you check in to each hackathon.
  - Helpers, judges, and WeMakeDevs or AWS staff can take part but cannot win prizes.
  - — [Rules](https://www.wemakedevs.org/aws/rules)
- **Student verification [OFFICIAL]:**
  - Mandatory, but it can be done before or after submitting.
  - Free and takes about 2 minutes, through SheerID on AWS Builder Center; it may ask for a student ID, fee receipt, or enrollment letter.
  - The page also asks you to add a profile picture and bio, which earn badges, and says verification unlocks "$579 of rewards."
  - Faking student status means disqualification and possible permanent bans.
  - — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Timing rules [OFFICIAL]:**
  - Building must happen between opening and deadline. Planning and learning beforehand are fine.
  - Projects started before the opening don't qualify, even if rewritten during the event.
  - Open-source libraries, frameworks, public APIs, boilerplate, and starter templates are allowed. Judges assess only what you added during the event.
  - **Git history must match the event dates, or the whole team is disqualified.**
  - — [Rules](https://www.wemakedevs.org/aws/rules)
- **Licensing and credit [OFFICIAL]:** No specific open-source license is required. Anything you didn't write must be credited and under a license that permits your use. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Rights [OFFICIAL]:** You keep ownership. Entering allows WeMakeDevs and AWS to show the project and name the team in tour coverage. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Contact [OFFICIAL]:** contact@wemakedevs.org. The Discord at https://discord.gg/wemakedevs has team-forming channels. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)

### Inferences
- [INFERRED] "Midnight on Sunday, Dec 20" most likely means 23:59 IST on Dec 20, the end of Sunday, not 00:00 at the start of Dec 20. The day-by-day plan treats Sunday as a working day, which supports this. Still, plan to submit several hours early, because the form closes with no exceptions.
- [INFERRED] The video is the main artifact. With no live demo, and with writeup-only features ignored, every feature you want credit for, and the AWS usage, has to be visible in the ≤3-minute video.
- [INFERRED] Commit early and often during Dec 17–20. A single bulk commit, or commits dated before Dec 17 08:00 IST, put the whole team at risk of disqualification.
- [INFERRED] The repo must be public by submission time; private repos fail the requirement.

### Gaps
- The submission form isn't publicly visible, so I couldn't confirm its exact fields. Possible fields include a live URL, a list of AWS services, an AI-tools field, and team member handles.
- No official clarification on whether "midnight Dec 20" means 00:00 or 23:59.
- No stated date for winner announcements. The rules say winners are announced on the hackathon page and by email.

---

## 2. Judging criteria, weights, AWS requirement, credits, AI-tool policy

### Takeaway
There are five equally listed criteria with **no published weights**: Idea and impact, Built on AWS, Design and usability, Execution, and Demo video. Using AWS services or an AWS open-source project is **mandatory to win a prize**, and the AWS usage must be shown in the video. The specific services suggested for each idea, such as EventBridge, Lambda, DynamoDB, and Amplify for Clear Air Window, are suggestions and not stated requirements. Credits come from the Free Tier, with up to $200 for new accounts, and more can be requested. AI coding tools are allowed but **must be listed in the writeup**. Kiro, Amazon Q, and Bedrock are not mentioned or required anywhere.

### Cited Findings
- **Framing [OFFICIAL]:** "Build a working project with AWS that makes winter easier for someone or gives people a new way to celebrate the season." Theme: "Winter and the festive season." The brief adds: "Start with one person and one moment in their winter." — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **The five criteria [OFFICIAL]:**
  1. **Idea and impact:** who it's for, why they'd use it this season, and what it helps them do or makes fun.
  2. **Built on AWS:** "Using an AWS open-source project or AWS services is mandatory to win a prize."
  3. **Design and usability:** "Would someone who isn't on your team know what to do with it?"
  4. **Execution:** "One feature that runs beats five that almost do."
  5. **Demo video:** 3 minutes, showing what it does, who it's for, and where AWS fits.
  - — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **No weights [OFFICIAL, by absence]:** Neither the event page nor the rulebook publishes weights. The rulebook says all projects go to the same panel, are scored on the same criteria, that the decision is final, and that scores aren't published or discussed. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter); [Rules](https://www.wemakedevs.org/aws/rules)
- **Local vs deployed [OFFICIAL]:** "Projects built locally and projects deployed on AWS are judged with equal care." Building or deploying on the $200 free credits "counts in full for every track, including the deployed one." — [Winter Hacks page](https://www.wemakedevs.org/aws/winter); [Rules](https://www.wemakedevs.org/aws/rules)
- **AWS must be visible [OFFICIAL]:** "The project must use AWS, and the demo video must show it. Mentioning AWS only in the writeup is not enough." — [Rules](https://www.wemakedevs.org/aws/rules)
- **Credits and resources [OFFICIAL]:**
  - A new AWS account gets up to $200 in Free Tier credits plus always-free services. More can be requested through `/forms/winter-hacks-credits-request`.
  - Open-source tools listed (run locally, no account needed): Strands Agents, PartyRock, SAM CLI, LocalStack, Finch, EKS Anywhere, Firecracker, Corretto, OpenSearch, Cedar.
  - Cloud services listed: Lambda, API Gateway, EC2, Lightsail, Amplify, ECS/Fargate, S3, DynamoDB, RDS, Cognito, SageMaker AI.
  - Learning resources: workshops ("hundreds of step-by-step labs, built by AWS"), free 8-hour sandboxes, and Free Tier guides.
  - — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **AI tools [OFFICIAL]:** "AI coding tools are allowed. List every tool you used in the writeup." — [Rules](https://www.wemakedevs.org/aws/rules)
- **Kiro, Amazon Q, Bedrock [OFFICIAL, by absence]:** None is mentioned on the Winter Hacks page. The only AI-related items are Strands Agents, SageMaker AI, and Transcribe in one idea's tags. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Prizes, Winter Hacks [OFFICIAL]:**
  - "₹10 lakh" total, all in AWS credits: 1st place $3,000; 2nd–8th place $1,000 each.
  - Certificates for all submitters and for winners.
  - Top projects are featured in the WeMakeDevs wrap-up blog.
  - **No cash and no blog prize this time.** Earlier events had both; see section 4.
  - — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Prize conflict:** The tour page says each event's poster describes "₹20 lakh in cash prizes, cloud credits, and gadgets" and "about ₹1 crore" across the tour — [Tour page](https://www.wemakedevs.org/aws). Internshala describes "six" tour hackathons — [Internshala](https://internshala.com/competitions/bharat-builds-tour-2026-by-wemakedevs-x-aws/). The tour page lists only three events. The Winter Hacks page itself (₹10 lakh in credits) should be treated as authoritative for this event.
- **Amazon fast-track [OFFICIAL]:**
  - Up to 10 students per hackathon, from top projects. This is a ceiling, not a guarantee.
  - Open to pre-final-year (graduating 2028) and final-year (graduating 2027) students.
  - They are forwarded to Amazon University Talent Acquisition and skip the screening round, for a 6-month internship or a full-time role.
  - It is separate from prizes: "you don't have to win to be picked," and winning doesn't guarantee it.
  - Eligibility is checked against registration details and a Builder Center profile that must show verified status. Decisions are final with no reasons given.
  - — [Winter Hacks page](https://www.wemakedevs.org/aws/winter); [Rules](https://www.wemakedevs.org/aws/rules)

### Inferences
- [INFERRED] The four suggested tags for Clear Air Window (EventBridge, Lambda, DynamoDB, Amplify) read as the organisers' reference architecture: a scheduled ingest, a compute step, a store of readings with timestamps, and a hosted frontend. Using them makes the "Built on AWS" box easy to tick and easy to show on screen, but they are not formally required.
- [INFERRED] With no weights published and the line "One feature that runs beats five that almost do," the judges clearly reward working depth over breadth. Execution and the video are where most teams lose points.
- [INFERRED] With no live demo, judges cannot click around. "Design and usability" is judged mostly from the video, plus the live URL if they open it. A deployed URL is optional but adds credibility.
- [INFERRED] Fast-track selection is per student and favours strong engineering signals: a clean repo, tests, and clear architecture. A strong repo is worth having even if the project doesn't place.

### Gaps
- No criterion weights or scoring rubric are published anywhere I could find.
- Judges' names for Winter Hacks are not listed on the public page.
- Mentors, office hours, and livestreams are not mentioned on the Winter Hacks page; only Discord help is.

---

## 3. All Winter Hacks idea cards, and the "hard part" pattern

### Takeaway
There are six suggested ideas. Each gives a concrete persona and moment, one deliberately messy **"hard part"** about data quality, conflicts, or uncertainty, and a small serverless AWS stack. The organisers clearly want teams to solve that hard part honestly, not just build a CRUD app around it.

### Cited Findings (all [OFFICIAL] from the [Winter Hacks page](https://www.wemakedevs.org/aws/winter))

| # | Idea | Who and what | Hard part | Tags |
|---|---|---|---|---|
| 1 | **Fog Mode** | Enter both legs of a two-train commute; get alerts if the connection is at risk, with a backup service | When to alert, given patchy train data and variable platform-change times | EventBridge, Lambda, DynamoDB, SNS |
| 2 | **Shaadi Seating Solver** | Seat 400 wedding guests: warm spots for grandparents, wheelchair access, keeping certain guests apart | A workable plan when everyone wants the same tables, then re-adjusting for last-minute RSVPs | Amplify, Step Functions, Lambda |
| 3 | **Clear Air Window** | Help a campus cricket captain pick a time and ground for practice during winter smog. Compare nearby air-quality readings and show when each station last reported | "Making a useful comparison when one ground has a station next door and another has only a distant reading from hours ago." | EventBridge, Lambda, DynamoDB, Amplify |
| 4 | **Andaaz Se** | Turn a grandmother's spoken cooking commentary (gajar ka halwa) into a recipe a beginner can follow | Matching her words to her actions, especially gestures the microphone misses | Transcribe, Strands Agents, S3 |
| 5 | **Blanket Run** | Coordinate donated winter clothing: collection-point stock, shelter requests, claimed pickups | Keeping stock accurate when two volunteers claim the same bundle or needs change mid-route | Amplify, Lambda, DynamoDB |
| 6 | **Secret Santa, Sorted** | Gift exchange across cities with budgets, private wishlists, assignment reveals | A valid draw when some pairs are off-limits; late dropouts without exposing assignments | Amplify, Cognito, Lambda, DynamoDB |

- **Clear Air Window card, exact wording [OFFICIAL]:** "Help a campus cricket captain pick a time and ground for practice during a spell of winter smog. Compare nearby air-quality readings and show when each station last reported." Hard part: "Making a useful comparison when one ground has a station next door and another has only a distant reading from hours ago." — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)

### Inferences
- [INFERRED] Every hard part is about **deciding under imperfect or conflicting information**: patchy data, contention, ambiguity, or staleness. For Clear Air Window, judges will likely look for:
  - (a) **freshness and distance made explicit** for each ground: which station, how far away, and how old the reading is (the card literally says "show when each station last reported");
  - (b) **a principled, explainable way to compare unequal evidence**, such as confidence or uncertainty bands, discounting by distance and age, a fallback to modelled or forecast data, or refusing to recommend when the data is too poor;
  - (c) **an actionable output for one persona**: a ranked "ground X at time Y" recommendation for the captain, not a generic AQI map;
  - (d) **a time dimension** ("pick a time"), meaning a forecast or time window across the coming hours.
- [INFERRED] The tags map cleanly onto a design. EventBridge Scheduler polls the AQ sources on a schedule (for example, every 15–60 minutes). A Lambda normalises the readings and scores each ground. DynamoDB stores readings keyed by station and time, with `last_reported` and ground-to-station distances. Amplify hosts the captain-facing UI.
- [INFERRED] The "campus cricket captain" persona and "spell of winter smog" setting point at North-Indian winter AQI, such as Delhi NCR in December. Indian data sources (CPCB/DPCC via OpenAQ, Open-Meteo air-quality models) are the natural choice. The Environmental Hacks air winner used exactly these (section 4).

### Gaps
- The organisers have published nothing beyond the card. There is no guidance on data sources, expected number of grounds, or scoring method.
- I could not confirm whether teams may build their own idea instead of the suggested ones. The page frames them as "project ideas," and the theme is open ("Build something that helps someone through winter…"), which suggests free choice [INFERRED].

---

## 4. What previous Bharat Builds Tour winners built, and why they likely won

### Takeaway
The earlier events in the same tour (First Commit, Sept 2026; Environmental Hacks, Oct 2026) used **the same five criteria**, with a format of a 3-minute video and no live demo. The winners shared these traits:
- one specific human persona and moment;
- a real deployed AWS serverless stack (Amplify, CloudFront, API Gateway, Lambda, DynamoDB, EventBridge, Step Functions);
- live real data, with no faked demo mode;
- very honest READMEs that say what is estimated versus measured and what is built versus not;
- the rule "code decides, the LLM only words."

The Environmental Hacks **Air track winner, The Vayu Project, is close to Clear Air Window**: it explicitly shows each monitor's name, distance, and reading age, and refuses to advise on readings older than 6 hours.

### Cited Findings
- **Same criteria at earlier events [OFFICIAL]:** First Commit and Environmental Hacks listed the same five criteria: Idea and Impact; Built on AWS; Design and Usability; Execution ("working matters more than polished"); and a 3-minute demo video with no live demo. — [First Commit page](https://www.wemakedevs.org/aws/first-commit); [Env Hacks page](https://www.wemakedevs.org/aws/env)
- **Past winners highlighted on the Winter Hacks page itself [OFFICIAL]:** Suraksha (First Commit, 1st; Amplify), Beacon Night Shift (First Commit, 2nd; Lambda), The Vayu Project (Env Hacks Air winner; CloudFront), WristHeat (Heat and Water winner; API Gateway). — [Winter Hacks page](https://www.wemakedevs.org/aws/winter)
- **Environmental Hacks results [OFFICIAL]:**
  - Track winners, each ₹2L + $2k credits:
    - JunkSnap (Waste and Energy) — [code](https://github.com/Girish-Garg/JunkSnap)
    - **The Vayu Project** (Air, solo, Harsh Kumar) — [live on CloudFront](https://d3lmq1mze2gup3.cloudfront.net/), [code](https://github.com/hrsh-kr/the-vayu-project)
    - WristHeat (Heat and Water) — [code](https://github.com/varad-oss/wristheat)
  - Runners-up: **Dhuaan: a weather forecast for smoke** ([live on Amplify](https://main.d300fn6sn0z3go.amplifyapp.com/), [code](https://github.com/VividhDesign/dhuaan)), Teesri Shikayat, Quench, ClearSky.
  - — [Env Hacks projects](https://www.wemakedevs.org/aws/env/projects)
- **First Commit results [OFFICIAL]:**
  - 1st (Ship It): **Suraksha**, "an agentic companion for an aging parent" ([code](https://github.com/harshendram/firstcommit-hack), live on Amplify).
  - 2nd (Build It): **Beacon Night Shift**, "the on-call agent that fixes the 3 AM page with your voice," live on a Lambda function URL.
  - 3rd (Best UI): CampusEvac, on Amplify.
  - Runners-up: Magpie, FreshTrace, Expressive captions, Factcade.
  - — [First Commit projects](https://www.wemakedevs.org/aws/first-commit/projects)
- **The Vayu Project (Air track winner), from its README:** — [README](https://github.com/hrsh-kr/the-vayu-project)
  - **Problem framing:** City AQI apps give a city-wide number, but people need it for specific places. The story is a Delhi parent deciding whether to walk a child to school the morning after Diwali.
  - **Staleness and distance:** "Monitor readings older than six hours are not used," with no advice given from them. Each card names the monitor, its distance (for example, 3.8 km), and the reading's age. It chooses among about 7,000 monitors.
  - **Uncertainty labelling:** Every number is labelled Live, Estimate, or Measured. The indoor/outdoor ratios it assumes (60% indoors, 85% in parks) are stated openly. It notes that the US EPA PM2.5 AQI and the CPCB/GRAP scales differ.
  - **Data:** OpenAQ (CPCB, DPCC, IITM monitors), Open-Meteo weather and air-quality model data, MET Norway wind, NASA FIRMS fires.
  - **AWS:** CDK (TypeScript) on Graviton arm64 Lambdas, CloudFront + S3, API Gateway, DynamoDB (cache, quotas, accounts), **EventBridge Scheduler** (harvest jobs), Bedrock Nova Micro with a guardrail, Polly, Step Functions, Cognito, Secrets Manager, SSM, CloudWatch, X-Ray.
  - **Credibility signals:** "Code decides, AI only words." Real data with no demo mode, plus "recorded days" so judges can see bad-air features without waiting. 1,285 tests and a `make prove` gate. A built-versus-not-built table, a known-limits section, cost analysis, privacy, and an AI-usage disclosure (Claude Code at build time).
  - **Demo video:** https://youtu.be/Pz4peN0KGp4
  - **README order:** problem story → live, video, and blog links → differentiators → quick try → features → data authenticity → AWS services table → status table → limits → cost → run → AI usage → licence.
- **Dhuaan (Air-adjacent runner-up), from its README:** — [README](https://github.com/VividhDesign/dhuaan)
  - A 36-hour hourly smoke forecast from NASA FIRMS fires and Open-Meteo wind and boundary-layer data, with fire clusters ranked by "people-hours" of exposure.
  - Telegram and email alerts in English and Hindi, plus a replay of a past day (31 Oct 2025) to show it working.
  - AWS: SAM, **EventBridge Scheduler (every 3 h)**, Step Functions, 5 Python Lambdas (arm64), S3 data lake, API Gateway, **DynamoDB**, SNS, Amazon Location Service, **Amplify Hosting**.
  - It validated the forecast against observed CPCB AQI and states its limits explicitly: the Smoke Index is relative, not PM2.5.
- **Suraksha (First Commit 1st), from its README:** — [README](https://github.com/harshendram/firstcommit-hack)
  - Specific persona (Amma, with children in another city), "quiet by design," and asks the parent before escalating.
  - Amplify, Cognito, API Gateway, Lambda containers, Bedrock Nova 2 Lite, Transcribe, Polly, a DynamoDB single table, EventBridge (1-minute schedule), Step Functions escalation, Cedar policies, CDK.
  - Rules include "no silent LLM fallbacks; model handles language, code decides actions." It labels simulated history and lists its limitations.
- **Participant lessons from a Ship It project [Builder Center post]:**
  - Amplify plus an API Gateway HTTP API plus a single Lambda was the practical small-team stack.
  - DynamoDB on-demand worked, but it needed key-design thinking and conditional writes for uniqueness.
  - Verify any numbers an AI model generates against real data before showing them.
  - Set up CloudWatch logging early, and check CORS for both local and live origins.
  - — [AWS Builder Center post](https://builder.aws.com/content/3JaoGvcb0B9xMNxJkqMvx3OMssW/what-building-a-ship-it-project-taught-us-about-aws)

### Inferences
- [INFERRED] The Vayu Project is effectively a reference answer to the Clear Air Window hard part, applied to a different persona. To stand out, a Clear Air Window entry has to go further on the comparison itself. Options include:
  - an explicit confidence score per ground, built from distance, age, and agreement between station and model data;
  - side-by-side windows over time across grounds;
  - clear "insufficient data" states;
  - a "why this recommendation" explanation;
  - a recorded or replay smog day, so the demo works even if live AQI is clean on recording day.
- [INFERRED] Repeating patterns in the winning entries:
  - one named persona in the first 10 seconds of the video and README;
  - real public data (OpenAQ, CPCB, Open-Meteo) over mocks;
  - a deployed link (CloudFront, Amplify, Lambda URL);
  - an architecture diagram with an AWS services table;
  - candid limits and an "estimate vs measured" labelling scheme;
  - infrastructure as code (CDK or SAM);
  - tests;
  - an explicit AI-usage disclosure.
- [INFERRED] Solo entries can win (The Vayu Project was solo), so team size is not decisive.
- [INFERRED] A replay or "recorded day" mode was used by both air-quality winners (Vayu's "recorded days," Dhuaan's 31 Oct 2025 replay). It lets judges see the hard case on demand, and it is likely essential for Clear Air Window: the hard case (a stale, distant station) has to appear clearly in a ≤3-minute video.

### Gaps
- No public judge comments, scoring breakdowns, or wrap-up blog explaining *why* any project won. The rules say scores aren't published. I found no WeMakeDevs wrap-up blog for First Commit or Env Hacks via search.
- The Env Hacks "How it went" section was an empty placeholder at fetch time — [Env Hacks page](https://www.wemakedevs.org/aws/env).
- Judges' identities for any tour event were not found.
- An AWS Builder Center post by an Env Hacks attendee covers networking only and has no judging insight — [Builder Center post](https://builder.aws.com/content/3KYOnysZvFIdFKe3tmHFBqNe7rQ/meeting-devs-wemakedevs-x-aws-environmental-hacks).

---

## 5. Hints about how submissions are evaluated

### Takeaway
Evaluation is asynchronous and artifact-only: one panel scores the repo, writeup, and YouTube video against the five criteria, with no live demo and no published scores. There is no stated AI-assisted screening. The firm, checkable gates are:
- a public repo whose **git history falls within Dec 17–20**;
- a **≤3-minute YouTube video that shows AWS in use**;
- a writeup covering problem, build, and AWS, and **listing all AI tools**;
- each member's **verified student status** on Builder Center.

### Cited Findings
- **Panel and finality [OFFICIAL]:** One panel and the same criteria for everyone. The decision is final, and scores aren't published or discussed. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Only the submission counts [OFFICIAL]:** No live demo or call; features only in the writeup don't count. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Video content [OFFICIAL]:** It must show what the project does, who it's for, and where AWS fits, in under 3 minutes. The rules say to verify the link while signed out. — [Winter Hacks page](https://www.wemakedevs.org/aws/winter); [Rules](https://www.wemakedevs.org/aws/rules)
- **Pre-existing work [OFFICIAL]:** Judges assess only what was added during the event; git history is checked against the event dates. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Originality [OFFICIAL]:** Copying, or passing off an old project as new, disqualifies the team. — [Rules](https://www.wemakedevs.org/aws/rules)
- **Fast-track check [OFFICIAL]:** Based on registration details and the Builder Center profile, which must show verified status. — [Rules](https://www.wemakedevs.org/aws/rules)

### Inferences
- [INFERRED] Judges handle many entries, so the first 20–30 seconds of the video and the top of the README probably decide a lot. Lead with the persona and the "aha": Ground A looks better on paper, but its reading is 5 hours old from 12 km away, so the app recommends Ground B at 7–9 AM with high confidence.
- [INFERRED] Show the AWS console or architecture on screen in the video (EventBridge schedule, Lambda logs, DynamoDB items with `last_reported`, Amplify URL). The rules say mentioning AWS in the writeup alone is not enough.
- [INFERRED] Show any feature you want credited, including the stale or distant-station handling, in the video itself.
- [INFERRED] Submit hours before midnight IST on Dec 20, and confirm the YouTube link works while signed out.

### Gaps
- No evidence about AI-assisted screening, LLM-based pre-filtering, or automated repo checks beyond the git-date rule.
- No stated README requirements beyond the writeup's content (problem, build, AWS, AI tools).
- No limit on video file size or format beyond "YouTube, public or unlisted, under 3 minutes."
