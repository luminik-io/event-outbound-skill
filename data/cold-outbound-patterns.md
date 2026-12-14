---
title: Cold-Outbound Distilled Patterns
attribution: "Project reference for building the event-outbound skill. Encodes generic cold-outbound craft principles as pattern shapes. Not for citation in generated skill output."
---

# Cold-Outbound Distilled Patterns

This document is a project reference for building the event-outbound skill, distilling recurring pattern shapes used in high-quality B2B cold outbound. The generated skill output never cites this document. All content is abstracted to pattern shapes and descriptions, not verbatim copies.

## Target Shape

Every touch should read like a short, earned note from a helpful member of the reader's own team. This gold example is the reference:

```
Subject: Changeovers @ Halden Foods

Rafael,

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan
```

### Example Shapes:

*   **Opener:** "{{first_name}}," on its own line. No Hi, Hey, Hello or Dear.
*   **Their situation first:** what they said, posted or are doing, and what it costs them (hiring, spend, delays).
*   **Something useful that stands on its own:** an anonymous peer result, a short list, a heads-up, or a real supplied asset that is attached or linked.
*   **Ask is optional:** one soft question on the last line before the sign-off, or no ask at all.
*   **Sign-off:** "- Name" on the last line. No closing phrase, title block or company line.
*   **Phone-readable:** one thought per line, a blank line between lines, at most ~32 words per line and ~30 words per sentence.

## Openers

Strong first lines are about the reader. They quote or restate a real signal (a webinar remark, a post, an open role, an event session) and name what it costs. They never open on the sender, the product, or a category-wide claim.

### Example Shapes:

*   **Their words:** Restating something they or their team said in public (e.g., "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes.").
*   **Their hiring:** Naming an open role and the work behind it (e.g., "Your fraud team posted two analyst roles last month, both for manual chargeback review.").
*   **Their event:** Tying a session or panel to their own problem (e.g., "The SCA exceptions panel this afternoon covers the three-queue problem from your post.").
*   **Perspective Shift:** Presenting a familiar situation from a new angle to highlight a hidden cost (e.g., what a weekend shift costs compared to faster changeovers).

In strict mode, any quoted or observed trigger needs a supplied `observedSignals` entry of the same kind (a webinar claim needs a webinar signal, a hiring claim needs a job listing) that shares its specifics. Never invent the trigger.

## Objection Handlers / Framing

Strong outbound pre-empts objections and frames the conversation from the buyer’s perspective, often by "poking the bear" to surface a cost they have not fully counted rather than directly countering.

### Example Shapes:

*   **Customer-Centric Framing:** Acknowledging that the product/service isn’t for everyone, focusing on ideal buyers.
*   **Name the Cost (Poke the Bear):** Stating the cost of the status quo plainly, in their numbers, without being prescriptive or pushy (e.g., "and you're adding a weekend shift to keep up").
*   **Inline Objection Handler:** A short clause that answers the likely "we already tried that" (e.g., "without the extra shift", "without new hires").
*   **Shifting Focus from Outcome to Process:** Detaching from the immediate sales outcome to foster genuine curiosity and understanding.
*   **Labeling Emotions/Concerns:** Articulating the prospect’s potential unspoken hesitations (e.g., "Feels like you have some concerns.") to encourage openness.
*   **Pre-emptive Qualification:** Clearly stating potential reasons for misalignment upfront to filter out bad fits respectfully (e.g., the "4 reasons why I might not be a fit" email).

## Mid-Sequence Nudges / Follow-ups

Nudges are low-pressure, specific, and bring one new useful thing, rather than generic status-poke messages. Each one uses a different pain angle from earlier touches.

### Example Shapes:

*   **Value-Add Nudge:** Providing a new piece of relevant information or insight without demanding a response (e.g., "Disputes under 25 euros were most of the volume and almost none of the losses.").
*   **Reference to Shared Context:** Referencing a previous interaction, event, or shared experience to maintain relevance.
*   **Heads-up:** A short note about something coming up that affects them (a session, a deadline, a change in the market).
*   **Direct useful next step:** Attach or link the useful thing. A soft question about whether it maps to their work is optional.

## Buyer-Controlled Selling Phrases

This approach keeps the prospect in control without adding fake friction. If a useful asset is part of the touch, include it directly instead of asking permission to send it.

### Example Shapes:

*   **"Not sure if you’ve run into this..."**: Introducing a common problem as a shared observation, inviting the prospect to confirm or deny its relevance to them.
*   **"You’re probably familiar with..."**: Presupposing some knowledge on the prospect’s part, making the interaction feel less like a pitch and more like a peer conversation.
*   **"I included the closest-lot link below."**: A low-friction offer that provides immediate value without asking for a meeting.
*   **"Their two-page changeover checklist is attached."**: The asset is simply there. In strict mode it must come from `availableAssets`.

## What Prompted the Outreach Lines

These lines clearly and concisely state the specific, concrete reason for the outreach, making it feel targeted and relevant to the recipient.

### Example Shapes:

*   **Event-Specific Reference:** "Looks like you’re catching Khrunben in Miami on the 23rd." Directly ties the outreach to a verifiable event or activity of the prospect.
*   **Activity-Based Reference:** Mentioning a recent LinkedIn post, comment, or article the prospect engaged with.
*   **Shared Attendance:** "We'll both be at Northgate Packaging Expo on the 12th." Only when the sender is attending (`senderAttending: true` in strict mode).

## Tonal Rules to Avoid

Strong outbound uses a direct, humble, and value-focused tone, actively avoiding common salesy clichés and high-pressure language.

### Example Shapes:

*   **No Pushy Language:** Avoid phrases that push, convince, or beg; keep a relaxed, curious approach. No meeting grabs, time slots, "15 minutes", calls, calendar links or stacked questions.
*   **Absence of Superlatives/Hype:** Skip exaggerated language. See `data/cold-email-benchmarks.json` `buzzwords_banned` for the canonical list.
*   **Zero Emoji/Exclamation Marks:** Professional, understated tone. Let substance carry the message.
*   **Avoiding Salesy Fillers:** Skip the standard empty-phrase set. The canonical blocklist lives in `data/cold-email-benchmarks.json` under `banned_words_and_phrases`.
*   **No Named Customers:** Peer proof stays anonymous ("a fintech team at Money20/20 last year", "a snack maker in Ohio") and comes from supplied proof points. Never present an invented specific as a fact.
*   **No Template Greetings or Closings:** No "Hi {{first_name}}", no "Best regards", no title block.

## CTAs / Closes

The ask is optional. Pure-value notes with no ask are allowed and often best. When there is an ask, it is one soft question on the last line before the sign-off.

### Example Shapes:

*   **Value-First Offer:** Giving something useful to the prospect even if they don’t reply (e.g., an attached checklist or a linked rule set).
*   **Soft Interest Check:** "Worth a look?", "Worth a read?", "Worth a look before you fill the roles?"
*   **Earned Event Ask:** "Worth a coffee there?" after a line that says the sender will be at the same event.
*   **No Ask:** End on the useful thing, then "- Name".
