# Quality bar refinements

> Source: quality review after an end-to-end example run surfaced the gap between "validator-passing" output and "top 0.1%" output.
>
> This file complements `cold-outbound-craft.md` (frameworks) and `cold-email-data-report-stats.md` (quantitative benchmarks) with **what the validator and eval still don't catch**. Every requirement here is a place where the current skill output reads as competent but not as *the kind of email a top rep would actually send*.
>
> Scope: this file captures the quality bar behind the current validator and the next refinements worth encoding.

---

## Five quality bars the skill should enforce

### 1. Natural, conversational tone

The output should read like a peer texting another peer at a coffee shop, not a marketing department generating "personalised at scale." If a sentence sounds like it could appear on a slide or a magazine pull-quote, it is wrong for cold outreach.

**Encoding plan:**

- **Validator (regex):** ban formal-register openers and corporate fillers:
  - `I hope this (email )?finds you well`
  - `I('m| am) reaching out`
  - `As you may( be|'ve been)? aware`
  - `we( would| 'd)? like to`
  - `at your earliest convenience`
  - `please don'?t hesitate to`
  - `kindly`
  - `regards` / `best regards` / `warmest regards` / `thanks,` as a closing (the sign-off is "- Name" on the last line, see `signoff_rules`)
  - `further to my (last|previous)`
  - any `Hi`, `Hey`, `Hello` or `Dear` opener (the email opens with "{{first_name}}," on its own line, see `greeting_rules`)
- **Validator (heuristic):** `readability_rules` keep each line phone-readable: at most 32 words and 2 sentences per line, at most 30 words per sentence, and at least 3 lines once a body passes 45 words. This catches "two short fragments balancing one bloated middle sentence" and the wall-of-text paragraph.
- **Eval (LLM-judged):** for each touch, score 1-5 on the rubric *"would a peer text this verbatim to another peer at a coffee shop?"* Pass = 4+. Surface lower scores with the specific sentence flagged.
- **Prompt:** add the line *"Read the email aloud before finalising. If it sounds like a slide, rewrite it as something you'd say."* Plus a 2-line good/bad example.

### 2. Their situation and its cost, stated plainly

The first line after the opener is about them: something they said, posted or are doing, and what it costs them (hiring, spend, delays). It replaces the old required "illumination question" (historical; no longer required). A question is optional. The situation line must:
- Be tied to a concrete situation only this prospect lives in (not a generic "do you have X problem?")
- Name the cost of inaction in their own numbers: hours, hires, shifts, spend, a deadline
- Come from a real signal. In strict mode a quoted or observed trigger needs a supplied `observedSignals` entry
- Make the reader want the next line, which is the useful thing (an anonymous peer result, a short list, a heads-up, or an asset)

**Common failures we want to flag:**

| Anti-pattern | Why it fails | Example |
|---|---|---|
| Generic problem question | Could apply to anyone | *"Do you struggle with event ROI?"* |
| Yes/no leading question | Betrays preferred answer | *"Wouldn't it be great to attribute pipeline more accurately?"* |
| Surface-level observation | Anyone could write it | *"How are you measuring event success?"* |
| Cost-free line | No implicit consequence | *"Curious how you think about RSA?"* |
| Insider-jargon line | Reads as marketer-coded, not peer-coded | *"How are you optimising your top-of-funnel velocity at RSA?"* |
| Invented trigger | Presents a guess as a fact | *"Your CMO told the board events sourced nothing."* (no supplied signal) |

**Compare to a situation line that names the cost:**

> *"Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up."*

This one passes because:
- It names a specific source (the webinar, last month), a specific surface (the Leeds line), a specific number (90 minutes) and a specific cost (a weekend shift)
- The cost of inaction is plain: more shifts, more spend, every week the changeovers stay slow
- It asks nothing yet. The next line (an anonymous peer who fixed the same problem) earns the attention
- It's neutral. The sender hasn't told them what to think

**Encoding plan:**

- **Validator (regex blocklist):** if a question is present, ban these surface-level question shells:
  - `^do you (struggle|have|find|deal) (with|having)`
  - `^are you (struggling|finding|dealing) (with|having)`
  - `^how do you (think about|measure|approach) ` (when the next clause is generic)
  - `^wouldn'?t (it be )?(great|nice|easier) `
  - `^(curious|wondering) how you (think|approach|handle)` followed by a generic noun
- **Validator (heuristic):** the situation line must contain at least ONE of: a specific number or dollar amount, a specific time-bound surface (board deck, Q3 review, the 12th), a specific named stakeholder (CMO, head of comp, RevOps lead), or a specific named system (Salesforce, Apollo, the P&L). If none, flag.
- **Eval (LLM-judged), 4 sub-scores per situation line:**
  1. **Genuineness** (1-5): does it read as real attention to them or as gotcha-coded?
  2. **Cost-of-inaction** (1-5): does the reader feel what it costs to leave it alone?
  3. **Specificity** (1-5): is it tied to a situation only this prospect lives in?
  4. **Earned next line** (1-5): would the reader want to read the useful thing that follows?
  Pass = 4+ on all four.
- **Prompt:** include the gold example plus 3 situation-line exemplars and 3 surface-level fails with annotation.

### 3. Strategic CTA placement (not every step has an offer)

The ask is optional on every touch. Real sequences have CTA *rhythm*: not every step asks for something. Some steps are just signal: an observation, a short list, a heads-up, a small piece of context. When a touch does ask, it is one soft question on the last line before the "- Name" sign-off. The strongest sequences place asks where the prospect's attention is highest, and many touches carry no ask at all.

**Per-step CTA strategy (default):**

| Touch | Step | Strategy | Why |
|---|---|---|---|
| Touch 1 | Cold first email | Their situation + peer result or asset, optional soft ask | Best chance to earn attention |
| Touch 2 | LinkedIn connection request | Tiny ask or none | "Open to connecting?", or a short note with no ask |
| Touch 3 | Cold email follow-up | One new useful thing, no ask | Bump emails with no new ask outperform new pitches |
| Touch 4 | LinkedIn nudge / day-of | Heads-up about the event, soft ask only if the sender is attending | Reader is in event mode, so short context wins |
| Touch 5 | Post-event email | Something useful from the event, no ask by default | Lead with value from the event. Skip "hope it went well" |
| Touch 6 | Breakup email | Close the loop, NO offer | Breakup language gets +89% reply rate when there's no new pitch |

**Encoding plan:**

- **Spec extension:** add `cta_strategy` per touch type to `cold-outbound-rules.json`:
  ```jsonc
  {
    "cta_strategy_per_touch_type": {
      "email_cold_first":          { "preferred": "make_offer", "alternates": ["ask_for_interest", "none"], "may_omit": true },
      "linkedin_connect":          { "preferred": "ask_for_interest", "alternates": ["none"], "may_omit": true, "max_chars": 200 },
      "email_followup_2":          { "preferred": "none", "alternates": ["make_offer"], "may_omit": true },
      "linkedin_nudge":            { "preferred": "none", "alternates": ["ask_for_interest"], "may_omit": true },
      "linkedin_day_of":           { "preferred": "ask_for_interest", "alternates": ["none"], "may_omit": true },
      "email_followup_post_event": { "preferred": "none", "alternates": ["make_offer"], "may_omit": true },
      "email_breakup":             { "preferred": "none", "alternates": [], "may_omit": true }
    }
  }
  ```
- **Validator:** if `may_omit: true`, the touch is allowed to ship without a CTA. Any CTA must be one of `ask_rules.cta_types_allowed` (`make_offer`, `ask_for_interest`, `none`), with at most one question, on the last line before the sign-off, and no meeting grab.
- **Sequence-level eval:** count `make_offer` CTAs across the full sequence. If a 6-touch sequence has 4+ `make_offer` touches, flag as offer-fatigue. Recommend redistributing.
- **Prompt:** include the table above so the LLM knows the strategy by step.

### 4. Pain-recycling prevention (each step must use a different angle)

Today the sequencer generates touches independently. Each touch sees the persona's full pain-points list and naturally drifts toward the same 1-2 strongest pains. Result: the prospect reads touch 3 and thinks *"this is the same email as touch 1 with different words."*

Top-rep sequences earn permission across multiple touches because each touch unlocks a NEW dimension of the prospect's situation. Touch 1 might frame the *attribution* problem, touch 3 the *committee opacity* problem, touch 5 the *post-event-fade* problem. Same persona, three angles, three reasons to keep reading.

**Encoding plan:**

- **Sequencer architecture change:** before generating each touch after the first, the sequencer passes the LLM:
  - List of pain-angles already used in earlier touches in this sequence (extracted as short labels: `"attribution model inheritance"`, `"committee opacity"`, etc.)
  - Instruction to pick a *different* angle for this touch
  - The remaining unused pain-angles from the persona, ranked by relevance to the current touch's timing (pre-event vs day-of vs post-event)
- **Pain-angle extraction:** when an `AttendeePersona` ships from the ICP analyser, label each `painPoint` with a 2-3 word angle (`"attribution model inheritance"`). Persist these labels.
- **Validator (post-generation):** for each pair of touches in a sequence, compute Jaccard similarity of pain-relevant noun phrases. Threshold at 0.4: anything higher gets flagged `pain_recycled`. Manual rewrite required.
- **Cross-channel rule:** the LinkedIn touch and the email touch in the same week must NOT share a pain angle. They are seen by the same human within 48 hours; identical framing reads as bulk-blast.
- **Eval (LLM-judged):** "list the distinct pain angles this 6-touch sequence covers." If <4 distinct angles for a 6-touch sequence, flag.

### 5. Specificity over generalisation

Every word should earn its place. If a sentence could be cut without changing the meaning, cut it. If a noun is vague (`"things"`, `"areas"`, `"aspects"`, `"the right approach"`, `"best practices"`), replace it with the specific noun or delete the sentence.

**Common specificity failures:**

| Vague | Specific |
|---|---|
| *"help with attribution"* | *"map booth scans to the right Salesforce opportunity stage"* |
| *"deal with the spreadsheet step"* | *"kill the Excel-to-Google-Sheets-to-Salesforce export the SDRs do every Monday"* |
| *"the Q3 board deck is approaching"* | *"Q3 board prep starts in 11 days"* |
| *"a few reps mentioned this"* | *"Ines raised it on your webinar last month"* |
| *"some fintechs"* | *"a fintech team at Money20/20 last year"* (specific, still anonymous) |

**Encoding plan:**

- **Validator (regex blocklist):** vague filler nouns when used without a specific antecedent:
  - `\b(things|stuff|areas|aspects|items|matters)\b` (ban outright in cold email body)
  - `\b(the right|best) (approach|way|practice|practices)\b`
  - `\bvarious (companies|firms|teams|orgs)\b`
  - `\bmany (companies|firms|teams|orgs|customers)\b` (require a count or named example)
- **Validator (heuristic):** sentences containing `"we help"` / `"we work with"` / `"we partner with"` followed by a generic noun fail. Replace them with one anonymous but specific peer result from a supplied proof point. *"We help SaaS companies"* fails. *"We work with Klarna and Mollie"* also fails (`namedCustomerProof`). *"A payments team at a European neobank cut audit prep from two weeks to three days"* passes.
- **Eval (LLM-judged):** for each touch, the judge marks every sentence as `specific` or `vague`. Touch fails if `vague` count > 0 in body.
- **Prompt:** include the specificity table above as a fail/pass example pair.

---

## Architecture implications for the sequencer

To enforce these refinements, the sequencer's per-touch generation flow needs to track *sequence state* across touches, not just per-touch validators:

```
Before touch generation:
  1. Load sequence-state-so-far: { touches_generated: [], pain_angles_used: [], cta_types_used: [] }
  2. Compute angle to assign for this touch (different from any in pain_angles_used)
  3. Compute CTA strategy for this touch (per cta_strategy_per_touch_type)
  4. Compute "may omit CTA" decision based on sequence rhythm

Generate touch with that context.

Post-generation validator:
  5. Hard rules (length, banned words, em-dash, etc.)
  6. Specificity check (vague-noun regex)
  7. Pain-recycling check (Jaccard against earlier touches in the sequence)
  8. CTA-strategy check (matches cta_strategy_per_touch_type for this touch type)

Post-sequence eval:
  9. LLM judge: distinct-pain-angle count
 10. LLM judge: conversational-tone score per touch
 11. LLM judge: situation-line 4-axis score for first-touch
 12. LLM judge: cross-channel angle differentiation (LI vs email same week)
```

---

## Acceptance criteria for the follow-up PR

- [ ] `data/cold-outbound-rules.json` extended with `cta_strategy_per_touch_type` block
- [ ] `data/cold-outbound-rules.json` extended with `surface_level_question_blocklist`, `vague_filler_nouns`, `formal_register_openers`
- [ ] `src/agents/sequencer.ts` `generateSequence()` refactored to thread `sequence-state-so-far` into each per-touch generation call
- [ ] New validator: `validateSpecificity(touch, rules)`
- [ ] New validator: `validatePainRecycling(touch, sequenceSoFar, rules)` (Jaccard threshold 0.4)
- [ ] New validator: `validateCtaStrategy(touch, rules)`, confirms `may_omit` honored
- [ ] New eval: `conversationalToneEval` (1-5 LLM judge per touch)
- [ ] New eval: `situationLineEval` (4 sub-scores: genuineness, cost-of-inaction, specificity, earned next line)
- [ ] New eval: `distinctPainAnglesEval` (sequence-level, must hit 4+ angles in a 6-touch sequence)
- [ ] Re-run Black Hat USA + SaaStr + Money20/20 examples; manual review confirms each touch reads naturally and uses a unique angle
- [ ] Prompt rewrite: gold example shape + per-step CTA strategy table + 3 situation-line exemplars + 3 surface-level fails
- [ ] All first-party worked-example touches pass the new validators AND score ≥4 on the conversational-tone eval

---

## What this changes about the LinkedIn post

The launch copy should not claim "100% cold-outbound canon compliant from day one." The honest story is:

1. *"I built the skill, ran it end-to-end on real event examples, and the validator caught real misalignments: channel-uniform length, false-positive flags on LinkedIn, surface-level questions."*
2. *"I encoded the cold-outbound canon's frameworks plus the Gong/30MPC 85M-email data report, added LLM-graded evals, refactored the sequencer to track sequence state across touches so pains don't recycle and CTA placement is strategic."*
3. *"Now every touch passes hard validators AND scores 4+ on the conversational-tone eval. Each step uses a distinct angle. Not every step pitches; some are just signal."*

That is a credible "built it, tested it, found the weak spots, fixed them" story. The launch message should feel honest, specific, and useful, not like a marketing claim.
