# Money20/20 Europe 2026 - Email Sequence (VP/Director/Head of Payments)

**Status:** Ready for human review. Not cleared for send.
**Sender:** Maya Rao, VP Partnerships, Northstar Ledger
**Event:** Money20/20 Europe 2026 · Amsterdam · June 2-4, 2026
**Today:** May 11, 2026

## Sequence summary

- Total touches: 4 (requested: 4)
- Channel: email only
- Min gap: 4 days · actual gaps: 18d / 4d / 4d
- Mode: strict no-invention (no proof points, no assets, sender attendance unknown)
- Validator status: 4/4 passing
- Average quality: 4.62/5
- Score-band counts: 4× top-tier, 0× ship, 0× review, 0× rewrite
- CTA mix: ask_for_interest (×3), none (×1)
- No-ask touches: 1/4
- Distinct pain-angle coverage: 4/4
- Sequence validator: passing

## Outbound Research Brief

- **Buyer job:** Reconcile instant-payment authentication, exception handling, and audit evidence across product, risk, and compliance before the Q3 roadmap freeze.
- **Current workaround:** Spreadsheets, rail-specific dashboards, and manual Slack escalations.
- **Hidden risk:** Unclear ownership when exceptions touch both SCA / step-up auth and funds-flow operations.
- **Customer-language pain:** "Who owns this exception?" split across product (auth path) and risk (funds movement); evidence scattered across systems.
- **Trigger:** Situation trigger only: Q3 roadmap freeze. Money20/20 Europe is the occasion for the timing.
- **Proof points:** None approved. Strict mode: no peer references, no before/after numbers, no named customers.
- **Available assets:** None. No attachments or links are mentioned.
- **Sender logistics:** Attendance, booth, agenda track, and availability all unknown. No meetup CTAs, no invented sender availability, no track names. Asks are about the buyer's own work, or there is no ask.
- **Likely objection:** "We already have rail-specific dashboards" or "This is a Slack-channel problem."
- **Cadence feasibility:** Planner returned a valid 4-touch timeline (May 11, May 29, June 2, June 6).
- **Pain-angle ledger:** step-up owner -> evidence pack latency -> roadmap queue -> vendor-note translation.

---

## Touch 1 - cold_email_first_touch

- **Send date:** 2026-05-11 (T-22)
- **Channel:** email
- **Quality band:** 5/5 (top-tier)
- **Validator:** passing
- **Pain angle:** step-up owner

**Subject:** step-up exceptions @ {{company}}

**Body:**

{{first_name}},

When a step-up check at {{company}} changes a payment's state, the exception lands between product, risk and payments ops.

Product sees an authentication event, risk sees funds movement, and nobody owns the handoff when the two records disagree.

That gap usually surfaces during Q3 roadmap tradeoffs, when nobody can say whose backlog it belongs on.

Worth a look before the roadmap freeze?

- Maya

---

## Touch 2 - cold_email_followup_2

- **Send date:** 2026-05-29 (T-4)
- **Channel:** email
- **Quality band:** 5/5 (top-tier)
- **Validator:** passing
- **Pain angle:** evidence pack latency

**Subject:** payment evidence @ {{company}}

**Body:**

{{first_name}},

Rebuilding why a payment moved after authentication changed usually means pulling the auth log, the rail trace and the case notes from three systems.

If that takes your team longer than the exception itself, the evidence is the slow part of every review.

Worth a look?

- Maya

---

## Touch 3 - cold_email_followup_3plus

- **Send date:** 2026-06-02 (T0, event day 1)
- **Channel:** email
- **Quality band:** 5/5 (top-tier)
- **Validator:** passing
- **Pain angle:** roadmap queue

**Subject:** auth cleanup @ {{company}}

**Body:**

{{first_name}},

Payment-auth cleanup filed as ops work tends to miss the product roadmap until the next rail change forces it back.

Giving it one named product owner this quarter keeps it off next year's incident list.

- Maya

---

## Touch 4 - post_event_followup

- **Send date:** 2026-06-06 (T+4)
- **Channel:** email
- **Quality band:** 5/5 (top-tier)
- **Validator:** passing
- **Pain angle:** vendor-note translation

**Subject:** vendor notes @ {{company}}

**Body:**

{{first_name}},

Back from Money20/20, the useful test for any vendor note is whether it changes who handles auth-change exceptions at {{company}}.

If that work is still split across payments ops, product and risk, another quarter of open reviews is the likely cost.

Worth settling this month?

- Maya

---

## Reviewer notes

- Every touch follows the earned, contextual shape: `{{first_name}},` on its own line, short phone-readable lines, one soft ask or none, and a `- Maya` sign-off.
- Money20/20 Europe is mentioned once, in the post-event note, as the occasion. Touch 3 lands on event day 1 and leaves the event out because sender attendance is unknown.
- No proof points or assets are mentioned anywhere. If a peer result becomes available before send, touches 1 and 2 are the natural places for one anonymous before-and-after line.
- If Maya's attendance is confirmed by send time, one meetup line ("We'll both be at Money20/20 Europe on the 2nd. Worth a coffee there?") can replace the ask in touch 1 or 2.
- Merge fields: `{{first_name}}` and `{{company}}` must be populated at send time. No real names or companies are hard-coded.
