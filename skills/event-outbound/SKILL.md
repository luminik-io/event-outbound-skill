---
name: event-outbound
description: Create validated, buyer-first email and LinkedIn outreach sequences for B2B conferences and trade shows, from pre-event through post-event. Use when asked to build attendee outreach, cold emails, LinkedIn cadences, side-event or dinner invitations, booth follow-up, or an event-plus-ICP campaign meant to earn replies and meetings.
---

# Event Outbound Skill

Turn an event plus a target persona into a validated multi-channel outreach sequence that reads like a note from a helpful member of the reader's own team: earned, contextual, short, and never pushy. Use the active Claude or Codex model as the generator. No external model API key is required. Run the bundled local validator between drafts.

## The bar

Every touch is measured against this email. Match its shape, length and tone, in your own words.

```text
Subject: Changeovers @ Halden Foods

Rafael,

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan
```

Why it works:

- Line one is about them: what their team said, and what it costs (a weekend shift).
- The proof is a peer, described and never named, with a concrete before and after.
- The checklist is useful even if Rafael never replies.
- The ask is one short, soft line at the end, earned by everything above it. A touch with no ask at all is also fine.
- It is short, one thought per line, and easy to read on a phone. It signs off "- Megan".

For every command below, replace `<absolute-skill-directory>` with the resolved absolute directory containing this `SKILL.md`. Do not type the placeholder literally and do not rely on a new environment variable.

- Claude Code or Cowork: expand `${CLAUDE_PLUGIN_ROOT}/skills/event-outbound` to its absolute path.
- Codex: use the absolute path shown for `event-outbound` in the available-skills catalog.

Install the complete plugin. A copied `SKILL.md` does not include the canonical validator and data files.

## Scope

Use this skill when the user wants:

- A pre-event outreach cadence (4-week lead time by default, configurable 1-8 weeks).
- A post-event follow-up sequence keyed to a booth scan, session attendance, or speaker drop-by.
- Side-event invites (dinners, founder breakfasts, after-parties) at a major conference.
- Channel-aware copy: cold email, LinkedIn connection request, LinkedIn DM, day-of nudge, post-event email.

Do **not** use this skill for: lifecycle/nurture email, transactional email, content marketing, generic always-on outbound. The generator is tuned for event-shaped triggers and will produce weak copy when forced into general use.

## Non-Negotiable Quality Contract

Do **not** generate a sequence from thin inputs like event + persona + channel + sender name. That produces plausible vendor copy, not buyer-first cold outbound.

Before drafting, build a short **Outbound Research Brief**. If the user gives a company website or event URL, fetch it. If the user only gives a company name, use web search to find the official site before asking. If web tools are unavailable, say that and ask for the missing facts.

### Validation gate

The local validator is mandatory, not advisory. If shell/node tools are unavailable, if the user asks to disable tools, or if `node "<absolute-skill-directory>/scripts/run.mjs" validate-touch --stdin` cannot run after substituting the resolved path, do **not** draft copy. Return a blocked status with the missing capability and the next input needed. Do not include sample subject lines, sample bodies, or rejected phrase examples in that blocked response.

The no-garbage rules apply to every skill-authored surface: outreach copy, research brief, blocked responses, notes, summaries, QA reports, and final JSON metadata. Do not use em dashes anywhere. Blocked responses must be ASCII-only JSON or plain text. Do not say the work is ready to send, cleared for deployment, or approved for outreach. The approved status phrase is "ready for human review."

Before the first draft, do this preflight:

- Confirm each touch uses a canonical `touch_type`: `cold_email_first_touch`, `cold_email_followup_2`, `cold_email_followup_3plus`, `linkedin_connection_request`, `linkedin_dm_post_connect`, `linkedin_day_of_nudge`, or `post_event_followup`. Documented aliases from timeline labels are okay, but improvised labels are not.
- Email subjects are short (1-6 words, at most 48 characters), lowercase-ish, and specific to their event or situation, such as `changeovers @ {{company}}`. No clickbait (questions, exclamation marks, urgency, numbers used as bait) and never a fake `Re:` or `Fwd:`. A plain number is fine. The only merge fields allowed in a subject are `{{company}}` and `{{event_name}}`.
- LinkedIn touches have no subject at all. Use `""` or omit the field in prose, never `n/a`.
- Emails open with `{{first_name}},` on its own line. LinkedIn notes may keep it inline (`{{first_name}}, saw ...`). Never `Hi`, `Hey`, `Hello` or `Dear`.
- Emails end with `- ` and the sender's first name on the last line (`- Megan`, `- José`, `- O'Neil`, or `- {{sender_first_name}}`). No `Best regards`, `Thanks,`, `Cheers,`, title block or company line. LinkedIn notes may end the same way or with no sign-off.
- The ask is optional. If there is one, it is a single soft question that ends the last line before the sign-off (`Worth a look?`, `Worth a coffee there?`, `Open to connecting?`). Nothing follows the question on that line. No meeting grabs, time slots, calls, calendar links or stacked questions.
- Short lines: one thought per line, a blank line between lines, at most 32 words per line and 30 words per sentence.
- Quoting something the buyer or their team said or did (a webinar remark, a post, an open role or job listing) is allowed only when an `observedSignals` entry supports it: the same kind of source and the same specifics. An unrelated signal does not count. Asset language needs `availableAssets`. Peer results need `proofPoints`, and the peer is always described, never named.
- A meetup or presence line (`We'll both be at ...`, `I'm at the expo all week`, coffee, a hello, booth, side event) is allowed only when the sender confirmed attendance (`senderAttending: true`).
- No pain angle repeats across the sequence, including across email and LinkedIn.

If any preflight item is missing, ask targeted questions or continue in strict no-invention mode only when the user explicitly says to proceed. Even in strict no-invention mode, the validator gate remains mandatory.

The brief must contain:

1. **Buyer job**, the progress this persona is trying to make.
2. **Current workaround**, how they probably handle the job today.
3. **Hidden risk / cost of doing nothing**, the expensive, awkward, or audit-facing thing they may not be seeing.
4. **Customer-language pain**, concrete words from case studies, customer quotes, docs, or the user's notes. Avoid marketing nouns.
5. **Trigger**, either a real observed signal (list it under `observedSignals`: a webinar remark, a post, a job listing) or a truthful situation trigger. Never fake a post, session, hire, or customer.
6. **Proof points**, peer results the sender can stand behind, written so they can be described without naming the customer ("a snack maker in Ohio", "a fintech team at Money20/20 last year"), or a clear statement that no proof was supplied.
7. **Available lead magnets / useful assets**, actual links/files/attachments the sender can truthfully include: tools, calculators, benchmark reports, checklists, field guides, audit worksheets, teardown templates, relevant blog posts, or event-specific prep notes. If none are supplied, do not promise a matrix, brief, worksheet, one-pager, report, recap, audit, or doc.
8. **Sender attendance**, whether the sender is attending, sponsoring, hosting, has a booth/table, or has coffee availability. Record it as `senderAttending: true` only when confirmed. If unknown, do not use meetup or coffee lines.
9. **Likely objection/anxiety**, the thing the buyer would silently think before replying.
10. **Cadence feasibility**, event start date, event end date if known, today's date, requested touch count, minimum gap, and whether any requested touch would fall in the past.
11. **Pain-angle ledger**, one distinct angle per planned touch. Each angle needs a 2-5 word label, source pain, mechanism, and cost of inaction. Do not reuse an angle across email and LinkedIn.

If any of buyer job, current workaround, hidden risk, proof points, or available assets are unknown, ask targeted follow-up questions before drafting. If the user explicitly says to proceed without proof or assets, write in **strict no-invention mode** and say the sequence will avoid asset promises and customer proof.

## Inputs

The user (or upstream agent) provides three things:

1. **Event context**, name, `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD` if multi-day), location, optionally agenda titles, speakers, exhibitors, venue. Either inline or as a JSON file. If the user provides an event URL only, fetch it first; if you can't fetch it, ask the user for the basics.
2. **Company ICP + personas**, for each target persona, supply: `role`, `seniority`, `buyerJob`, `currentWorkaround`, `priorities` (3-5 outcomes the persona owns this quarter), `painPoints` (3-5 specific operational scars in their own language), `hiddenRisk`, `objections`, `proofPoints`, `availableAssets`, and any `observedSignals`. Sample fixtures live at `examples/*/company-icp.json`.
3. **Sequence parameters**, `leadTimeWeeks` (1-8, default 4), `channels` (`email`, `linkedin`, or both), optional `touchCount`, optional `minGapDays` (default 4), optional `preEventOnly`, `senderAttending`, and `sendingIdentity` (sender name, title, company).

If any of these are missing or vague, ask the user for them before generating. Vague inputs produce vague output, and strict validation must reject the touches rather than letting the model invent substance.

### Minimum follow-up questions

Use these when the user gives a thin request:

1. What is the sender company website, and what does it sell in plain English?
2. Who buys it, and what job are they trying to get done this quarter?
3. What are they using today or manually stitching together?
4. What goes wrong if they do nothing for 30-90 days?
5. What peer results can we truthfully use (described, not named), public data, or before/after numbers?
6. Has the buyer or their team said or done something public we can point to, such as a webinar remark, a post, or a job listing?
7. What lead magnets, tools, reports, checklists, calculators, templates, useful posts, or event-specific prep materials can we truthfully attach or link?
8. Will the sender attend, sponsor, host, have a booth/table, or have real coffee availability at the event? If yes, what exact logistics can we use?
9. What is the event URL or agenda page, and which track/session makes this outreach timely?
10. How many steps do you want? If unsure, say "default" and use the cadence planner.

For event-led outbound, it is acceptable to ask for the sender's website first and research the ICP yourself. Prefer researching before asking the user to explain basics that the website can answer.

## Execute the workflow

For each persona, build one outreach sequence with a user-configurable number of touches distributed across the lead-time window. The standard gap is **at least 4 days between adjacent steps**. Determine today's date yourself by omitting `today` from the planner input unless the user gives an explicit date. Determine event dates from the user, the fetched event page, JSON-LD, or the visible event date text. A 4-week email-only sequence defaults to 6 touches, but if today is already inside the lead window, the first touch starts no earlier than today. If the user explicitly asks for pre-event only, omit day-of/post-event touches and keep the pre-event touches. Each touch is a separate generation step.

Before drafting, run the deterministic cadence planner:

```bash
node "<absolute-skill-directory>/scripts/run.mjs" plan-timeline
```

Pass JSON on stdin:

```json
{
  "leadTimeWeeks": 4,
  "channels": ["email"],
  "touchCount": 6,
  "minGapDays": 4,
  "eventDates": "June 2-4, 2026"
}
```

The planner uses the runtime's local date when `today` is omitted. Prefer passing `eventStartDate` when available; otherwise pass the human-readable `eventDates` string and let the planner infer the start date. When the planner returns `send_date`, copy that exact date into the final files. Do not calculate calendar dates in your head. If the planner returns `"isValid": false`, do not draft. Explain the feasibility issue and ask whether to reduce touch count, adjust channels, change `minGapDays`, switch to pre/post-event mix, or accept fewer steps. Preserve the 4-day gap as the recommended default unless the user explicitly overrides it.

Use this validator path. Do not assume the current working directory is the plugin root:

```bash
node "<absolute-skill-directory>/scripts/run.mjs" validate-touch --stdin
```

1. **Pick the channel, offset, and send date** from the planner output. Do not invent dates by hand.
2. **Assign a fresh pain angle** from the ledger. The touch must use that angle and no previous angle. Across the whole sequence, including mixed email + LinkedIn runs, no pain angle may repeat. If you do not have enough angles, split the buyer problem into different dimensions (current workaround, ownership, timing, audit evidence, stakeholder conflict, cost of inaction, objection) or ask the user for more customer-language pains.
3. **Choose the ask**. Decide whether this touch asks anything. Pure-value touches (a heads-up, a peer result, a checklist) with `cta_type: "none"` are often the strongest, especially for follow-ups. If the sender confirmed attendance, use at most one meetup line in the sequence, shaped like the gold example: `"We'll both be at {{event_name}} on the 12th. Worth a coffee there?"`. If relevant assets exist, attach or link the best one in the best-fit touch. If no assets exist, do not mention assets.
4. **Draft the touch** in the shape of the gold example, within the channel length rule and the hard validator rules below.
5. **Validate** by running `node "<absolute-skill-directory>/scripts/run.mjs" validate-touch --stdin` with the resolved absolute path and the touch as input. Include `strictTruth: true`, `observedSignals`, `proofPoints`, `availableAssets`, `senderAttending`, `strictAngleDiversity: true`, the current `painAngle`, and all `usedPainAngles` from prior touches. Do not invent, summarize, or approximate validator results. A touch only "passes" when the actual CLI returns `"isValid": true`. If it returns errors, **read the errors, revise the draft, and re-validate**. Up to 3 attempts. If still failing on attempt 3, stop the sequence, report the failed rule names, and ask for the missing input or manual review. Do not include the failed copy in the final answer or final files.
6. **Score and band** the touch: 5/5 top-tier, 4/5 ship, 3/5 review, 1.5/5 rewrite (keyed to validator pass + specificity).
7. **Append** to the sequence; move to the next touch.

After all touches generate, run the sequence-level validator:

```bash
node "<absolute-skill-directory>/scripts/run.mjs" validate-sequence
```

Pass the full `sequencer-output.json` on stdin or with `--sequence`. This catches pain-angle recycling across all channels. The sequence is not validator-clean unless both every touch validator and the sequence validator return `"isValid": true`.

If the user supplied confirmed sender attendance, booth, table, side-event, or coffee availability, set `senderAttending: true` and `eventSpecificAskRequired: true` on the top-level `sequencer-output.json` (or under `brief`) before running `validate-sequence.mjs`. The validator will then require at least one natural event-specific ask. If sender event presence is unknown, leave both false and include a note: no meetup line because event logistics were not supplied. Put `observedSignals`, `proofPoints` and `availableAssets` under `brief` too, so the artifact validator can check every claim against its source.

After all touch and sequence validators pass, write the final output as `final_sequence.md` (human-readable) and `sequencer-output.json` (machine-readable). Include a sequence summary header: total touches, requested touch count, min gap days, average quality, score-band counts, CTA mix (including how many touches have no ask), distinct pain-angle coverage, touch validator status, and sequence validator status from the actual CLI output.

The final JSON must include top-level `summary`, `event.startDate`, `event.endDate`, and `sequencesByPersona`. Every touch must include `touch_slot`, `offset_days`, `send_date`, `channel`, `touch_type`, `subject`, `body`, `cta_type`, snake_case `pain_angle`, `quality_band`, `validation_errors`, and the actual `checks` object from `validate-touch.mjs`. Do not use camelCase `painAngle` in the final file. `validation_errors` must be an empty array on successful final touches.

Then run the final artifact validator:

```bash
node "<absolute-skill-directory>/scripts/run.mjs" validate-artifact --sequence sequencer-output.json --final final_sequence.md
```

The sequence is not finished unless this returns `"isValid": true`. If any validator cannot run or any touch still fails after retries, do not write final sequence files. Write a QA report with failed rule names instead. Never call the sequence "ready to send" or "cleared for deployment"; use "ready for human review."

Treat [the cold-outbound craft canon](../../data/cold-outbound-craft.md) as the canonical playbook. Re-read it any time you are unsure how to handle an edge case such as multilingual events, dinner-invite touches, or very short lead times.

Before the sequence, include the Outbound Research Brief in the response so the user can see the buyer job, hidden risk, proof, assets, and assumptions. The brief is part of quality control, not extra decoration.

## Voice (read this before drafting anything)

The bar is **a helpful member of their own team**: someone who knows what they are dealing with, hands them something useful, and asks for very little. Authentic, honest, specific. Not slang, not coolness-signalling, not corporate sales-speak.

Concrete rules that follow from that:

- **Write about them.** Their situation, what their team said, what it costs them (a hire, a shift, a delay, a budget line). Never lead with a product feature or the sender.
- **Don't fabricate a personalization signal.** If you did not actually see the prospect's webinar, post, hire, or session, do not write "Ines said", "saw your X" or "noticed you're Y". Real signals go in `observedSignals`. With no signal, use a plain **situation trigger** sized to the role ("changeovers on a mixed-SKU line eat the shift", "the Q4 chargeback target is about to land in the CFO review").
- **Give something useful that stands on its own.** An anonymous peer result, a short list, a heads-up about a session, or a real attached asset. The reader should get value even if they never reply.
- **Peer proof is described, never named.** "A snack maker in Ohio", "a fintech team at Money20/20 last year". Never name a customer, and never present an invented number, peer, or asset as a fact. Use only what is in `proofPoints`. If there is no proof, leave the peer line out.
- **The ask is optional and soft.** One question at most, on the last line before the sign-off: "Worth a look?", "Worth a coffee there?", "Worth a look before you fill the roles?". No ask at all is a strong close. Never a meeting grab, a time slot, "15 minutes", a call, a calendar link, or stacked questions. No forced provocative question.
- **Short lines for a phone.** One thought per line with a blank line between. Plain sentences of under 30 words. No walls of text.
- **Sign off "- Name".** Sender first name only. No "Best regards", title, or company.
- **Empathy over swagger.** Name the hard tradeoff honestly. "Most VPs walk in already knowing the pitch" is performative; leave it out.
- **No slang and no faux-casual swagger.** Banned tells: `caught my eye`, `caught my attention`, `wall-to-wall`, `no worries`, `no biggie`, `hot mess`, `needle in a haystack`, `fire drill`, `all hands on deck`. The validator catches these.
- **Bodies use proper grammar.** Capitalize the first letter of every sentence and line (a lowercase word right after an inline `{{first_name}},` is fine). Full punctuation. Only subjects stay lowercase-ish.
- **Protect the first 18 words.** The inbox preview decides whether the reader keeps going. Keep it buyer-first: no `I/we/us/our` in the first 18 words, and no event-first opener like `"Black Hat is coming up..."`.
- **Don't force the event into the copy.** The event is the occasion, not the buyer's reason to care. Mention it when it makes a line natural (a session worth catching, a meetup the sender confirmed). Forcing "before RSA" or "for Amsterdam prep" into every line reads like a template.
- **Do not ask permission to send the useful thing.** Attach or link it. Banned: `"should I send"`, `"can I send"`, `"want me to send"`, `"want the one-pager"`, `"happy to send"`. If the asset does not exist, do not mention it.
- **Reread aloud.** If you'd be slightly embarrassed sending this to a peer, rewrite it.

## Channel-specific length rules (hard)

These are enforced by [scripts/validate-touch.mjs](../../scripts/validate-touch.mjs). Read [data/cold-outbound-rules.json](../../data/cold-outbound-rules.json) for the canonical numbers.

Word counts exclude the `{{first_name}},` opener and the `- Name` sign-off.

| touch_type | words | max sentences | other |
|---|---|---|---|
| `cold_email_first_touch` | 30-110 | 7 | |
| `cold_email_followup_2` | 20-90 | 6 | |
| `cold_email_followup_3plus` | 15-70 | 5 | a no-ask note often works best |
| `linkedin_connection_request` | 8-40 | 3 | max 200 chars, no subject |
| `linkedin_dm_post_connect` | 20-90 | 6 | no subject |
| `linkedin_day_of_nudge` | 12-60 | 4 | no subject |
| `post_event_followup` | 20-90 | 6 | |

Every touch: at most 32 words and 2 sentences per line, at most 30 words per sentence, and at least 3 lines once the content passes 45 words.

Subject lines: 1-6 words, at most 48 characters, lowercase-ish (at most one Title Case word after the first, acronyms and event names are fine), specific to their event or situation, no clickbait, no fake `Re:`/`Fwd:`, no banned buzzwords (`AI`, `platform`, `leverage`, `transform`, `unlock`, ...). `@` reads hand-typed: `changeovers @ {{company}}`.

## Timeline (default 4-week lead time, both channels)

### Both-channel default

| offset | channel | touch type |
|---|---|---|
| T-28d | linkedin | `linkedin_connection_request` |
| T-21d | email | `cold_email_first_touch` |
| T-14d | linkedin | `linkedin_dm_post_connect` |
| T-7d | linkedin | `linkedin_day_of_nudge` (pre-event nudge) |
| T0 | linkedin | `linkedin_day_of_nudge` |
| T+2d | email | `post_event_followup` |
| T+7d | linkedin | `linkedin_day_of_nudge` (post follow-up) |
| T+14d | email | `cold_email_followup_2` (final) |

### Email-only default

| offset | channel | touch type |
|---|---|---|
| T-28d | email | `cold_email_first_touch` |
| T-21d | email | `cold_email_followup_2` |
| T-14d | email | `cold_email_followup_3plus` |
| T-7d | email | `cold_email_followup_3plus` |
| T0 | email | `cold_email_followup_3plus` |
| T+4d | email | `post_event_followup` |

If the user says "pre-event only", use T-28, T-21, T-14, and T-7 only. Otherwise event-led outreach includes day-of and post-event touches by default.

For other lead times, touch counts, dates, or single-channel cadences, use `scripts/plan-timeline.mjs`; do not adjust proportionally in your head.

## Hard validator rules (auto-rejected)

Every touch is run through [scripts/validate-touch.mjs](../../scripts/validate-touch.mjs). On failure, the script returns JSON with each failed rule. **Read the errors, fix the draft, re-validate.**

- Subject: 1-6 words, at most 48 characters, lowercase-ish, specific, no clickbait, no fake `Re:`/`Fwd:`, no banned buzzwords. Rule names: `subjectWordCount`, `subjectCharCount`, `subjectTitleCase`, `subjectClickbait`, `subjectFakeReply`, `subjectGeneric`, `subjectBuzzwords`.
- Unknown or improvised `touch_type` values are rejected. Use only the canonical keys in the channel table or the documented timeline aliases.
- LinkedIn touches must not include a subject. Empty or omitted is correct; `"n/a"`, event names, and label-style subjects are rejected.
- Body within the channel length rule (above).
- Email opener is `{{first_name}},` on its own line (`openerFormat`, `openerOwnLine`). No `Hi`/`Hey`/`Hello`/`Dear` (`templateGreeting`).
- Email sign-off is `- Name` on the last line (`missingSignoff`). No closing formulas or title blocks (`bannedClosing`).
- At most one question, and it must end the last line before the sign-off (`tooManyQuestions`, `askNotLast`, `askTooLong`). No ask at all is valid. `cta_type` is `make_offer`, `ask_for_interest`, or `none` (`ctaType`, `ctaMismatch`).
- No meeting grabs: time slots, "15 minutes", calls, calendar links, "are you free" (`meetingGrab`).
- Short lines for a phone (`wallOfText`, `longSentence`, `tooFewLines`).
- No named customers in peer proof (`namedCustomerProof`), including a single name followed by a result. Describe the peer instead.
- No comma-spliced asset CTAs like `"I attached the review, worth looking into?"`. Use a clean CTA sentence when sentence count allows it, or rewrite the final question around the buyer's decision.
- No awkward comma-plus-gerund clauses such as a sentence that tacks on `, and talking...` or `, and comparing...`. Rewrite the idea as a direct sentence.
- Cold first touches + post-connect DMs must keep the first 18 words buyer-first: no seller pronouns (`I/me/my/we/us/our`) and no event-first opener.
- No leading questions: `if I could…`, `would you be interested`, `wouldn't you agree`, `don't you think`.
- No em-dashes. Use commas, periods, colons, parens.
- No exclamation marks. No emoji.
- "we/our" must not outnumber "you/your" in the body.
- No banned phrases, see `additional_banned_phrases` in `data/cold-outbound-rules.json`. Includes `happy to send`, `should I send`, `can I send`, `want me to send`, `want the one-pager`, `quick call`, `calendar link`, `book a call`, `schedule a meeting`, `cutting-edge`, `industry-leading`, `world-class`, etc.
- No forced event phrasing: `"keeps coming up before RSA"`, `"week of Money20/20"`, `"today at RSA"`, `"into m2020"`, a question that bolts `"before [event]"` onto the end, or a CTA that makes the location do the buyer-priority work (`"worth pressure-testing before Amsterdam"`, `"useful for Amsterdam prep"`). Use buyer responsibility as the reason to write and the event as the route to a clear ask.
- No generic post-event pleasantries: `"hope the event went well"`, `"hope the event was productive"`, `"hope the week in [city] went well"`. Start from the buyer's returned-to-desk work instead.
- No invented sender logistics: do not say `"I'm around"`, `"We'll both be at"`, `"I'll be at booth X"`, or name a session/track unless the user supplied that fact. Meetup lines need `senderAttending: true` (`unsourcedEventPresence`). If attendance is unknown, use a soft ask about their work, or no ask.
- No pain-angle recycling. Every touch needs `painAngle` metadata and must use a different buyer problem, consequence, or useful thing than all previous touches. This applies across email and LinkedIn in the same sequence. Rewording the same pain or repeating a concrete pain-anchor phrase from an earlier touch is still a failure.
- No sequence-mechanics openers. Do not write `"separate thread"`, `"sent a note"`, `"earlier note"`, `"previous note"`, or `"following up on my..."`. Follow-up steps should stand alone with a fresh buyer-relevant angle, not announce how the sequence is organized.
- No vague calendar-trigger openers. Do not write `"this is usually the week..."`, `"new rails get attention"`, or any filler that explains the send date instead of the buyer's job. Name the buyer-side consequence directly.
- No invented event logistics. Do not invent hosted roundtables, coffee times, speaker-lounge locations, Business Hall locations, or prior conversations. Only use those when the user supplied them.
- No invented buyer state. Do not write as if the buyer's auditor flagged something, the buyer is carrying a named gap, or the buyer discussed something with the sender unless that fact was supplied.
- In strict mode, every claim needs a source. Attached or linked assets need `availableAssets` (`unsourcedAssetPromise`). Peer results and before/after numbers need `proofPoints` (`unsourcedProofClaim`). Quoting what the buyer or their team said or did, including hiring and job-listing claims, needs an `observedSignals` entry of the same kind that shares its specifics (`unsourcedTriggerClaim`; unsupported sentences are listed in `checks.ungroundedSignalClaims`). A conditional situation trigger ("If you're hiring operators to cover changeovers, ...") is not a claim and needs no signal. A peer's hiring ("A snack maker in Ohio is hiring operators") is proof and needs `proofPoints`. Meetup and presence lines need `senderAttending: true` (`unsourcedEventPresence`).
- No LLM-cliché phrases, 200+ phrases across 10 categories. See `llm_cliche_blocklist` in the same file. Categories: `performative_empathy`, `generic_compliments`, `sales_speak_openers`, `manufactured_intimacy`, `marketing_buzzwords`, `cold_email_overused`, `lazy_generalization_openers`, `llm_transition_tics`, `gpt_vocabulary`. (`hedge_softener_warnings` is soft, does not fail.)
- No anti-flex selling tics: `"no deck"`, `"no demo"`, `"no calendar invite"`, `"no follow-up deck"`, `"reply yes and i'll send"`. These read as soulless-selling-with-extra-steps. If you'd write one, just don't include the assurance, write copy that doesn't need it.
- No floor/booth-shopping framing in cold copy. Don't talk about "47 fraud-platform vendors", "five vendors with real numbers", "which booths can answer X". The recipient cares about the risk they manage, not your vendor census.
- One problem per email. Don't mash multiple value props.
- Address the recipient with `{{first_name}}` and reference their company as `{{company}}` at least once, in the subject or the body. Never hard-code real names or companies in the output, those are merge-field substitutions that happen at send time.
- Never say the sequence is ready to send, cleared for deployment, or approved for outreach. This skill produces drafts for human review.

## Validating a touch from inside this skill

```bash
node "<absolute-skill-directory>/scripts/run.mjs" validate-touch --touch <(cat <<'JSON'
{
  "subject": "chargeback reviews @ {{company}}",
  "body": "{{first_name}},\n\nYour fraud team posted two analyst roles last month, both for manual chargeback review.\n\nA fintech team at Money20/20 last year was hiring for the same work. They moved low-value disputes to auto-accept rules, and the review queue dropped by half without new hires.\n\nThe rule set they started with is linked below.\n\nWorth a look before you fill the roles?\n\n- Maya",
  "channel": "email",
  "touch_type": "cold_email_first_touch",
  "cta_type": "ask_for_interest",
  "eventName": "Money20/20 Europe 2026",
  "personaPriorities": ["chargeback review capacity"],
  "personaPainPoints": ["manual chargeback review queue"],
  "strictTruth": true,
  "observedSignals": ["fraud team posted two analyst roles last month for manual chargeback review"],
  "proofPoints": ["A fintech team at Money20/20 last year moved low-value disputes to auto-accept rules and the review queue dropped by half without new hires"],
  "availableAssets": ["starter auto-accept rule set"],
  "senderAttending": false,
  "strictAngleDiversity": true,
  "painAngle": {
    "label": "manual review queue",
    "sourcePain": "manual chargeback review queue",
    "mechanism": "every dispute is reviewed by hand",
    "costOfInaction": "two more analyst hires"
  },
  "usedPainAngles": []
}
JSON
)
```

Returns `{ "isValid": true | false, "errors": [...], "checks": {...} }` on stdout. Exit code is 0 either way (errors are part of the contract, not a process failure).

## Output structure

Write two files per run, in a directory named for the event:

- `final_sequence.md`, human-readable. One section per persona; one subsection per touch with channel, offset, type, body, and quality band. Sequence summary at top.
- `sequencer-output.json`, machine-readable. Top-level shape: `{ "summary": {...}, "event": { "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD" }, "sequencesByPersona": { [personaId]: { personaId, leadTimeWeeks, channels, touches: [...] } } }`. See `src/types/index.ts` for the full type. Every touch carries `send_date`, `offset_days`, snake_case `pain_angle`, its `checks` object, and `validation_errors: []`.

Working examples that exercise the full contract:

- `examples/black-hat-usa-2026/`, cybersecurity, Black Hat USA 2026, Director of Security Engineering + VP Security personas, sender not attending.
- `examples/money2020-europe-2026/`, fintech, Money20/20 Europe 2026, VP Risk and Fraud + Head of Compliance personas, sender attending.
- `examples/singapore-fintech-festival-2026/`, fintech APAC, fixture inputs only (regen target).

## Voice, the bar

Every touch must read like a note from a helpful member of the reader's own team: someone who noticed something specific, passes on something useful, and asks for little or nothing. Compare every draft with the gold example at the top of this file.

Concrete tells of getting it wrong:

- Polished/symmetrical sentences. Real human copy is asymmetric and a little terse.
- Hedge stacks: "Just wanted to see if you might possibly have a moment to perhaps connect." Cut all of them.
- Abstract pain ("attribution challenges", "scaling outbound") instead of specific scars ("the $250K RSA budget line reads as sourcing $0 because of the 90-day last-touch window").
- Ending with a sales-coded reassurance ("no deck, no demo, no follow-up"). If you wouldn't say it on a coffee invite, don't write it.

When you're unsure if a draft is good, read it aloud. If you'd be embarrassed sending it to a peer, rewrite it.

## Source files

- [data/cold-outbound-rules.json](../../data/cold-outbound-rules.json), channel rules, banned phrases, cliché blocklist.
- [data/cold-email-benchmarks.json](../../data/cold-email-benchmarks.json), subject + body benchmarks.
- [data/cold-outbound-craft.md](../../data/cold-outbound-craft.md), full canon, the playbook this skill encodes.
- [data/cold-outbound-frameworks.md](../../data/cold-outbound-frameworks.md), the gold example shape, worked examples and voice anti-patterns.
- [data/cold-outbound-canonical-examples.json](../../data/cold-outbound-canonical-examples.json), pass + fail reference touches.
- [src/types/index.ts](../../src/types/index.ts), full TypeScript types for `EventContext`, `CompanyICP`, `OutreachTouch`, `OutreachSequence`, `SequencerOutput`.
- [scripts/validate-touch.mjs](../../scripts/validate-touch.mjs), the validator CLI.
- [scripts/validate-sequence.mjs](../../scripts/validate-sequence.mjs), sequence-level pain-angle and cadence validator.
- [scripts/validate-artifact.mjs](../../scripts/validate-artifact.mjs), final JSON + markdown artifact validator.

## Optional: headless runs

Interactive use in Claude or Codex uses the active session and needs no separate model API key. For CI, batch generation, or scheduled runs outside an installed plugin session, use `generateSequence()` from `src/agents/sequencer.ts` with a `TouchGenerator`. Build one with `createTouchGenerator()` from `src/llm` (Claude or OpenAI), or inject your own. `createTouchJudge()` adds an optional small-model tone review after the deterministic validator passes.

Models come from `config/models.json` and can be overridden with env:

| env | default |
|---|---|
| `EVENT_OUTBOUND_PROVIDER` | `anthropic` (or `openai`) |
| `EVENT_OUTBOUND_DRAFT_MODEL` | `claude-sonnet-5-5` / `gpt-6.2-sol` |
| `EVENT_OUTBOUND_JUDGE_MODEL` | `claude-haiku-5-5` / `gpt-6-luna` |
| `EVENT_OUTBOUND_DRAFT_EFFORT`, `EVENT_OUTBOUND_JUDGE_EFFORT` | `medium`, `low` |
| `EVENT_OUTBOUND_MODELS_CONFIG` | path to a replacement models file |
| `EVENT_OUTBOUND_SERVER_SIDE_FALLBACK` | on for Sonnet and Opus; `0` turns it off |

A model value may also be a tier name (`quality`, `draft`, `judge`); `quality` is `claude-opus-5-5` or `gpt-6.3-astra`. Each provider's key is read from the variable its `apiKeyEnv` names in `config/models.json` (`ANTHROPIC_API_KEY` or `OPENAI_API_KEY` by default) and passed to that SDK client; never put keys in files. A touch that still fails after all attempts, including a failed draft kept when later attempts error, carries `quality_flag: "rules_violated"`.
