<div align="center">

<a href="https://www.luminik.io"><img src="https://www.luminik.io/luminik-logo.svg" alt="Luminik" height="56" /></a>

# event-outbound

Buyer-first email and LinkedIn outreach for B2B trade shows and conferences. <br/>
Claude Code, Claude Cowork, and Codex. Free, MIT, open source.

[![License: MIT](https://img.shields.io/badge/license-MIT-f63e8c.svg)](LICENSE)
[![Claude plugin](https://img.shields.io/badge/Claude-plugin-1e1e1e.svg)](https://claude.com/docs/plugins/overview)
[![Codex plugin](https://img.shields.io/badge/Codex-plugin-111111.svg)](https://developers.openai.com/codex)
[![Tests](https://img.shields.io/badge/tests-199%20pass-2ea043.svg)](#run-the-tests)
[![Made by Luminik](https://img.shields.io/badge/made%20by-Luminik-f63e8c.svg)](https://www.luminik.io)

[**Install**](#install) · [**What it does**](#what-it-does) · [**Worked examples**](#worked-examples) · [**Validation rules**](#validation-rules) · [**Why use this**](#why-use-this-over-alternatives) · [**Credits**](#credits)

<img src="marketplace/cover-1200x630.png" alt="event-outbound: validated outbound sequences for B2B events" width="900" />

</div>

---

> **Built on 20,000+ personalized touches across 50+ B2B events that sourced $6M+ in pipeline.** Distilled from four years of fintech IDV and cybersecurity outbound run by hand.

The skill turns event, ICP, sender identity, proof, real campaign assets, and cadence constraints into a full multi-touch sequence per persona, pre-event, day-of, post-event. Every touch is written to one bar: a note from a helpful member of the reader's own team. It opens with "Name,", talks about their situation, gives them something useful, asks softly or not at all, and signs off "- Name". The validator checks it before it lands: short specific subjects with no fake "Re:", short phone-readable lines, one soft ask or none, no meeting grabs, anonymous peer proof only, no permission-to-send gating, no invented triggers, assets or proof, and no recycled pain angles across steps. Failed touches retry up to 3× with validator feedback. If they still fail, the skill stops and writes a QA report instead of shipping unchecked copy.

## Install

### Claude Code

From any Claude Code session:

```bash
/plugin marketplace add luminik-io/claude-plugins
/plugin install event-outbound@luminik-plugins
```

That's it. The skill registers itself, and any prompt mentioning a B2B event, attendee outreach, or pre-event sequencing routes to it.

### Claude Cowork

Install `event-outbound` from Cowork's plugin directory once listed. In Cowork, open **Customize**, choose **Browse plugins**, then install `event-outbound`.

The same plugin package is used for Claude Code and Cowork. The skill's client-neutral bridge resolves the canonical validator inside the installed plugin instead of depending on the current working directory.

### Codex

Add Luminik's plugin marketplace and install the same package:

```bash
codex plugin marketplace add https://github.com/luminik-io/claude-plugins.git
codex plugin add event-outbound@luminik-plugins
```

Start a new task after installation so Codex discovers `$event-outbound`. The Codex manifest and UI metadata are native to the package; the outreach workflow, data, examples, and validators remain the same files Claude uses.

This release proves the Codex plugin marketplace, CLI installation, cache load, and fresh-task skill path. A standalone ChatGPT marketplace or catalog installation has not been proven. The included OpenAI skill metadata may be reusable by compatible ChatGPT surfaces, but it is not a claim of current ChatGPT availability.

## Who this is for

| Audience | What you get |
|---|---|
| **AEs and SDRs** working a trade-show attendee list four weeks out | Multi-touch email + LinkedIn sequence per persona, ready for human review before loading into Apollo, Outreach, Salesloft, Instantly, or Smartlead |
| **Event marketers** running dinner invites, side events, speaker meet-and-greets, booth-visit campaigns | Channel-appropriate copy that gets opened and RSVP'd, not blasted and ignored |
| **Founders doing their own outbound** | The same workflow and the same validated output, without hiring an SDR |

Narrowed for fintech (identity verification, payments, regtech) and cybersecurity. The skill works outside those verticals, but the worked examples and the canonical pain-point library are tuned for those buyers.

## What makes this different

Every cold-email generator claims "proven frameworks." This one validates every touch against hard rules **before** it lands.

| Layer | What it checks |
|---|---|
| **Subject** | 1-6 words, at most 48 characters, lowercase-ish, specific to their event or situation (`changeovers @ {{company}}`), no clickbait, no fake `Re:`/`Fwd:`, no buzzwords |
| **Inbox preview** | First-touch and post-connect DM openers must be buyer-first: no seller pronouns in the first 18 words, no event-first opener |
| **Body length** | Channel-specific: cold email 30-110 words, LinkedIn connect 8-40 words and at most 200 chars, day-of nudge 12-60 words, post-event 20-90 words (opener and sign-off excluded) |
| **Phone readability** | One thought per line, at most 32 words per line and 30 words per sentence, at least 3 lines once a note passes 45 words |
| **Shape** | The gold example: "{{first_name}}," on its own line, their situation, something useful (anonymous peer result, list, heads-up, real asset), a soft ask or none, "- Name" |
| **Pronoun ratio** | "we/our" may not outnumber "you/your" |
| **No em-dashes, exclamation marks, or emoji** | Hard-rejected |
| **Ask** | Optional. At most one question, and it ends the last line, short and soft ("Worth a look?"). Pure-value notes with no ask pass. Meeting grabs (time slots, "15 minutes", calls, booking links) are rejected |
| **Sign-off** | Emails end "- Name", with the sender's first name in any script ("- José", "- O'Neil", "- AJ") or `{{sender_first_name}}`. "Best regards", title blocks and company lines are rejected |
| **Event ask posture** | A meetup or presence line ("We'll both be at ...", "I'm at the expo all week", "Worth a coffee there?", "Worth a hello after it?") needs `senderAttending: true`. When presence is unknown, those lines are blocked |
| **CTA types** | `make_offer`, `ask_for_interest`, or `none` (CTA-type reply-rate deltas from the Gong / 30MPC / Outbound Squad 85M-email report favour offers over meeting asks) |
| **Cadence structure** | User-configurable touch count, 4-day minimum gap by default, date-aware planning so steps do not land in the past |
| **Angle diversity** | Every touch carries `pain_angle` metadata; the sequence validator rejects repeated pain, repeated angle labels, repeated pain-anchor phrases, and high-overlap pain vocabulary across email and LinkedIn |
| **Artifact gate** | Final JSON must include summary, event dates, `send_date`, `offset_days`, snake_case `pain_angle`, `checks`, and empty `validation_errors`; final markdown is scanned for banned surface phrasing |
| **Cliche blocklist** | Ten categories, 195 phrases. See [*Validation rules*](#validation-rules) below |
| **No sequence mechanics** | Follow-ups cannot open by announcing the outreach thread; each step has to stand on its own buyer-relevant angle |
| **Specificity** | Every touch must reference a concrete persona priority, pain, or event signal, with no population-shape generalizations, forced event phrasing, or location-pasted CTAs |
| **Peer proof** | Peers are described, never named ("a fintech team at Money20/20 last year"). Named-customer proof is rejected, including a single name followed by a result ("Acme cut changeovers to 35 minutes") |
| **Strict truth** | In `strictTruth` mode, asset promises require `availableAssets`, peer results require `proofPoints`, meetup lines require `senderAttending`, and Apollo-ready `{{first_name}}` / `{{company}}` fields are required. Quoted triggers and hiring or job-listing claims need an `observedSignals` entry that supports them: the same kind of source (a webinar claim needs a webinar signal) and shared content words, so unrelated research does not clear an invented claim |

## What it does

You hand the skill five things:

1. **Event**, name, dates, agenda, speakers, exhibitor list.
2. **ICP**, industry, size range, website, and one or more buyer personas with concrete priorities and pain points (vague aspirations like "build the brand" or "scale the team" fail the specificity check).
3. **Buyer research**, buyer job, current workaround, hidden risk, likely objections, and customer-language pain.
4. **Truth sources**, peer results the sender can stand behind, things the buyer or their team actually said or did (`observedSignals`), and assets the sender can truthfully attach or link, including lead magnets, tools, calculators, checklists, reports, templates, or event-specific prep materials.
5. **Sequence params**, lead time in weeks (1–8, default 4), channels (email, LinkedIn, or both), optional touch count, minimum gap days, event dates, today's date, sending identity.

If proof or assets are missing, the skill asks for them before drafting. If the user explicitly proceeds without them, strict mode writes around the gap instead of inventing matrices, briefs, peer teams, or before/after numbers.

If the sender is confirmed to attend, sponsor, host, or have real availability at the event, the skill aims for one natural meetup line, for example "We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?". If attendance or availability is unknown, it avoids meetup lines and says why.

It returns an Outbound Research Brief plus a full sequence per persona. Six touches for a four-week email-only run by default, configurable when the user wants more or fewer steps. The cadence planner enforces at least four days between adjacent touches, infers the event start from structured or human-readable dates, and uses the runtime's local date when `today` is not supplied.

## What the output looks like

The bar every touch is measured against:

```
Subject: changeovers @ {{company}}

{{first_name}},

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan
```

Line one is their situation in their own words, and what it costs. The peer is described and never named. The checklist is useful even with no reply. The ask is one soft line, earned by everything above it, and it is allowed only because the sender confirmed they are attending. In strict mode the validator checks the webinar remark, the peer result, the checklist and the meetup against `observedSignals`, `proofPoints`, `availableAssets` and `senderAttending`.

A no-ask follow-up passes too:

```
Subject: dispute rules @ {{company}}

{{first_name}},

One thing that came up after those auto-accept rules went live: disputes under 25 euros were most of the volume and almost none of the losses.

That split is worth checking in your own queue before the next hiring round.

- Maya
```

## Worked examples

| Example | ICP | Personas | Lead time | Status |
|---|---|---|---|---|
| [`tests/fixtures/sample-sequences.ts`](tests/fixtures/sample-sequences.ts) | Packaging, payments, insurance IT, health IT | Four sequences in the gold-example style | 3-4 weeks | Dry-run fixtures, every touch passes the current validator |
| [`examples/black-hat-usa-2026/`](examples/black-hat-usa-2026/) | Cybersecurity (mid-market SaaS buyer) | Director of Security Engineering + VP Security | 4 weeks | Current style, sender not attending (no meetup lines). Hand-written touches run through `generateSequence()` and the validator; `sequencer-output.json` + `final_sequence.md` |
| [`examples/money2020-europe-2026/`](examples/money2020-europe-2026/) | Fintech (payments + neobank buyer) | VP Risk and Fraud + Head of Compliance / KYC Operations | 4 weeks | Current style, sender attending (one meetup line per persona). Hand-written touches run through `generateSequence()` and the validator; `sequencer-output.json` + `final_sequence.md` |
| [`examples/singapore-fintech-festival-2026/`](examples/singapore-fintech-festival-2026/) | Fintech IDV | (input fixtures) | (n/a) | Regenerate inside Claude with no API key |
| [`examples/claude-showcase/`](examples/claude-showcase/) | Claude runs | Positive + guardrail cases | Mixed | Positive case revised by hand to the current style; `check:showcase` re-validates it with the current rules |

## Quickstart

From Claude Code, Cowork, or Codex after installing the plugin:

```
Create an outbound sequence for Black Hat USA 2026 targeting Directors of Security Engineering at mid-market SaaS.
4 week lead time, email plus LinkedIn.
```

The skill picks up the request, researches public company/event context when URLs or company names are available, asks for missing proof/assets, and returns a full `SequencerOutput` plus a rendered markdown preview ready to paste into your sequencer.

### Local development

```bash
git clone https://github.com/luminik-io/event-outbound-skill.git
cd event-outbound-skill
npm install
claude --plugin-dir $(pwd)
```

That's it. The installed skill runs inside Claude or Codex with no extra model API key. The active model reads the shared rules, generates each touch, calls the bundled client-neutral validator bridge, revises on failure, checks the full sequence, then runs the final artifact gate before writing deliverables.

To validate a single hand-written touch against the rule set:

```bash
echo '{"subject":"...","body":"...","channel":"email","touch_type":"cold_email_first_touch"}' \
  | node scripts/validate-touch.mjs --stdin
```

To run the full validator scan against every shipped artefact:

```bash
npx tsx scripts/scan-deliverables.ts
```

To verify both client manifests, Codex UI metadata, and validator execution from outside the plugin working directory:

```bash
npm run check:clients
```

To exercise a real Codex marketplace add, plugin install, cache load, and installed validator bridge in an isolated `CODEX_HOME`:

```bash
npm run check:codex-install
```

Maintainers can additionally prove discovery and validator execution in a fresh authenticated task without exposing credentials:

```bash
CODEX_SMOKE_AUTH_FILE="$HOME/.codex/auth.json" npm run check:codex-install -- --forward-test
```

### Run the tests

```bash
npm test -- --run
```

220 tests across 11 files (earned-style validator rules, cliche-validator unit tests, strict context checks, date-aware timeline computations, installed-skill timeline CLI, sequence-level pain-angle validation, model config and provider adapters with mocked clients and API-key wiring, fixture-driven dry-run sequences, source-grounded craft evals, persona analyser, event scraper, end-to-end evals). No API key needed.

The repo also includes Claude showcase outputs:

```bash
npm run check:showcase
```

This deterministic check reads [`examples/claude-showcase/`](examples/claude-showcase/), re-runs `validate-artifact.mjs` on the positive case (which re-validates every touch with the current rules), and verifies cadence dates, strict no-invention output, and guardrail behavior for thin input, impossible cadence, and wrong-persona prompts. It does not call Claude, so it is safe for CI.

To validate pain-angle diversity for a full generated sequence:

```bash
node scripts/validate-sequence.mjs --sequence examples/claude-showcase/rich-positive-availability-unknown/sequencer-output.json
```

To validate a final generated JSON + markdown pair:

```bash
node scripts/validate-artifact.mjs \
  --sequence examples/claude-showcase/rich-positive-availability-unknown/sequencer-output.json \
  --final examples/claude-showcase/rich-positive-availability-unknown/final_sequence.md
```

To rerun the live Claude showcase locally:

```bash
npm run e2e:claude -- --case rich-positive-availability-unknown
```

Add `--update-fixtures` only when you intentionally want to refresh the checked-in showcase outputs after human review.

For broader local Claude coverage, run the matrix runner:

```bash
npm run e2e:claude:matrix -- --mode lite --max-cases 24 --command claude
npm run e2e:claude:matrix -- --mode validated --max-cases 5 --command claude
```

`lite` disables tools and verifies the skill blocks drafting when the validator cannot run. `validated` asks Claude to generate one touch per case, write `validated-touch.json`, and pass it back through `scripts/validate-touch.mjs`. Use `--command` for whatever local Claude command should be tested on your machine.
Run artifacts and rollups are written under `.tmp/claude-matrix-live/`.

For full installed-skill runs that generate both final files and then run the artifact validator:

```bash
npm run e2e:claude:full -- --command claude --max-cases 2
```

Use `--command` for the authenticated Claude Code command on your machine. Run artifacts and rollups are written under `.tmp/claude-full-sequence-live/`.

### Headless / batch generation (optional)

If you want to generate sequences outside an interactive client (CI, scheduled cron, batch backfill), `src/agents/sequencer.ts` exposes `generateSequence()` with a required `TouchGenerator`. Interactive use in Claude or Codex needs no separate model API key.

`src/llm` ships adapters for Claude and OpenAI. The SDKs are optional peer dependencies, so install only the one you use (`npm i @anthropic-ai/sdk` or `npm i openai`).

```ts
import { generateSequence } from './src/agents/sequencer.js';
import { createTouchGenerator, createTouchJudge } from './src/llm/index.js';

const out = await generateSequence(event, icp, params, createTouchGenerator(), {
  judge: createTouchJudge(), // optional small-model tone review
});
```

Every draft goes through the same `scripts/validate-touch.mjs` the installed skill uses, and failed drafts retry with the failing rules in the prompt. Models are configured in [`config/models.json`](config/models.json) and overridden with env. Each provider's key is read from the variable its `apiKeyEnv` names (`ANTHROPIC_API_KEY` or `OPENAI_API_KEY` by default) and passed to that SDK client. Keep keys in the environment, never in files.

| Setting | Env | Claude default | OpenAI default |
|---|---|---|---|
| Provider | `EVENT_OUTBOUND_PROVIDER` | `anthropic` | `openai` |
| Drafting model | `EVENT_OUTBOUND_DRAFT_MODEL` | `claude-sonnet-5-5` | `gpt-6.2-sol` |
| Judge model | `EVENT_OUTBOUND_JUDGE_MODEL` | `claude-haiku-5-5` | `gpt-6-luna` |
| Quality tier (`quality`) | either model env | `claude-opus-5-5` | `gpt-6.3-astra` |
| Effort | `EVENT_OUTBOUND_DRAFT_EFFORT`, `EVENT_OUTBOUND_JUDGE_EFFORT` | `medium`, `low` | `medium`, `low` |
| Models file | `EVENT_OUTBOUND_MODELS_CONFIG` | `config/models.json` | `config/models.json` |
| Server-side fallback | `EVENT_OUTBOUND_SERVER_SIDE_FALLBACK=0` turns it off | on for Sonnet and Opus | (none) |

Claude Sonnet and Opus requests turn on server-side refusal fallback (`fallbacks: "default"`); set `EVENT_OUTBOUND_SERVER_SIDE_FALLBACK=0` to turn it off. Sampling parameters such as `temperature` are not sent, since current Claude and OpenAI reasoning models reject them.

`npx tsx scripts/run-example.ts <example-dir> --rerun [--judge]` regenerates an example with the configured model. Without `--rerun` it re-renders `final_sequence.md` from the checked-in `sequencer-output.json` and needs no key. A touch that still fails after every retry, including one kept from an early attempt when later attempts error, carries `quality_flag: "rules_violated"`.

## Parameters

Full TypeScript types in `src/types/index.ts`. The short version:

| Input | Required fields | Notes |
|---|---|---|
| `EventContext` | `name`, `dates`, optional `startDate`, optional `endDate`, `location`, `agendaTitles` | Speaker + exhibitor lists improve specificity but are optional |
| `CompanyICP` | `industry`, `sizeRange`, `personas[]` | Optional `website`, `productSummary`, `proofPoints`, and `availableAssets` improve strict-mode output |
| `AttendeePersona` | `personaId`, `role`, `seniority`, `priorities[]`, `painPoints[]` | Optional `buyerJob`, `currentWorkaround`, `hiddenRisk`, `objections`, `proofPoints`, `availableAssets`, and `observedSignals` prevent generic copy |
| `SequenceParams` | `leadTimeWeeks` (1-8), `channels`, optional `touchCount`, optional `minGapDays`, optional `today`, optional `senderAttending`, optional `strictTruth`, `sendingIdentity` | 4 weeks and 4-day gaps are the default; strict truth is on unless set to `false` |

## Output shape

```ts
type SequencerOutput = {
  summary: {
    totalTouches: number;
    requestedTouchCount?: number;
    minGapDays?: number;
    validatorStatus: string;
    sequenceValidatorStatus: string;
  };
  event: {
    name: string;
    startDate: string;
    endDate?: string;
    location?: string;
  };
  sequencesByPersona: {
    [personaId: string]: {
      personaId: string;
      touches: OutreachTouch[];
      leadTimeWeeks: number;
      channels: ('email' | 'linkedin')[];
    };
  };
};
```

Each `OutreachTouch` carries `send_date`, `offset_days`, snake_case `pain_angle`, `checks`, and `validation_errors: []` so you can see exactly why it passed. Final sequence files are written only after validator-clean touches, sequence validation, and artifact validation. If a touch burns all three validation retries, the installed skill stops and reports the failed rule names for human review.

Strict mode adds `missingMergeFields`, `assetPromiseHits`, and `proofClaimHits` to the checks block so a reviewer can see whether Claude tried to invent a useful-sounding but unsourced claim.

Angle diversity adds `pain_angle` to every touch, plus `reusedPainAngleHits` and `painAngleBodyOverlap` in the checks block. A sequence only passes when `validate-sequence.mjs` sees one distinct pain angle per touch across all channels.

## Validation rules

The cliche blocklist in [`data/cold-outbound-rules.json`](data/cold-outbound-rules.json) defines ten categories totalling 195 phrases. Nine are hard-banned in skill output; one is soft-warned for human review.

<!-- scan:disable -->
| Category | Phrases | Representative examples |
|---|---:|---|
| `performative_empathy` | 11 | "stuck with me", "really resonated", "got me thinking" |
| `generic_compliments` | 7 | "amazing work", "love what you're doing", "curious to hear your thoughts" |
| `sales_speak_openers` | 21 | "hope this finds you well", "circling back", "touching base", "just checking in" |
| `manufactured_intimacy` | 8 | "in case it's helpful", "no pressure at all", "if it's of interest" |
| `marketing_buzzwords` | 32 | "leverage", "unlock", "transform", "seamless", "synergy", "drive growth" |
| `cold_email_overused` | 8 | "teardown" (as 1-pager), "playbook" (as marketing word), "blueprint", "north star", "table stakes", "low-hanging fruit", "double-click on", "do you have bandwidth" |
| `lazy_generalization_openers` | 51 | "Most teams...", "Most fintechs...", "Most VPs I talk to...", "Almost nobody...", "Nobody is...", "Everyone is...", "In our experience..." |
| `llm_transition_tics` | 20 | "Moreover,", "Furthermore,", "Additionally,", "It is worth noting that" |
| `gpt_vocabulary` | 29 | "delve", "tapestry", "navigate the landscape", "in today's fast-paced world" |
| `hedge_softener_warnings` | 8 | "I think", "perhaps", "it seems" (soft-warning, not auto-rejected) |
<!-- scan:enable -->

Sources cited inline in [`data/llm-cliche-blocklist.md`](data/llm-cliche-blocklist.md): Stanford CRFM evaluations of GPT-detected vocabulary, GPTZero linguistic markers, the Lavender Live transcript, the Gong / 30MPC / Outbound Squad 85M-email "Ultimate Cold Email Data Report", and the workspace voice canon.

## Why use this over alternatives

| You're considering... | Where it falls short for event outbound |
|---|---|
| **Apollo's built-in AI email writer** | Generic templates per persona; no event-specific context (agenda, speakers, exhibitor neighbours). No validator. |
| **A custom GPT or Claude prompt you wrote yourself** | Works, but every output passes through whatever LLM cliches the base model is trained on. No reproducibility, no per-touch quality flag. |
| **Hand-writing each sequence** | The hand-written sequence is the bar this skill is calibrated against. The skill exists so you can run that bar across 10 personas in one afternoon instead of one persona per week. |
| **A general-purpose copywriter or AE training course** | Buys you craft, not throughput. This skill encodes the craft into validation rules and applies them to every touch automatically. |

## Project layout

```
.
├── src/                    Sequencer agent, model adapters (src/llm), timeline, types
├── config/                 Model defaults for headless runs
├── data/                   Validator inputs: cliche blocklist, channel rules,
│                           cold-email benchmarks, craft canon
├── examples/               Worked examples (Black Hat, Money20/20, Singapore Fintech)
├── tests/                  Vitest unit + integration tests
├── evals/                  End-to-end output evaluations
├── scripts/                Run-example, scan-deliverables, install verification
├── marketplace/            Cover image (1200x630)
├── .claude-plugin/         Claude plugin descriptor
└── .codex-plugin/          Codex plugin descriptor
```

## License

MIT. See [`LICENSE`](LICENSE).

## Credits

**Teachers and sources we learned from:**

- **[Josh Braun](https://joshbraun.com)**, whose public writing on buyer-first cold outbound has been a compass. The validator's tone rules (no pitch-speak, "you" > "we", concrete offers over meeting-asks) echo principles he teaches openly.
- **Gong's "Ultimate Cold Email Data Report"**, 85M emails analysed, co-authored with [30MPC](https://30mpc.com) and [Outbound Squad](https://outboundsquad.com). The benchmark numbers we validate against (subject length impact, CTA-type reply-rate deltas, word-count sweet spots) come from this publicly-published research.
- **Stanford CRFM** and **GPTZero** for public research on GPT-detected vocabulary and linguistic markers, which seeded the LLM-cliche blocklist.
- **The Lavender Live transcript**, for one of the few public corpora of in-the-moment cold-email rewrites by working SDR managers.

This plugin does not redistribute any proprietary content. It encodes general craft principles from publicly-taught material and published research into validation rules that run at generation time.

---

<div align="center">

**[Visit the skill page on luminik.io →](https://www.luminik.io/tools/event-outbound/)**

Luminik is a product of [DataRavel Inc.](https://www.luminik.io) (Newark, DE).

</div>
