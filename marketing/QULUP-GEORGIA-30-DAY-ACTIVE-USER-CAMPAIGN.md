# QULUP — Georgia 30-Day Active User Acquisition Campaign

**Status:** Prepared; not live  
**Market:** Georgia  
**Initial test budget:** GEL 750/month (approved range GEL 500–1,000)  
**Primary outcome:** Activated and retained users, not impressions or raw registrations  
**Destination:** https://qulups.ge/

## 1. Guardrails

- Do not publish ads or spend money until the owner connects/authorizes the relevant ad account and confirms the payment method and final budget.
- Do not promise cash, guaranteed winnings, income, or rewards that are not explicitly available under current QULUP rules.
- Do not alter QULUP points, challenge rules, balances, eligibility, or Supabase business logic for marketing purposes.
- Preserve privacy: send only necessary, consented event data to advertising platforms; do not send raw email, phone, full name, balance, or challenge answers in event payloads.
- Treat the first month as a controlled test; scale only after verified activation and retention data.

## 2. Budget plan

Recommended first-month allocation at GEL 750:

| Channel / activity | GEL | Role |
|---|---:|---|
| Meta Ads (Facebook + Instagram) | 500 | Main paid acquisition channel |
| Creator / UGC production and small creator placements | 125 | Native Georgian demo videos |
| Creative variations / editing | 75 | Hooks, subtitles, cut-downs |
| Test reserve | 50 | Reallocate to best-performing creative after review |
| TikTok paid ads | 0 | Organic distribution only in month one |

For GEL 500: start with GEL 350 Meta, GEL 75 creator/UGC, GEL 50 editing, GEL 25 reserve.  
For GEL 1,000: cap Meta at GEL 700, creator/UGC at GEL 150, editing at GEL 100, reserve GEL 50.  
Do not force TikTok paid spend into this budget: verify Ads Manager minimums and billing eligibility before considering it later.

## 3. Audience and positioning

- Geography: Georgia; start broad, with Georgian-language creative. Avoid excessive interest stacking in a small market.
- Initial creative audience hypothesis: adults 18–34 interested in mobile games, puzzles, challenges, rewards, and casual digital entertainment.
- Exclude minors from targeting and do not use sensitive personal attributes.
- Position QULUP as a Georgian-language platform for completing digital challenges, playing mini-games, collecting QULUP Points, and tracking progress.
- Explain clearly what points are and are not; do not imply cash redemption or guaranteed prizes unless the specific offer and terms have been verified.

## 4. Creative test matrix

Produce at least 3 vertical 9:16 videos (10–20 seconds), with Georgian captions and a clear CTA:

1. Product demo: show the real QULUP interface and one challenge from start to completion.
2. Challenge hook: open with a short puzzle/gameplay moment, then show how to join.
3. Progress hook: show profile/progress/points using a real account and accurate current product behavior.

Primary CTA: “შედი QULUP-ზე, დარეგისტრირდი და სცადე პირველი გამოწვევა.”  
Destination: https://qulups.ge/  
Use only real product footage and verified claims. No fabricated testimonials, balances, prizes, scarcity, or user counts.

## 5. Measurement plan

Before launch, verify:
- GA4 property and web stream are connected and collecting events.
- Meta Pixel is connected to the correct business/ad account and domain.
- Events are tested in Meta Events Manager.
- UTM parameters persist through the registration flow.
- Events are deduplicated if browser Pixel and server Conversions API both send the same event.
- Consent/privacy notice accurately describes analytics and advertising measurement.

Recommended funnel events:
- page_view
- sign_up_started
- sign_up_completed
- first_challenge_completed
- active_day_7 (internal analytics cohort metric; do not send as a standard browser event without a clear definition)
- return_visit_7d (internal cohort metric)

Keep personally identifying information and sensitive gameplay/account data out of event names and parameters. Use pseudonymous IDs only where lawful, consented, and necessary. Do not send QULUP balances or reward values to ad platforms.

## 6. KPI definitions

- Cost per registration = paid spend / attributed completed registrations.
- Activation rate = new registrants completing at least one challenge within 24 hours / new registrants.
- Cost per activated user = paid spend / attributed new users completing a first challenge.
- D7 retention = activated cohort users active on day 7 / activated cohort users.
- Guardrail: monitor signup errors, challenge failures, page performance, complaints, and suspicious traffic.

Do not set a numeric CPA target until the first 7 days establish a baseline. Report spend, registrations, activated users, activation rate, D7 retention, and cost per activated user separately.

## 7. 30-day execution

### Days 1–3: readiness
- Confirm production domain, mobile registration and first-challenge flow.
- Connect and test GA4.
- Create/verify Meta Pixel and event mapping.
- Add UTM conventions and a simple campaign dashboard.
- Confirm privacy notice and consent behavior.

### Days 4–7: creative and QA
- Produce 3 Georgian vertical creatives.
- Test every ad destination on Android and iOS browsers.
- Verify events in analytics and Meta Events Manager.
- Confirm budget, audience, placements, payment method, and ad review status with owner.

### Days 8–14: controlled launch
- Launch Meta campaign only after owner authorization.
- Run 2–3 creative variants; keep targeting broad and adult-only.
- Check spend and event quality daily; do not optimize to clicks alone.

### Days 15–21: optimize
- Pause creatives with poor activation, not merely low click-through rate.
- Shift reserve toward creatives producing verified first-challenge completions.
- Review signup friction and challenge completion failures.

### Days 22–30: retention and decision
- Compare activation and D7 retention by creative/source.
- Prepare a month-end report and recommendation for the next budget.
- Scale only if cost per activated user and retention are acceptable.

## 8. Launch blockers / owner inputs

The campaign is not live until these are confirmed:
1. Access to the Meta Business Portfolio and ad account with permission to create/manage campaigns.
2. Confirmation of the payment method and exact spend cap.
3. Confirmation of the official QULUP Facebook and Instagram pages.
4. Confirmation of the current privacy/consent wording and whether analytics/advertising cookies require consent before firing.
5. Approval of the final Georgian ad copy and creative.

## 9. Current implementation findings

A source scan of the current `main/index.html` did not find standard Meta Pixel (`fbq`), TikTok Pixel (`ttq.load` / `ttq.track`), or Google Tag Manager (`GTM-`) initialization snippets. This is a source-level check, not proof about every production response or Cloudflare-injected script. Verify the live site and analytics accounts before installing duplicate tags.

The repository is `maisuradzee/qulani-`, default branch `main`. Preserve existing product behavior and Supabase business logic while adding measurement.
