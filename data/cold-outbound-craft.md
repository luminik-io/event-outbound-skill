# the cold-outbound canon frameworks (canonical reference)

> Source: publicly-taught material from the cold-outbound community (course transcripts, podcast episodes, public LinkedIn posts, the Lavender Live transcript, the Gong / 30MPC / Outbound Squad 85M-email "Ultimate Cold Email Data Report"). This document is the structured encoding of those frameworks for use by the event-outbound skill prompt + validators + evals.
>
> Inline citations use the format `(source: <transcript-or-doc>:<line-range>)` and `(source: 85M-email-report:<section>)` where useful. No proprietary or paywalled material is redistributed.

---

## TL;DR

The target style is **earned, contextual and non-pushy**: a short note that reads like it came from a helpful member of the reader's own team. Prospects are biased against salespeople (they have "commission breath"), so persuasion ("we're the best", "10x your revenue") triggers what the canon calls the **zone of resistance**. The way out is to write about *them*: their situation and what it costs them, then something useful that stands on its own (an anonymous peer result, a short list, a heads-up, or a real asset). The ask is optional. If there is one, it is a single soft question on the last line, and the note is signed "- Name".

The gold example below is THE reference. The canon's older 4T structure (a required "how are you..." question plus a required interest CTA) is kept only as a historical note further down; it is no longer the required shape.

---

## The gold example (the bar)

```
Subject: Changeovers @ Halden Foods

Rafael,

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan
```

What makes it the bar:

1. **Subject**: short, specific to their situation, `topic @ company`. No question mark, no bait.
2. **Opener**: the first name and a comma, on its own line. No Hi, Hey, Hello or Dear.
3. **Their situation and its cost**: something their own team said in public, plus what it costs (a weekend shift). In strict mode this needs a supplied `observedSignals` entry.
4. **Anonymous peer result**: "a snack maker in Ohio", never a customer name. The result has a contrast (90 to 35 minutes) and answers the likely objection inline ("without the extra shift"). In strict mode this needs a supplied `proofPoints` entry.
5. **Something useful that stands on its own**: the checklist is attached. Never "should I send it?" In strict mode this needs a supplied `availableAssets` entry.
6. **One earned, soft ask, or none**: "Worth a coffee there?" on the last line before the sign-off. The meetup line needs `senderAttending: true`.
7. **Sign-off**: "- Megan" on the last line. No "Best regards", title block or company line.
8. **Phone-readable**: one thought per line, a blank line between lines, every line under ~32 words and every sentence under ~30 words.

---

## Hard rules (validator-enforceable)

Every rule below is mechanically testable. Each one is tagged with where it came from and where it lives now: `cold-email-benchmarks.json` (CEB), `cold-outbound-rules.json` (rules), and the validator rule name in `scripts/validate-touch.mjs`.

| # | Rule | Assertion | Source | Status |
|---|---|---|---|---|
| H1 | Subject line length | 1-6 words, at most 48 characters | `How_to_write_subject_lines_cold-outbound-archive.txt:17-22`; gold example | In rules ✅ (`subjectWordCount`, `subjectCharCount`) |
| H2 | Subject line case | Lowercase-ish. First word, acronyms, event-name words and anything after "@" may be capitalized; no Title Case Every Word | Gold example; real sent mail | In rules ✅ (`subjectTitleCase`) |
| H3 | Subject line bait | No "?", no "!", no urgency phrases, no numbers-as-bait ("10x", "$", "%"), no fake "Re:"/"Fwd:". A plain number is fine | `subject_rules` | In rules ✅ (`subjectClickbait`, `subjectFakeReply`) |
| H4 | Subject line social proof | No "Used by Google" / brand-drop in subject | (CEB) | In CEB ✅ |
| H5 | Body length | Per touch type in `channel_length_rules` (cold first touch 30-110 words, at most 7 sentences) | `cold-email-archive.txt:561-563`; gold example (~80 words) | In rules ✅ (`bodyWordCount`, `bodySentenceCount`) |
| H6 | No moon-and-stars | Ban "if I could 10x your revenue", "if I told you something interesting", "would you be interested" lead-questions | `4t-framework-archive.txt:47-62` | In rules ✅ (`leadingQuestion`) |
| H7 | No biased self-claims | Ban "we're the best", "we're the only", "industry-leading", "award-winning" | `4t-framework-archive.txt:14-30`; `How_to_construct_an_effective_cold_email_cold-outbound-archive.txt:64-74` | In rules ✅ (`additional_banned_phrases`) |
| H8 | No leading questions | Ban "If I could…would you be interested?", "would you agree", "wouldn't you", "don't you think" | `4t-framework-archive.txt:55-62` | In rules ✅ (`leading_question_pattern`) |
| H9 | No meeting grabs, on any touch | No "15 minutes", "30 minutes", time slots ("does Tuesday at 2pm work"), "book a call", "schedule a meeting", "calendar link", "quick call" | `cold-email-archive.txt:608-625`; CTA-ranking data | In rules ✅ (`meetingGrab`) |
| H10 | No "happy to" sales cliché | "happy to send", "happy to share", "happy to chat" | (CEB inherited) | In CEB ⚠️, but note the canon's author uses bare "happy to" in CSV (3 hits). Keep banned for skill output only when followed by send/share/chat/connect. |
| H11 | No exclamation marks | Zero `!` in body or subject | (CEB) | In CEB ✅ (`exclamationMark`) |
| H12 | No emoji | Zero emoji | (CEB) | In CEB ✅ (`emoji`) |
| H13 | Pronoun ratio | "you/your" count ≥ "we/our/I/my" count in body | (CEB) | In CEB ✅ (`pronounRatio`) |
| H14 | LinkedIn connection request length | At most 200 chars (8-40 words). Premium can go to 300, but default to 200 for portability. | LinkedIn platform constraint; cross-checked against short-form posts (`LinkedIn-CSV` posts under 50 words) | In rules ✅ |
| H15 | LinkedIn DM (post-connect) length | 20-90 words, same shape as an email without the subject or sign-off requirement | LinkedIn 1300-char ceiling; gold example shape | In rules ✅ |
| H16 | LinkedIn day-of nudge | 12-60 words; a heads-up tied to a concrete session, time or place; at most one soft ask | Day-of notes are read on a phone between sessions | In rules ✅ |
| H17 | No gating language | Ban "want me to send", "yours to keep", "if it's of interest". Attach or link the asset | (CEB) | In CEB ✅ (`permissionToSendCta`) |
| H18 | No defensive throat-clearing | Ban "not a pitch", "no strings", "no pressure" | (CEB) | In CEB ⚠️. Note the canon DOES use "low-pressure" / "low pressure" (~7 hits). Distinguish: ban defensive *opener*, allow descriptive *adjective*. |
| H19 | One problem per email | Each email isolates ONE pain. Don't mash multiple value props in one touch | `cold-email-archive.txt:758-789` | Eval-graded (hard for a regex; LLM-judge) |
| H20 | One fresh pain angle per touch | A sequence cannot repeat the same buyer pain across email and LinkedIn; each touch needs a new angle, consequence, or useful thing | `quality-bar-refinements.md:114-129` | `validate-sequence.mjs` + `painAngleReused` |
| H21 | Em-dash policy (house style) | House style bans em dashes in output. The canon's author uses 382 of them in his LinkedIn corpus. **Resolution:** keep banned in skill output; convert any canon-quoted em dash to a comma or period when emitting. | House style; the corpus (382 em dashes) | In rules ✅ (`emDash`) |
| H22 | Opener | Email opens with "{{first_name}}," on its own line. No Hi, Hey, Hello, Dear, Greetings | Gold example; `greeting_rules` | In rules ✅ (`templateGreeting`, `openerFormat`, `openerOwnLine`) |
| H23 | Sign-off | Email ends with "- Name" on the last line (sender first name or {{sender_first_name}}). No "Best regards", "Thanks,", title block or company line | Gold example; `signoff_rules` | In rules ✅ (`missingSignoff`, `signoffFormat`, `bannedClosing`) |
| H24 | Ask | Optional. At most one question, on the last line before the sign-off. No stacked questions | Gold example; `ask_rules` | In rules ✅ (`tooManyQuestions`, `askNotLast`, `askTooLong`) |
| H25 | Phone readability | At most ~32 words and 2 sentences per line, at most ~30 words per sentence, at least 3 lines once a body passes 45 words | `readability_rules` | In rules ✅ (`wallOfText`, `longSentence`, `tooFewLines`) |
| H26 | Anonymous peer proof | Never name a customer ("Revolut and Monzo cut...", "teams like Acme"). Use "a fintech team at Money20/20 last year" | `peer_proof_rules` | In rules ✅ (`namedCustomerProof`) |
| H27 | No invented facts (strict mode) | Quoted triggers and hiring claims need a matching `observedSignals` entry (same kind of source, shared specifics); peer results need `proofPoints`; attached or linked assets need `availableAssets`; "we'll both be at X", "I'm at X all week" and coffee or hello asks need `senderAttending: true` | `strict_context_rules`, `observed_signal_regexes`, `event_presence_regex` | In rules ✅ (`unsourcedTriggerClaim`, `unsourcedProofClaim`, `unsourcedAssetPromise`, `unsourcedEventPresence`) |

---

## Soft principles (eval-graded, not validator)

These cannot be regex'd. They need an LLM judge against canonical examples.

| # | Principle | Rough heuristic | Source |
|---|---|---|---|
| S1 | Their situation relates to the useful thing | The situation line and the peer result or asset must tie together. bad example: "Hey Josh, noticed you went to Florida State University. how are you ensuring cold emails don't land in spam?" (`4t-framework-archive.txt:199-204`) | Source transcript (historical) |
| S2 | Any question is neutral and optional | A question, if present, must not betray the seller's preferred answer. Test: would the prospect feel "led" or "asked"? | `4t-framework-archive.txt:64-83`; `How_to_poke_the_bear_cold-outbound-archive.txt:40-50` |
| S3 | Peer result uses contrast | "90 minutes to 35 minutes" is sharper than "faster changeovers". Canon: "It's the contrast that sells." | `4t-framework-archive.txt:213-222` |
| S4 | Customer language, not marketing language | Pull "before/after" copy verbatim from case-study quotes and supplied proof points; avoid "award-winning"-style filler | `How_to_construct_an_effective_cold_email_cold-outbound-archive.txt:39-92` |
| S5 | Specific & crispy beats vague | "in 5 minutes instead of 5 hours" beats "60x faster"; "$23/month forgotten subscriptions" beats "save money" | `cold-email-archive.txt:561-583` |
| S6 | Earned, soft ask (or none) | The ask should feel uninterested in the deal and earned by what came before. "Worth a coffee there?" beats "Want to grab 15 min?". A note with no ask is often best. | `cold-email-archive.txt:614-672`; gold example |
| S7 | Address the primary objection inline | "without the extra shift", "even if you have an accountant": pre-empt the most likely "we already tried that" with a short clause | `cold-email-archive.txt:351-366` |
| S8 | Voice authenticity | Reads like a helpful teammate. Short lines, one thought each, readable on a phone. | `LinkedIn-CSV` corpus stats (below); gold example |
| S9 | Personal beats personalized when no signal | "End of the month and lots of commissions to pay" (situation-true, not profile-true) is acceptable when no LinkedIn hook exists. Never invent a signal to fill the gap. | `How_to_construct_an_effective_cold_email_cold-outbound-archive.txt:107-165` |

---

## The gold example shape (canonical email structure)

Every cold email follows the gold example: opener, their situation, something useful, an optional soft ask, sign-off.

### 1. Their situation: *why this person, why now?*
A specific observation about the prospect, plus what it costs them. The canon lists ~9 trigger types; the useful ones for event outreach are:

- **Their words**: "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes." (gold example)
- **Technology trigger**: "Looks like you're using Salesloft." (source: `4t-framework-archive.txt:147-156`)
- **Hiring trigger**: "Your fraud team posted two analyst roles last month, both for manual chargeback review." (source pattern: `4t-framework-archive.txt:163-178`)
- **Situation trigger** (when no profile signal): "End of the month and lots of commissions to pay." (source: `How_to_construct_an_effective_cold_email_cold-outbound-archive.txt:155-165`)

The deduction pattern **A → which suggests B** still works when B is their cost: "you're adding a weekend shift to keep up." The trigger A is observable; the cost B is the bridge to the useful thing. Canon: *"I'm taking that trigger event and I'm making a deduction. If A then B is probably true."* (source: `4t-framework-archive.txt:168-178`). Never present the deduction as a fact they told you.

### 2. Something useful that stands on its own
One of:

- **Anonymous peer result**: who (anonymous but specific), what they did, the contrast. "A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift." Canon: *"We cannot toot our own horns. What we can do is let other people toot them for us."* (source: `4t-framework-archive.txt:206-225`). The peer stays anonymous; the result comes from supplied `proofPoints`.
- **A short list**: two or three concrete items the reader can use today.
- **A heads-up**: a session, a deadline or a change that affects them.
- **A real asset**: "Their two-page changeover checklist is attached." Attach or link it. Never ask permission to send it.

### 3. Optional soft ask
Don't assume they want to talk. Often the best note has no ask at all. If there is one, it is a single soft question on the last line before the sign-off.

Soft asks:
- "Worth a coffee there?" (gold example; only when the sender is attending)
- "Worth a look?" / "Worth a read?" / "Worth a skim?"
- "Worth a look before you fill the roles?" (tied to their decision)
- "Open to connecting?" (LinkedIn connection request)

Banned closers:
- "Do you have 15 minutes?"
- "Would you be open to a 30-minute call?"
- "Can we book time on your calendar?"
- Any stack of two or more questions

### 4. Sign-off
"- Name" on the last line: the sender's first name or {{sender_first_name}}. Nothing after it.

### Historical note: the 4T framework (source material, not the target style)
The canon taught a four-part email: Trigger, Think (a required "illumination question" starting with how/what/why are you), Third-party validation (usually naming customers), and Talk (a required interest CTA). The skill no longer requires that structure. The trigger survives as "their situation" and third-party validation survives as an anonymous peer result. The required question, the required CTA and named customers are gone. The original worked examples (deliverability warm-up, commissions, SDR dialing, subscriptions) live in the source transcripts and are not reproduced here.

### Worked examples (rewritten in the current style)

**Example A: deliverability during an SDR ramp**
```
Subject: sdr ramp @ {{company}}

{{first_name}},

You're hiring six SDRs this quarter, and new sending domains usually land in spam for the first few weeks.

A sales team at an HR software company had the same ramp last year. They warmed new inboxes for three weeks before the first sequence, and inbox placement went from 12% to 94%.

Their warm-up schedule is linked below.

- {{sender_first_name}}
```

**Example B: month-end commissions**
```
Subject: month-end commissions

{{first_name}},

End of the month at {{company}}, and lots of commissions to pay.

A RevOps team at a 300-person SaaS company used to paste Excel tabs into Google Sheets to run them. They moved the plan into one shared model, and the monthly run went from five hours to five minutes.

Worth a look before this month's run?

- {{sender_first_name}}
```

Both need supplied context in strict mode: the hiring signal in `observedSignals`, the peer results in `proofPoints`, and the warm-up schedule in `availableAssets`.

---

## Subject line rules

Source: `How_to_write_subject_lines_cold-outbound-archive.txt:1-130`, `cold-email-archive.txt:155-204`, and `subject_rules` in `cold-outbound-rules.json`.

**Validator-friendly rules:**
- 1-6 words, at most 48 characters (`subjectWordCount`, `subjectCharCount`)
- Lowercase-ish, casual register. The first word, acronyms, event-name words and anything after "@" may be capitalized. Title Case Every Word reads like a newsletter (`subjectTitleCase`)
- Specific to their event or situation: "changeovers @ {{company}}", "fraud sign-off @ {{company}}"
- No clickbait: no "?", no "!", no urgency ("last chance", "don't miss"), no numbers-as-bait ("save 30%", "10x"). A plain number is fine (`subjectClickbait`)
- No fake "Re:" or "Fwd:" (`subjectFakeReply`)
- No social proof in the subject ("How Google uses us")

**Canonical patterns:**
1. **Topic @ company**: "changeovers @ {{company}}", "chargeback reviews @ {{company}}" (the default)
2. **Referral**: "via Amanda", "Bob sent me" (highest open rate, ~95%, but requires a real connection)
3. **Event-specific**: "SCA exceptions panel", "Northgate on the 12th"
4. **Problem name**: "month-end commissions", "sms resets" (if the problem itself is the hook; no question mark)
5. **Job-to-be-done at company**: "comp at Gong", "AE for Mark" (when the noun + name combo is specific to them)
6. **Hobby/affinity drop**: "pancakes", "wine connoisseur" (only if you can tie it back in the body)

**Banned in subject lines:**
- "Quick question" (in CEB banned list)
- "Following up", "Checking in", "Reminder", "Important"
- Question marks and open-loop bait ("open to this?", "seen this?", "the audacity of this email")
- Hype: "10x", "transform", "game-changer"

---

## Situation-line patterns

The line after the opener is the hardest part of the email. It names their situation and what it costs, as a plain statement. (This section replaces the old required question patterns.)

**Starter templates:**

1. **"[Person] said on [source] that [problem], and [cost]."**
   - "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up."

2. **"Your [team] posted [N] [role] roles last month, both for [manual work]."**
   - "Your fraud team posted two analyst roles last month, both for manual chargeback review."

3. **"You mentioned in your post that [problem] at {{company}}."**
   - "You mentioned in your post that SCA exceptions sit in three queues at {{company}}."

4. **"[Situation], and [hidden cost]."** (deduction, stated as their likely cost, not as a fact they told you)
   - "You're hiring six SDRs this quarter, and new sending domains usually land in spam for the first few weeks."

5. **"[Session] at [event] covers [their problem]."** (day-of heads-up)
   - "The SCA exceptions panel this afternoon covers the three-queue problem from your {{company}} post."

6. **"End of [period] and [recurring cost]."** (situation trigger when no profile signal exists)
   - "End of the month at {{company}}, and lots of commissions to pay."

**What makes a situation line fail:**
- It's generic: "Most teams struggle with event ROI." (also a banned generalization opener)
- It's leading: "Wouldn't you agree that…?" → resistance
- It's about the seller's value prop, not the prospect's reality: "Our AI makes outbound easier."
- It's a hypothetical: "If you could…" → moon and stars
- It invents the trigger: a quote, post or hire that was never supplied
- It stacks questions: "How are you handling X today? What would it mean to halve it?"

---

## "Poke the bear" technique

Source: `How_to_poke_the_bear_cold-outbound-archive.txt` (full transcript) + reinforcement in `4t-framework-archive.txt:62-95`.

**Definition.** A poke is a line that surfaces a cost the prospect hasn't fully counted. In the source it is a question that is *deliberately a little hard to answer*, meant to make them think "I'm not sure, what do you mean?" (source: `How_to_poke_the_bear_cold-outbound-archive.txt:9-13`). In the current style the poke is usually a plain statement of their situation and its cost, followed by something useful. A question is optional.

**Mechanics:**
1. Start with the **trigger context** (a presupposition the prospect will recognize as true).
2. Name the **cost** in their numbers: hours, hires, shifts, spend, a deadline.
3. Follow with **one useful thing** (anonymous peer result, short list, heads-up, asset) instead of a question.
4. If you do ask, ask one soft question on the last line. Multiple-choice questions ("A, B, or C?") belong on a live call, not in a cold note.

**Examples: good pokes**
- "Course creators tell us they lose 6-8% of monthly revenue to failed card payments." (statement form of `How_to_poke_the_bear_cold-outbound-archive.txt:23-37`)
- "When you wash your car with one bucket, grit settles at the bottom, gets trapped in your sponge, and scratches the paint." (source: LinkedIn-CSV, statement form)
- "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes." (gold example)

**Anti-pattern: bad pokes**
- ❌ "How are you handling outbound?" (too vague, no presupposition, no specific pain surfaced)
- ❌ "Are you happy with your current solution?" (yes/no leading)
- ❌ "Wouldn't it be great if…" (hypothetical / leading)
- ❌ "Have you considered AI?" (seller-centric, not problem-centric)

---

## Reply-getting techniques

Compiled from `Get_replies_for_cold_emails_cold-outbound-archive.txt`, `How_to_ask_question_to_get_replies_to_cold_emails_cold-outbound-archive.txt`, and the Lavender Live transcript.

### The three secret questions (Get_replies transcript:6-58)
Every prospect silently asks three questions. Each "no" is game over.
1. **Should I pay attention?** (sender + subject + first 18 words)
2. **Is this interesting?** (body: does it name a problem they have and hand them something useful?)
3. **Should I respond?** (is the ask, if any, small and earned?)

Reverse-engineer to a yes on all three. A note with no ask can still earn a reply on its own.

### Congruence / call-out for follow-ups (How_to_ask_question:1-58)
Borrowed from the Chicago restaurant story. When someone expressed interest and ghosted, you can subtly invoke **congruence**: humans don't like feeling inconsistent with what they said. Useful in nudge / follow-up touches. The source doesn't show the literal email, but the principle applies as: *reference the prior commitment-shaped interaction without scolding*.

### Soft asks
The ask should feel *un-needy* and earned by what came before it. Source: `cold-email-archive.txt:646-672`; gold example.

Soft asks:
- "Worth a coffee there?" (after "We'll both be at ...")
- "Worth a look?" / "Worth a read?" / "Worth a skim?"
- "Worth a look before you fill the roles?"
- "Open to connecting?" (LinkedIn connection request)

Or no ask: end on the useful thing and sign off.

### Event-specific ask posture
Event outbound should usually earn **at most one** event-route ask, and only when the sender actually has presence or availability. Good:

- "We'll both be at Money20/20 on the 3rd. Worth a coffee there?"
- "I'll be at the panel too. Worth a hello after?"

This is different from forcing the event into every CTA. The buyer's reason to care is still their work, risk, or cost of inaction. The event is only the route. If attendance, sponsorship, booth/table, side-event, or coffee availability is unknown, do not use meetup lines (strict mode requires `senderAttending: true`). Use a buyer-timing ask or no ask, and say in the research brief that no event-specific meetup ask was used because logistics were not supplied.

### Soft opt-out language for negative-reply / opt-out paths
The source doesn't use literal "or tabled?" / "or ignore?" phrasing in the materials sampled, but the **principle** holds: give the prospect an easy out so they don't feel cornered. CSV evidence: phrases like "feel free to ignore", "no big deal", "no rush" appear; "would you be open" appears 16x.

In the current style the easiest out is no ask at all. When an ask is used, keep it to one short question with no second clause ("Worth a look?"). Don't stack an opt-out onto it ("Worth a look, or table for now?" is two asks in one line).

### PS line
Source: `cold-email-archive.txt:716-731`. The source found that a PS line with personalization that didn't fit the body increases reply rates. In the current style nothing goes after the "- Name" sign-off, so put that detail in the body as its own short line instead of a PS.

### Length compression
Brain can't comprehend many ideas at once: **isolate one problem per email; chain problems across the sequence** (source: `cold-email-archive.txt:758-789`). Triathlon-coach example: don't pitch swim + bike + run + nutrition + mental in one email. Use one per touch, sequenced.

---

## JTBD interview framework (for ICP analysis)

Source: `cold-outbound-archive_JTBD_Framework_for_Interviews.pdf`, full document.

### Core insight
"The best sales copy you'll ever write has already been written. Not by you. By your customers." (source: JTBD-pdf:p3)

The skill should use JTBD interviews (or proxies: case studies, G2 reviews, customer Slack messages) to mine **buying language** word-for-word, instead of inventing marketing-speak.

### The seven-stage timeline (JTBD-pdf:p4-5)
For every persona × buying decision:

| Stage | Question |
|---|---|
| Purchase / Switch | "When did you buy or start using [product]? What do you remember about that day?" |
| First Thought | "When did you first think you might need something different? What was happening in your life or work?" |
| Passive Looking | "How were you managing before? What were you tolerating?" |
| Trigger to Act | "What changed that made this urgent? Was there a specific event?" |
| Considering Options | "What else did you look at? What almost stopped you?" |
| Decision | "What tipped the scales? Who else was involved?" |
| Using the Solution | "What progress have you made? What's better? What isn't?" |

### Four forces of progress (JTBD-pdf:p5)
- **Push** of the current situation (what hurts now)
- **Pull** of the new solution (what attracts them)
- **Habits** of the present (what makes change hard)
- **Anxieties** of the new (what makes them hesitate)

### Application to event-outbound

When the skill builds personas for an ICP, each persona should carry:
- A **push** ("end of month, lots of commissions to pay" / "another conference and the booth is dead")
- A **pull** (specific better-future state)
- A **habit** (the current crappy workaround, usually spreadsheet/manual)
- An **anxiety** (objection to overcome: "even if you have an accountant")

These four forces feed directly into the gold example shape:
- Push → their situation line
- Habit → the cost named in that line ("you're adding a weekend shift to keep up")
- Pull → the anonymous peer result
- Anxiety → the inline objection-handler ("without the extra shift")

### Tips the canon stresses (JTBD-pdf:p5)
- **Don't ask** "What features do you want?" Ask "When was the last time you struggled with this?"
- **Avoid hypotheticals**: stick to what they've actually done
- **Silence is your friend**: let them fill it

---

## Channel-specific length rules

Reference table per touch type, matching `channel_length_rules` in `cold-outbound-rules.json`. Every touch also follows `readability_rules`: one thought per line, at most ~32 words per line and ~30 words per sentence.

| Touch type | Word range | Max sentences | Source / rationale |
|---|---|---|---|
| **Cold email (first touch)** | 30-110 | 7 | Gold example: about 80 words on four short lines plus opener and sign-off |
| **Cold email (follow-up #2)** | 20-90 | 6 | One new useful thing per follow-up; shorter than the first touch |
| **Cold email (follow-up #3+)** | 15-70 | 5 | A heads-up or a short list. No re-pitch |
| **LinkedIn connection request** | 8-40 (max 200 chars) | 3 | LinkedIn free-tier 200-char ceiling. A tiny ask ("Open to connecting?") or none |
| **LinkedIn DM (post-connect)** | 20-90 | 6 | Same shape as an email, without the subject or sign-off requirement |
| **LinkedIn day-of nudge** | 12-60 | 4 | A heads-up read on a phone between sessions; tie it to a concrete session, time or place |
| **Post-event follow-up** | 20-90 | 6 | Lead with something useful from or about the event. No "hope the event went well" |

### LinkedIn DM example (current style)
```
{{first_name}},

You mentioned in your post that SCA exceptions sit in three queues at {{company}}.

A payments team at a European neobank mapped which team owns each exception type, and audit prep went from two weeks to three days.

Their one-page owner map is linked below if it helps.

- Maya
```

Their situation from their own post, an anonymous peer result, a useful asset, no ask. The source's DM tone ("A gentle knock. They noticed something... And left space for reflection.", source: LinkedIn-CSV) still applies; its original example stacked two questions, which the current rules no longer allow.

---

## Voice cadence (from the LinkedIn-posts CSV)

### Sampling method
- **Files:** `the cold-outbound canon - LinkedIn Posts - Sheet1.csv` (1000 rows) + `Sheet2.csv` (1000 rows) = 1998 non-empty posts
- **Stratified sample:** every 100th row from Sheet1 (10 spot samples) + full-corpus aggregate stats (length, sentence-length distribution, phrase frequency)
- **Targeted samples:** posts containing "Subject:", "looks like you", "how are you ensuring" (cold-email-shaped voice); short posts under 50 words (connection-request-shaped voice)

### Length stats (full corpus)

| Metric | Value |
|---|---|
| Mean post length | 149 words |
| Median post length | 146 words |
| P25 | 111 words |
| P75 | 184 words |
| P90 | 222 words |
| Mean sentence length | 7.6 words |
| Median sentence length | 6 words |
| % sentences ≤ 5 words | 49% |
| % sentences ≤ 10 words | 78% |

**Implication for skill:** the canon writes in *short sentences*. Half his sentences are ≤5 words. The skill enforces this through `readability_rules` (at most ~32 words per line, ~30 words per sentence, one thought per line) rather than a median sentence-length cap.

### Phrases the canon uses repeatedly (frequency in 1998-post corpus)
- **"feels like"**: 122 (presupposition / labeling, Chris Voss style)
- **"open to"**: 59 (CTA: "open to learning more?", "open to a chat?")
- **"seems like"**: 55
- **"looks like"**: 44 (preferred trigger opener: "looks like you're using…")
- **"poke the bear"**: 66 (the technique itself)
- **"commission breath"**: 32 (the metaphor for biased seller speech)
- **"curiosity"**: 137
- **"neutral question"**: 17
- **"it seems like"**: 24
- **"would you be open"**: 16
- **"shine a light"**: 12
- **"zone of resistance"**: 10
- **"scratch their head"**: 6
- **"no rush"**: 5 (soft-ask marker)
- **"low-pressure"** / **"low pressure"**: 7
- **"open to learning more"**: 7
- **"slumps"**: 7

### Phrases the canon never (or almost never) uses
Searched the full corpus; counts here are total occurrences across 1998 posts. Treat anything ≤ 3 hits as effectively never.

| Phrase | Hits | Note |
|---|---|---|
| "synergy" | 3 | All ironic / quoted |
| "circle back" | 4 | Mostly mocking |
| "moving forward" | 6 | A few; recommend ban |
| "leverage" | 7 | A few literal uses; ban "leveraging" + "leverage our" |
| "best-in-class" | 0 | Never |
| "world-class" | 0 | Never |
| "cutting-edge" | 0 | Never |
| "industry-leading" | 0 | Never |
| "robust" | 0 | Never |
| "scalable" | 0 | Never |
| "seamless" | 4 | A few, all ironic |
| "10x" | 4 | Always in *opposition*: "if I could 10x your revenue" as anti-example |
| "game-changer" | 0 | Never |
| "revolutionary" | 1 | Ironic |
| "drive results" | 0 | Never |

**Recommendation: extend CEB banned-phrase list with**: `world-class`, `industry-leading`, `cutting-edge`, `best-in-class`, `robust`, `scalable`, `seamless`, `drive results`, `move the needle`, `bandwidth`, `next-gen`, `mission-critical`, `paradigm shift`. Most are already there; cross-reference and dedupe.

### Conflicts with current CEB banned list
The current CEB bans these phrases, but the canon's author uses them, sometimes regularly. Recommendation: **keep banned in skill output** (the CEB list is additive on top of the natural register), but be aware:

| Phrase | CEB status | the corpus hits | Recommendation |
|---|---|---|---|
| "happy to" | Banned | 3 | Keep banned for "happy to send/share/chat"; a bare "happy to" is fine but rare. Validator pattern: ban only `happy to (send\|share\|chat\|connect\|jump\|hop)`. |
| "no pressure" | Banned | 2 | Keep banned in opener position. the canon uses "low-pressure" (7) as adjective, which is distinct. |
| em dash (U+2014) | Banned by house style | 382 in the corpus | Keep banned in output. The voice survives via comma/period substitution. |

### Stylistic markers
- **Sentence fragments are OK**: the canon ends posts with fragments constantly ("Less force, more flow.")
- **Short lines with white space**: one thought per line carries straight into outreach
- **Post-only devices**: two-line "rule of three" ladders ("Pushes. Convinces. Begs."), negation lists ("No convincing. No pushing. No begging.") and contrast pivots ("X isn't Y. It's Z.") are the source's *post* style. Keep them out of outreach copy, where they read as slogans.
- **First-person plural "we"**: sparingly, only when including the reader ("We'll both be at Northgate Packaging Expo on the 12th.")

---

## Canonical "should pass" examples per touch type

These are the **eval ground-truth** examples, mirrored from `pass_examples` in `cold-outbound-canonical-examples.json`. The skill's output should score high on similarity to these. Each one carries the supplied context (signals, proof points, assets, attendance) that makes its claims true in strict mode.

### Cold email: first touch

**Pass #1: the gold example (Halden Foods)**
```
Subject: changeovers @ {{company}}

{{first_name}},

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan
```
*The bar.* Their words and cost on line one, an anonymous peer result, a useful attachment, one earned soft ask, "- Name".

**Pass #2: fintech peer result**
```
Subject: chargeback reviews @ {{company}}

{{first_name}},

Your fraud team posted two analyst roles last month, both for manual chargeback review.

A fintech team at Money20/20 last year was hiring for the same work. They moved low-value disputes to auto-accept rules, and the review queue dropped by half without new hires.

The rule set they started with is linked below.

Worth a look before you fill the roles?

- Maya
```
*Peer proof without naming the customer.* The hiring signal is sourced; the ask is soft and tied to their decision.

### Cold email: follow-up (no ask)
```
Subject: dispute rules @ {{company}}

{{first_name}},

One thing that came up after those auto-accept rules went live: disputes under 25 euros were most of the volume and almost none of the losses.

That split is worth checking in your own queue before the next hiring round.

- Maya
```
*Pure value.* No ask, no "just following up". A useful observation stands on its own.

### LinkedIn connection request (≤200 chars)

**Pass #1: sourced signal, tiny ask**
> {{first_name}}, your post on moving SCA exceptions into one queue at {{company}} was the clearest take on it this year. Open to connecting?

**Pass #2: no ask**
> {{first_name}}, saw {{company}} is hiring for instant-payment fraud ahead of Money20/20 Europe. Good luck with the build-out.

### LinkedIn DM (post-connect)
```
{{first_name}},

You mentioned in your post that SCA exceptions sit in three queues at {{company}}.

A payments team at a European neobank mapped which team owns each exception type, and audit prep went from two weeks to three days.

Their one-page owner map is linked below if it helps.

- Maya
```

### LinkedIn day-of nudge
```
{{first_name}},

The SCA exceptions panel this afternoon covers the three-queue problem from your {{company}} post.

I'll be at the panel too. Worth a hello after?
```
Use the meetup line only when the sender is attending.

### Post-event follow-up
```
Subject: sms resets @ {{company}}

{{first_name}},

The help-desk track at Black Hat kept landing on one point: SMS fallback is where phishing-resistant MFA rollouts stall.

The runbook from that track for retiring SMS resets is attached, in case it helps your rollout.

- Pete
```
Leads with something useful from the event. No "hope the event went well".

---

## Canonical "should fail" examples per touch type

Each example below should be flagged by the validator or scored low by the eval judge. Annotations explain *why*.

### Fail #1: moon and stars
> Subject: 10x your pipeline
>
> Hi Pete, hope this finds you well! If I could 10x your outbound pipeline in the next 90 days, would you be interested? We're the industry-leading platform that's revolutionizing the way modern revenue teams unlock their growth potential. Happy to share a quick 15-min demo at your convenience!
>
> **Failures:** "10x" in subject, "Hi" opener, "hope this finds you well" (banned), leading question ("would you be interested"), self-praise ("industry-leading", "revolutionizing"), buzzword stack ("platform", "unlock", "growth potential"), meeting grab ("15-min demo"), exclamation marks, "happy to" cliché, no "- Name" sign-off.

### Fail #2: irrelevant trigger
> Subject: Florida State!
>
> Hey Josh, noticed you went to Florida State University. how are you ensuring cold emails don't land in spam? Warmbox helps with deliverability. want to meet?
>
> **Failures:** The opener has nothing to do with the problem (S1). The canon calls this out explicitly (`4t-framework-archive.txt:199-204`). Also "Hey" opener, "!" in the subject, a meeting ask, no sign-off.

### Fail #3: multi-problem mash
> Subject: outbound
>
> looks like you're hiring SDRs. how are you ensuring deliverability, dialer connect rates, LinkedIn reply rates, AE handoff quality, and rep ramp time? Warmbox does inbox warm-up, Orum does parallel dial, Apollo does prospecting, Gong does coaching, and we tie it all together. interested?
>
> **Failures:** Five problems crammed in (H19). Brain can't compute. Pick one. (cold-email-archive:758-773). Also two questions and a wall of text.

### Fail #4: pitchy CTA
> looks like your team is doubling. how are you ensuring cold emails land in inboxes? Warmbox helps Google and Salesforce hit 94% inbox placement. *Can we book 30 minutes on your calendar this week?*
>
> **Failures:** Meeting grab (H9, S6), named customers (H26), two questions (H24). Replace the ask with "Worth a look?" or drop it, and make the peer anonymous.

### Fail #5: leading / yes-or-no
> looks like you're hiring SDRs. *would you agree that getting cold emails into the inbox is critical to your team's success?* Warmbox solves it. interested?
>
> **Failures:** Leading question ("would you agree…"), value-prop framing instead of neutral problem framing (S2). The bear is not poked; the bear is shoved.

### Fail #6: gated asset
> looks like you're hiring SDRs. we built a deliverability checklist used by 200+ teams. *Want me to send it over?*
>
> **Failures:** Gating language (H17). The doctrine: attach or link the asset, never gate. (CEB)

### Fail #7: defensive opener
> *Not a pitch, no strings attached, just thought you might find this useful.* looks like you're hiring SDRs. how are you ensuring cold emails don't land in spam?
>
> **Failures:** Defensive throat-clearing (H18). Telegraphs "I am about to pitch you." Cut it.

### Fail #8: LinkedIn connection request bloat
> Hi Pete, my name is Anna and I'm a sales development representative at Warmbox. We help cold-email teams achieve 94% inbox placement, dramatically improving their pipeline conversion. We've worked with Google, Salesforce, and over 200 other companies in the SaaS vertical. I'd love to connect and discuss how we might be able to help your team. Looking forward to hearing back!
>
> **Failures:** Way over 200 chars (~370 chars). Self-introduction ("my name is", "I'm a sales development representative"). Named customers. Pitch-shaped. Buzzword stack. (H14, H26)

### Fail #9: fake reply subject
> Subject: Re: our chat
>
> **Failures:** Fake "Re:" on a first touch (H3, `subjectFakeReply`). The body can be fine; the subject alone fails it.

### Fail #10: named customer proof
> Revolut and Monzo cut their review queues in half with our auto-accept rules.
>
> **Failures:** Names customers (H26, `namedCustomerProof`). Rewrite as "A fintech team at Money20/20 last year..." from a supplied proof point.

### Fail #11: "Best regards" and a title block
> Worth a look before you fill the roles?
>
> Best regards,
> Maya Patel
> Head of Partnerships, Northstar Ledger
>
> **Failures:** Banned closing and no "- Name" on the last line (H23, `bannedClosing`, `missingSignoff`). End with "- Maya".

### Fail #12: wall of text
> One 60-word sentence that carries the signal, the peer result and the asset in a single paragraph.
>
> **Failures:** Not phone-readable (H25, `wallOfText`, `longSentence`). Split into one thought per line.

### Fail #13: stacked questions and a meeting grab
> How are you handling manual chargeback review today?
>
> What would it mean to halve that queue?
>
> Does Tuesday at 2pm work for a 15-minute call?
>
> **Failures:** Three questions (H24, `tooManyQuestions`) and a time-slot meeting grab (H9, `meetingGrab`).

The full fail set, including the lazy-generalization openers ("most teams...", "almost nobody..."), lives in `fail_examples` in `cold-outbound-canonical-examples.json`.

---

## Encoding plan for the skill

### 1. What goes into the system prompt (compressed framework + examples)

A condensed `~600-800 word` block in the skill's system prompt with:

- The gold example, full text, with the eight "what makes it the bar" points
- The "biased seller / commission breath / zone of resistance" psychological frame as the *why*
- Top 5 situation-line templates
- The soft-ask phrasebook ("Worth a coffee there?" / "Worth a look?" / "Worth a read?"), plus the reminder that no ask is often best
- 2 more canonical pass examples (fintech peer result + no-ask follow-up) as in-context demonstrations
- 1 canonical fail example (moon-and-stars) annotated with what makes it fail
- Channel-specific length table and the phone-readability rule

The system prompt should NOT include:
- The full transcripts (too long)
- The CSV statistics (validator territory)
- The buzzword list (validator territory)

### 2. Validator rules

These live in `cold-outbound-rules.json` and are merged with `cold-email-benchmarks.json` by the validator. Abridged shape:

```jsonc
{
  "channel_length_rules": {
    "cold_email_first_touch": { "min_words": 30, "max_words": 110, "max_sent": 7 },
    "cold_email_followup_2": { "min_words": 20, "max_words": 90, "max_sent": 6 },
    "cold_email_followup_3plus": { "min_words": 15, "max_words": 70, "max_sent": 5 },
    "linkedin_connection_request": { "min_words": 8, "max_words": 40, "max_chars": 200, "max_sent": 3 },
    "linkedin_dm_post_connect": { "min_words": 20, "max_words": 90, "max_sent": 6 },
    "linkedin_day_of_nudge": { "min_words": 12, "max_words": 60, "max_sent": 4 },
    "post_event_followup": { "min_words": 20, "max_words": 90, "max_sent": 6 }
  },
  "readability_rules": { "max_words_per_line": 32, "max_sentences_per_line": 2, "max_words_per_sentence": 30 },
  "subject_rules": { "min_words": 1, "max_words": 6, "max_chars": 48, "fake_reply_prefix_regex": "...", "clickbait_regex": "..." },
  "greeting_rules": { "opener_regex": "^\\s*\\{\\{first_name\\}\\},", "email_opener_own_line": true },
  "signoff_rules": { "required_for_channels": ["email"], "signoff_regex": "^-\\s?...$" },
  "ask_rules": { "max_questions": 1, "ask_must_be_last_line": true, "cta_types_allowed": ["make_offer", "ask_for_interest", "none"] },
  "peer_proof_rules": { "named_customer_regex": "..." },
  "observed_signal_regexes": ["..."],
  "event_presence_regex": "...",
  "leading_question_pattern": {
    "regex": "\\b(if i could|if i told you|wouldn'?t you|don'?t you think|do you want more|would you be interested|would you be open to|would you agree)\\b",
    "fail": true
  }
}
```

There is no required-question rule and no median sentence-length rule. Both were removed when the gold example became the target shape.

### 3. Evals (LLM-graded)

The LLM-graded evals (under `evals/`) should cover:

- **Eval 1: Gold-shape scoring.** Given the generated email + the inputs, grade 0-5 on each part: their situation, the useful thing, the ask (or its absence), the sign-off. Pass = ≥3 on each.
- **Eval 2: Situation-to-value coherence.** Does the situation line tie to the peer result or asset that follows? (S1)
- **Eval 3: Question neutrality.** If a question is present, is it neutral and soft, or does it betray a preferred answer? (S2)
- **Eval 4: Voice authenticity.** Does it read like a helpful teammate? Score against the canonical pass examples (short lines, no buzzwords, no slogans). 0-5 scale.
- **Eval 5: Earned ask.** Is the ask soft and earned, or needy? A note with no ask passes. (S6)
- **Eval 6: One-problem-per-email.** Count distinct problems referenced in the body. >1 = fail. (H19)
- **Eval 7: Anti-pattern detection.** Run the canonical FAIL examples through the skill's *judge*; it should correctly flag all of them.

Each canonical pass example becomes a positive eval; each fail becomes a negative eval. Run nightly via the existing eval harness.

### 4. What stays in `cold-email-benchmarks.json` vs. what goes in a new file

| File | Contents |
|---|---|
| `cold-email-benchmarks.json` (existing) | Stays as the cross-source baseline (Gong + 30MPC + Outbound Squad). No canon-specific patterns. |
| `cold-outbound-craft.md` (this file) | Canonical reference doc. Human-readable. Source of truth for the skill prompt. |
| `cold-outbound-rules.json` | Machine-readable. Channel lengths, readability, subject, greeting, sign-off, ask and peer-proof rules, strict-mode sourcing rules, canon-specific banned phrases, leading-question regex. The validator merges this with `cold-email-benchmarks.json`. |
| `cold-outbound-canonical-examples.json` | The pass/fail eval ground-truth, structured for the eval harness. |

---

## Top 5 changes the skill should make

1. **Use channel-specific length validation.** Separate ranges for cold first touch (30-110 words), follow-ups (20-90, then 15-70), LinkedIn connection requests (200 chars / 40 words), LinkedIn DMs (20-90 words), day-of nudges (12-60 words), and post-event follow-ups (20-90 words).

2. **Enforce the gold example shape.** "{{first_name}}," on its own line, "- Name" on the last line, at most one soft question on the last line before the sign-off, phone-readable lines, and anonymous peer proof. Validator rules for each; LLM judge for whether the note is earned.

3. **Ban moon-and-stars + leading-question patterns and meeting grabs.** Regex in the validator: `\b(if I could|wouldn'?t you|would you be interested|don'?t you think|would you agree)\b` → fail, plus `meetingGrab` for "15 minutes", time slots, calls and calendar links.

4. **Reconcile the em-dash conflict.** House style bans em dashes; the canon uses 382 of them. The skill must convert em dashes to commas/periods when emitting, but keep the canon's short-sentence cadence and fragment endings intact.

5. **Adopt the JTBD timeline as the persona structure.** Personas should carry Push / Pull / Habit / Anxiety, mapped to the gold shape (Push→situation line, Habit→the named cost, Pull→anonymous peer result, Anxiety→inline objection-handler). This gives the skill a structured way to translate ICP research into copy.

---

## Appendix: source file inventory

| File | Lines | Used for |
|---|---|---|
| `4t-framework-archive.txt` | 244 | Original email structure (historical), trigger types, contrast in peer results, leading-question anti-patterns |
| `Get_replies_for_cold_emails_cold-outbound-archive.txt` | 60 | Three-secret-questions framework |
| `How_to_ask_question_to_get_replies_to_cold_emails_cold-outbound-archive.txt` | 58 | Congruence principle for follow-ups |
| `How_to_construct_an_effective_cold_email_cold-outbound-archive.txt` | 296 | Commissions example (rewritten here), before/after copy mining |
| `How_to_poke_the_bear_cold-outbound-archive.txt` | 90 | Poke-the-bear technique |
| `How_to_write_subject_lines_cold-outbound-archive.txt` | 131 | Subject-line patterns, short-subject rule |
| `cold-email-archive.txt` (Lavender Live transcript) | 925 | Multiple email examples (subscriptions, solopreneur tax, soft CTA, multi-problem anti-pattern) |
| `cold-outbound-archive_JTBD_Framework_for_Interviews.pdf` | 9 pages | JTBD timeline, four forces of progress, customer-language doctrine |
| `the cold-outbound canon - LinkedIn Posts - Sheet1.csv` + `Sheet2.csv` | 1998 non-empty posts | Voice cadence, phrase frequency, banned-word verification, short-form length samples, real DM examples |
