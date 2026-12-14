# Changelog

## v0.4.0 (2026-12-14)

Earned, contextual outreach that reads like a helpful member of the reader's own team, plus current, configurable models for headless runs.

### Added
- The gold example (Halden Foods) is now the bar in `SKILL.md`, the prompts, the canonical examples and the docs.
- Subject rules: 1-6 words, at most 48 characters, lowercase-ish, specific to their event or situation, no clickbait and no fake `Re:`/`Fwd:` (`subjectFakeReply`, `subjectClickbait`, `subjectTitleCase`, `subjectCharCount`, `subjectGeneric`).
- Phone readability: one thought per line, at most 32 words per line and 30 per sentence (`wallOfText`, `longSentence`, `tooFewLines`).
- Opener and sign-off: `{{first_name}},` on its own line for email, and `- Name` as the last line (`openerFormat`, `openerOwnLine`, `missingSignoff`, `signoffFormat`, `bannedClosing`).
- Ask rules: at most one question, on the last line, short and soft; meeting grabs rejected (`tooManyQuestions`, `askNotLast`, `askTooLong`, `meetingGrab`, `ctaType`).
- Anonymous peer proof: named customers are rejected (`namedCustomerProof`). Strict mode now also checks quoted triggers against `observedSignals` (`unsourcedTriggerClaim`) and meetup lines against `senderAttending` (`unsourcedEventPresence`).
- `src/llm`: Claude and OpenAI adapters behind the existing `TouchGenerator` type, plus an optional small-model `TouchJudge`. Defaults live in `config/models.json` (drafting `claude-sonnet-5-5` / `gpt-6.2-sol`, judging `claude-haiku-5-5` / `gpt-6-luna`, quality tier `claude-opus-5-5` / `gpt-6.3-astra`) and are overridden with `EVENT_OUTBOUND_*` env vars. Keys come from the variable each provider's `apiKeyEnv` names (`ANTHROPIC_API_KEY` / `OPENAI_API_KEY` by default).
- Four fixture-driven dry-run sequences in `tests/fixtures/sample-sequences.ts`, run end to end through `generateSequence()` in CI without an API key.
- `scripts/run-example.ts --rerun [--judge]` regenerates an example with the configured model.
- Strict mode treats hiring and job-listing claims about the buyer ("your team posted two analyst roles", "{{company}} is hiring") as triggers; an anonymous peer's hiring is proof and is checked against `proofPoints`. Each trigger sentence must match a supplied `observedSignals` entry of the same kind with shared content words. Unsupported sentences are listed in `checks.ungroundedSignalClaims`. A trigger inside a conditional ("If you're hiring operators, ...", or "When your team is hiring, ... can ...") is a situation trigger and needs no signal.
- `check:showcase` re-runs `validate-artifact.mjs` on the positive showcase case, so a rule change that breaks a checked-in fixture fails CI.

### Changed
- The ask is optional. Pure-value touches with `cta_type: "none"` pass.
- Body lengths are shorter and counted without the opener and sign-off.
- Plain numbers are allowed in subjects, and `{{company}}` / `{{event_name}}` may appear there.
- `{{company}}` may sit in the subject or the body.
- The pronoun rule now fails only when "we" outnumbers "you".
- `generateSequence()` validates through `scripts/validate-touch.mjs`, the same CLI the installed skill uses, instead of a duplicated TypeScript copy.
- The first email in a mixed sequence is briefed as a first touch even after a LinkedIn note.
- The bundled adapters send effort and structured output and never send `temperature`. Claude Sonnet and Opus requests enable server-side refusal fallback.
- Sign-offs accept any first name: Unicode letters, apostrophes, initials and hyphens (`- José`, `- O'Neil`, `- AJ`).
- The one question must end the last content line; copy after it fails `askNotLast`. A `?` inside a link query string is not a question, and dots or `?` inside a link do not end sentences.
- `namedCustomerProof` also catches a single named customer followed by a result ("Nestle cut ..."). It skips pronouns, lone plurals, process and metric nouns ("Staging cut ...", "Automation cut ..."), and words the copy or proof points also use in lowercase; names with an inner capital, digit or `&` (PayPal, 3M, H&M) still count.
- `unsourcedProofClaim` skips conditional advice ("If a team started staging film early, changeovers could be shorter."); a past-tense peer story still needs `proofPoints`.
- `unsourcedEventPresence` also covers present-tense attendance ("I'm at the expo all week") and coffee or hello asks.
- `quality_flag: "rules_violated"` is set after the retry loop, so a failed draft kept from an early attempt is flagged even when later attempts throw.
- The judge's verdict passes only when `pass` is true and the score is at least 4, matching its prompt.
- The adapters read the key from the variable named by the provider's `apiKeyEnv` and pass it to the SDK client, so a replacement models file can use another variable.
- `run-example.ts` names the provider and config field when no key is set, without logging the key variable.
- The Money20/20 Europe and Black Hat USA examples and the Claude showcase positive case are rewritten in the earned style and pass the current validators. The two worked examples now ship `sequencer-output.json`, illustrative anonymous proof points and assets, a pinned `today`, and `senderAttending`.

### Removed
- The required illumination question, the required lean-back CTA, the ban on a sign-off inside the body, all-lowercase subjects, the ban on digits in subjects, and the median sentence-length rule.

## v0.3.0 (2026-08-23)

### Added
- First-class Codex plugin metadata in `.codex-plugin/plugin.json` plus `agents/openai.yaml` discovery metadata for `$event-outbound`.
- A client-neutral skill bridge that resolves canonical validators relative to the installed skill, independent of the caller's working directory.
- Deterministic cross-client packaging and relocated-runtime smoke checks via `npm run check:clients`.
- Final artifact validator via `scripts/validate-artifact.mjs`, covering required summary/date fields, per-touch `checks`, snake_case `pain_angle`, empty `validation_errors`, final markdown hygiene, and full `validate-sequence.mjs` status.
- Live Claude matrix runner via `npm run e2e:claude:matrix` with lite no-tools blocking checks and validated one-touch checks.
- Live Claude full-sequence runner via `npm run e2e:claude:full`, which asks the installed skill to write both final files and then runs the artifact validator.
- Matrix case corpus covering thin inputs, cadence feasibility, LinkedIn subjects, asset gating, event logistics, proof gaps, current-date planning, and pain-angle reuse.

### Changed
- The canonical skill now uses only portable `name` and `description` frontmatter and runs in Claude Code, Claude Cowork, and Codex without duplicating its workflow. Standalone ChatGPT installation remains unproven.
- Skill instructions now treat the local validator as a hard gate. If the validator cannot run, the skill blocks drafting instead of producing unchecked copy.
- Touch validation now canonicalizes documented timeline aliases while rejecting improvised `touch_type` values.
- LinkedIn touches now fail validation when a subject is present.
- Touch validation now rejects generic `Hi {{first_name}}` greetings, signatures embedded in `body`, and awkward comma-plus-gerund clauses.
- Sequence validation now checks cadence semantics: `send_date` vs `offset_days`, generic cold follow-ups during the event window, post-event timing, and `leadTimeWeeks` vs actual earliest pre-event step.
- Sequence validation now rejects later touches that reuse concrete pain-anchor phrases from earlier pain angles, even when the overall similarity score is below the old threshold.
- Skill instructions now require the final artifact validator before declaring drafts ready for human review.

## v0.2.5 (2026-05-10)

Buyer-first quality-bar hardening for thin event-outbound inputs.

### Added
- Sequence-level pain-angle validation via `scripts/validate-sequence.mjs`. Every touch now needs a distinct `pain_angle`, and repeated angle labels or high-overlap pain vocabulary across email and LinkedIn are rejected.
- Touch-level angle-diversity checks via `strictAngleDiversity`, `painAngle`, and `usedPainAngles`, so Claude gets feedback before a recycled-pain sequence reaches the final output.
- Sequence-mechanics phrases such as "separate thread", "sent a note", "earlier note", and "following up on my..." are now blocked in generated copy.
- Vague calendar-trigger openers, invented event logistics, and invented buyer-state claims are now blocked, including generic "this week" timing filler, fabricated hosted sessions, unsupplied coffee locations, and unsourced auditor findings.

### Changed
- Skill intake now requires an Outbound Research Brief before drafting: buyer job, current workaround, hidden risk, customer-language pain, trigger, proof points, available assets, and likely objection.
- Skill workflow now requires a pain-angle ledger before drafting and reports distinct pain-angle coverage in the sequence summary.
- Skill frontmatter now allows web fetch/search so Claude can research the sender company and event page before asking the user to restate facts that are public.
- `CompanyICP` and `AttendeePersona` types now support optional `website`, `productSummary`, `buyerJob`, `currentWorkaround`, `hiddenRisk`, `objections`, `proofPoints`, and `availableAssets`.
- Sequencer prompt now treats proof and assets as sacred: no invented matrices, briefs, peer teams, named customers, before/after numbers, agenda sessions, day-of slots, or locations.
- CTA guidance now separates buyer priorities from event logistics: "before [city]" and "[city] prep" closers are rejected unless the ask is literal meetup logistics.
- Cadence planner output now includes deterministic `send_date` values so installed-skill runs do not hand-calculate calendar dates.

### Added Earlier
- Strict validator mode via `strictTruth: true`.
- `missingMergeFields` check for Apollo-ready `{{first_name}}` and `{{company}}`.
- `unsourcedAssetPromise` check when copy mentions attached/linked assets without `availableAssets`.
- `unsourcedProofClaim` check when copy uses customer, peer, or before/after proof without `proofPoints`.
- Generic post-event pleasantries such as "hope the week in [city] went well" are now blocked as sales-speak openers.
- Invented sender logistics such as "I am around the [track] side of the agenda" are blocked unless supplied by the user.
- Source-grounded craft evals covering role fluency, current workaround language, cost of inaction, neutral illumination questions, lean-back CTAs, and wrong-persona failures.
- 100+ tests covering strict context helpers, date-aware cadence, CTA location misuse, and CLI rejection/acceptance paths.
- Real Claude showcase outputs for positive and guardrail scenarios, plus a deterministic `npm run check:showcase` verifier for those artifacts.
- Optional `npm run e2e:claude` runner for regenerating showcase outputs with local Claude auth.

## v0.2.4 (2026-05-05)

Cowork support hardening before official plugin-directory submission.

### Changed
- Validator execution now uses `${CLAUDE_PLUGIN_ROOT}/scripts/validate-touch.mjs`, matching Anthropic's plugin-path guidance and avoiding current-working-directory assumptions across Claude Code and Claude Cowork.
- Skill frontmatter now explicitly allows `Read`, `Write`, and the local Node validator so Claude can load fixtures/playbook context and save the generated sequence files in installed plugin sessions.
- README and plugin metadata now describe Claude Code + Claude Cowork support consistently.

## v0.2.0 (2026-05-02)

Public launch release. The skill now runs natively inside Claude Code with no external API keys required.

### Changed
- **Generator is now Claude itself.** `skills/event-outbound/SKILL.md` is rewritten to drive the full workflow inside a Claude Code session: read inputs, draft each touch following the embedded 4T framework + channel rules, validate via the bundled CLI, revise on failure (up to 3 attempts), score and band, write `final_sequence.md` + `sequencer-output.json`. No external model credentials are required for the installed skill.
- `scripts/validate-touch.mjs` added. Pure-Node validator CLI. Reads a touch JSON from stdin or a file, returns `{isValid, errors, checks}` against the canonical rule set in `data/cold-outbound-rules.json`. Used by SKILL.md between drafts.
- `src/agents/sequencer.ts` retained for headless / batch use only (CI, scheduled cron). Anyone running outside Claude Code can inject their own `TouchGenerator`.

### Added
- Validator hardening:
  - `lazy_generalization_openers`: bans `Most teams`, `Most VPs`, `Almost nobody`, `In our experience`, and the `two/three/four/five Series A/B/C` funding-stage aggregation pattern.
  - `cold_email_overused`: bans floor / vendor-shopper framing, `Walking the floor`, `vendors all pitching`, `fraud-platform vendors`, `five vendors who…`, `short list for our team`. Cold copy stays grounded in the persona's priorities and risks, not booth politics.
  - `preview_line_rules`: protects the first 18 inbox-preview words on cold first touches and post-connect DMs. Seller-first openers (`I/we/us/our`) and event-first openers are rejected before Claude ships the touch.
  - `additional_banned_phrases`: bans the soulless-non-flex selling tics, `no deck`, `no demo`, `no calendar invite`, `reply yes and i'll send`, `no commitment`, `low-pressure`. If you wouldn't say it on a coffee invite, don't write it.
- 23 new unit tests in `tests/cliche-validator.test.ts` and `tests/basic.test.ts` covering the new categories, preview-line checks, and CLI subject-number parity. 73 total tests + evals pass.
- Two worked example folders: `examples/black-hat-usa-2026/` (cybersecurity) and `examples/money2020-europe-2026/` (fintech). Both regenerated via Claude inside Claude Code to validate the no-API-key path end-to-end.

### Removed
- The user-facing flow no longer requires any external LLM credentials to run inside Claude Code.

## v0.1.0 (2026-04-18)

First public release. Primary audience: AEs, SDRs, and event marketers working B2B trade shows, conferences, and industry events. Secondary: founders doing their own pre-event outbound.

### Added
- `sequencer.ts` agent. Produces one `OutreachSequence` per persona, with an injectable `TouchGenerator` for testing.
- `ruleService.ts`. Loads cold-email benchmark thresholds and cold-outbound pattern/framework corpora at startup.
- `timeline.ts`. Pure timing logic for 1–8 week lead times on email, LinkedIn, or both.
- Three-attempt validation retry loop. Subject/body length, pronoun ratio, banned-word list, CTA-type preference, specificity, exclamation/emoji bans all enforced at the `validateTouch` layer.
- `icp-analyser.ts` + `persona-analyser.ts` agents for generating ICP and persona inputs from URLs or freeform text.
- `event-scraper.ts` agent for pulling event context from conference sites.
- Rule corpora: `data/cold-outbound-frameworks.md`, `data/cold-outbound-patterns.md`, `data/cold-email-benchmarks.json`.

### Known limitations
- `event-scraper` does best on conference sites with JSON-LD (Money20/20, SaaStr, Web Summit). Older WordPress event sites need manual `EventContext` construction.
- No CRM integration yet. Output is JSON + markdown; users paste into their outreach tool.

---

© 2026 DataRavel Inc.
