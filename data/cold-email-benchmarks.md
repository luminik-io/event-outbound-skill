# Cold Email Benchmarks from Gong / 30MPC / Outbound Squad Report

This document synthesizes key findings from the Gong / 30MPC / Outbound Squad data report on cold email performance. These benchmarks guide the event-outbound skill's email generation and validation processes. Where the skill's own rules in `data/cold-outbound-rules.json` are stricter or more specific, the rules file wins.

## Subject Line Rules
- **Length:** 1-6 words, at most 48 characters (`subject_rules` in `data/cold-outbound-rules.json`)
- **Case:** Lowercase-ish. The first word, acronyms, event-name words and anything after "@" may be capitalized. Title Case Every Word reads like a newsletter.
- **Focus:** Specific to their event or situation ("changeovers @ {{company}}"), never the seller's pitch
- **Empty Subjects:** Banned
- **No clickbait:** no "?", no "!", no urgency, no numbers-as-bait ("10x", "$", "%"). A plain number is fine.
- **No fake threads:** no "Re:" or "Fwd:" on a first touch
- **Buzzwords/Social Proof:** Banned. Avoid words like: AI, platform, leverage, synergy, solution, best-in-class, revolutionary, paradigm, game-changer, transform, unlock, supercharge, data, growth, scale, innovate, optimize, efficiency, ROI, metrics, strategy, ecosystem, empower, drive, cutting-edge, next-gen, future-proof, disrupt, seamless, dynamic, holistic, integrated, proactive, reactive, robust, scalable, streamlined, turnkey, value-added, vertical, horizontal, omnichannel, frictionless, low-hanging fruit, move the needle, deep dive, bandwidth, brainstorm, circle back, synergize, win-win, thought leadership, bleeding edge.

## Email Body Length Targets
- **Report benchmark:** 50-100 words, 3-4 sentences
- **Skill limits:** per touch type in `channel_length_rules` (a cold first touch is 30-110 words, at most 7 sentences; follow-ups are shorter)
- **Readable on a phone:** one thought per line, a blank line between lines, at most ~32 words per line and ~30 words per sentence (`readability_rules`)
- **Shape:** "{{first_name}}," on its own line, their situation and what it costs, something useful (an anonymous peer result, a short list, a heads-up or a real asset), an optional soft ask, then "- Name" on the last line

## Pronoun Ratio
- **Bias:** Majority "you/your" over "we/our"

## Call to Action (CTA) Type Ranking (with Reply Rate Deltas)
- **Make Offer:** +28% reply rate
- **Ask for Interest:** +7% reply rate
- **Ask for Problem:** -29% reply rate
- **Ask for Meeting:** -44% reply rate

The ask is optional. A note with no ask is allowed and is often best. If there is an ask, it is one soft question on the last line before the sign-off ("Worth a coffee there?"). No meeting grabs, time slots, "15 minutes", calls or calendar links.

## Banned Words and Phrases (Hard Filter)
- Sales-cliche fillers: "happy to", "excited to", "hope this finds you well", "hope this", "hope you", "just checking in", "circling back", "touching base", "wanted to reach out", "quick question", "at your convenience", "looking forward to hearing"
- Buzzword verbs/nouns: "revolutionary", "leverage", "synergy", "solution", "best-in-class", "paradigm", "game-changer", "transform", "unlock", "supercharge"
- Gating phrases (permission-based doctrine: attach or link the asset, never gate it): "want me to send", "want me to drop", "want me to meet", "yours to keep", "if it's of interest"
- Defensive throat-clearing: "not a pitch", "no pitch", "peer channel", "no strings", "no pressure"
- Template greetings and closings: "Hi", "Hey", "Hello", "Dear" openers; "Best regards", "Kind regards", "Thanks," and title blocks (see `greeting_rules` and `signoff_rules`)

## Exclamation Marks & Emoji
- **Exclamation Marks:** Zero
- **Emoji:** Zero

## Personalization Tier Ranking
1. Activity-based
2. Company
3. Individual
4. Industry
5. Baseline

---

**Attribution:** This document is a project reference based on findings from the Gong / 30MPC / Outbound Squad data report. The skill's generated output must never mention these sources by name.
