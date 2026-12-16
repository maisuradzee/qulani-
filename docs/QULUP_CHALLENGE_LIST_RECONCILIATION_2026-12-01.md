# QULUP challenge list reconciliation — 2026-12-01

## Root cause confirmed in production

The K1 public challenge loader queried `qulup_challenges` using only `active = true`. It did not reject blank titles/descriptions or filter future start dates and expired end dates.

Production query found 11 rows:
- 9 active rows with blank title and blank description, each configured for target 1 and 50 points; all were created by the same QULUP admin account within about four seconds on 2026-11-11.
- 1 expired challenge ("ჩაეხუტე მეგობრებს", end date 2026-11-05) still marked active.
- 1 complete, future-dated challenge ("ესტუმრე ქულაპს ყოველდღიურად", target 30, 500 points, 20 Q-lari, end date 2026-12-11).

The 9 blank rows had no associated user progress or submissions. They were deactivated rather than deleted to preserve audit history. The expired row was also deactivated. The one complete future-dated challenge was preserved.

## Production database repair

- Deactivated 10 incomplete/expired rows.
- Added `qulup_challenges_title_description_nonempty` CHECK constraint as NOT VALID. PostgreSQL enforces it for new/updated rows while leaving historical invalid rows available for admin review.
- Final count: 11 total, 1 active, 10 inactive; 1 currently valid public challenge.

## K1 frontend repair

- Public challenge cards now require active status, non-empty title and description, and a start/end date window that includes the current time.
- Admins load all records (including inactive/invalid legacy rows) so they can inspect and manage them; the admin list labels incomplete, inactive, expired and active records.
- New challenge saves validate trimmed title and description before upload/insert.
- Save button is disabled while a save is in progress to prevent duplicate submissions.
- Editing an existing challenge no longer overwrites `created_by` or automatically reactivates it.

## Verification

- 12/12 inline JavaScript blocks pass syntax compilation.
- 443 HTML IDs scanned. Three duplicates are pre-existing/dynamic template IDs (`taskNote`, `receiptFile`, and literal template `${esc(x.id)}`); no new challenge-specific duplicate IDs were introduced.
- Production database: 1 active valid challenge remains; 10 invalid/expired records are inactive.
- New HTML is a local candidate only; Netlify deployment and authenticated browser acceptance have not been performed.
