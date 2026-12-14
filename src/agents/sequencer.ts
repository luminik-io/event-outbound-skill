import {
  EventContext,
  CompanyICP,
  SequenceParams,
  SequencerOutput,
  OutreachSequence,
  OutreachTouch,
  AttendeePersona,
  CTAType,
  ValidationResult,
  ValidationError,
  TimelineTouchpoint,
  PainAngle,
  TouchChecks,
} from '../types/index.js';
import { getColdOutboundRules, ColdOutboundRules, canonicalTouchType } from '../lib/ruleService.js';
import { runTouchValidator } from '../lib/touchValidator.js';
import { generateTimeline } from '../lib/timeline.js';
import type { LLMTouch } from '../llm/schemas.js';
import type { TouchGenerator, TouchJudge } from '../llm/index.js';

export type { TouchGenerator, TouchJudge } from '../llm/index.js';
export type { LLMTouch } from '../llm/schemas.js';

function countWords(s: string): number {
  return s.split(/\s+/).filter((w) => w.length > 0).length;
}

// ---------------------------------------------------------------------------
// Pain-angle ledger: one distinct buyer problem per touch.
// ---------------------------------------------------------------------------

function wordsForLabel(text: string): string[] {
  const banned = new Set([
    'across',
    'after',
    'before',
    'being',
    'between',
    'current',
    'doing',
    'handling',
    'their',
    'there',
    'these',
    'those',
    'through',
    'using',
    'where',
    'which',
    'while',
    'without',
  ]);
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .match(/[a-z0-9]+(?:[-/][a-z0-9]+)*/g)
        ?.map((word) => word.replace(/[-/]/g, ''))
        .filter((word) => word.length >= 5 && !banned.has(word)) ?? [],
    ),
  );
}

function labelFromText(text: string, fallback: string): string {
  const words = wordsForLabel(text).slice(0, 4);
  return words.length > 0 ? words.join(' ') : fallback;
}

function pushUniqueAngle(angles: PainAngle[], candidate: PainAngle): void {
  const label = candidate.label.trim();
  if (!label) return;
  const normalized = label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (
    angles.some(
      (angle) =>
        angle.label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === normalized,
    )
  ) {
    return;
  }
  angles.push({ ...candidate, label });
}

function buildPainAngleLedger(persona: AttendeePersona, touchCount: number): PainAngle[] {
  const angles: PainAngle[] = [];
  for (const pain of persona.painPoints) {
    pushUniqueAngle(angles, {
      label: labelFromText(pain, `pain ${angles.length + 1}`),
      sourcePain: pain,
      mechanism: persona.currentWorkaround
        ? `Current workaround: ${persona.currentWorkaround}`
        : undefined,
      costOfInaction: persona.hiddenRisk,
    });
  }
  if (persona.hiddenRisk) {
    pushUniqueAngle(angles, {
      label: labelFromText(persona.hiddenRisk, 'hidden risk'),
      sourcePain: persona.hiddenRisk,
      mechanism: 'Cost of inaction / hidden risk',
      costOfInaction: persona.hiddenRisk,
    });
  }
  if (persona.currentWorkaround) {
    pushUniqueAngle(angles, {
      label: labelFromText(persona.currentWorkaround, 'workaround drag'),
      sourcePain: persona.currentWorkaround,
      mechanism: 'Current workaround',
      costOfInaction: persona.hiddenRisk,
    });
  }
  for (const priority of persona.priorities) {
    pushUniqueAngle(angles, {
      label: labelFromText(priority, `priority ${angles.length + 1}`),
      sourcePain: priority,
      mechanism: 'Priority pressure',
      costOfInaction: persona.hiddenRisk,
    });
  }
  for (const objection of persona.objections ?? []) {
    pushUniqueAngle(angles, {
      label: labelFromText(objection, `objection ${angles.length + 1}`),
      sourcePain: objection,
      mechanism: 'Silent buyer objection',
      costOfInaction: persona.hiddenRisk,
    });
  }
  while (angles.length < touchCount) {
    pushUniqueAngle(angles, {
      label: `angle ${angles.length + 1}`,
      sourcePain:
        persona.buyerJob ||
        persona.priorities[angles.length % Math.max(1, persona.priorities.length)] ||
        persona.role,
      mechanism: `Different dimension for touch ${angles.length + 1}`,
      costOfInaction: persona.hiddenRisk,
    });
  }
  return angles.slice(0, touchCount);
}

// ---------------------------------------------------------------------------
// Per-touch briefs
// ---------------------------------------------------------------------------

type TouchBrief = { label: string; instruction: string };

// emailOrdinal counts emails only, so the first email is briefed as a first
// touch even when a LinkedIn note went out before it.
function touchBrief(touchpoint: TimelineTouchpoint, emailOrdinal: number): TouchBrief {
  const { channel, offset_days } = touchpoint;
  if (channel === 'linkedin' && offset_days <= -14) {
    return {
      label: 'linkedin_connect',
      instruction:
        'LinkedIn connection note. Max 200 characters. "{{first_name}}," then one line about their situation or the event that shows you know their work. No subject. "Open to connecting?" is fine; so is no ask.',
    };
  }
  if (channel === 'linkedin' && offset_days < 0) {
    return {
      label: 'linkedin_nudge',
      instruction:
        'Pre-event LinkedIn note. 12-60 words on 2-3 short lines. A heads-up they can use: something on the agenda that touches their problem, or a peer result. One soft ask or none.',
    };
  }
  if (channel === 'linkedin' && offset_days === 0) {
    return {
      label: 'linkedin_day_of',
      instruction:
        'Day-of LinkedIn note. 12-60 words on 2-3 short lines, readable between sessions. Do not invent where the sender is. Soft ask only if the sender is attending, otherwise no ask.',
    };
  }
  if (channel === 'linkedin' && offset_days > 0) {
    return {
      label: 'linkedin_followup',
      instruction:
        'Post-event LinkedIn note. 20-90 words on short lines. Lead with something useful from or about the event for their problem. No "hope the event went well". One soft ask or none.',
    };
  }
  if (channel === 'email' && offset_days < 0) {
    if (emailOrdinal === 1) {
      return {
        label: 'email_cold',
        instruction:
          'First email. 30-110 words of content on 3-5 short lines. Line 1: their situation in their words (a supplied signal, or a plain situation trigger) and what it costs them. Then something useful that stands on its own: an anonymous peer result from the proof points, a short list, or an attached asset if one is supplied. End with one soft ask ("Worth a ...?") or no ask.',
      };
    }
    if (emailOrdinal === 2) {
      return {
        label: 'email_followup_2',
        instruction:
          'Second email. 20-90 words on short lines. A fresh angle and a fresh useful thing. Do not mention earlier emails. One soft ask or none.',
      };
    }
    return {
      label: 'email_followup_3plus',
      instruction:
        'Later email. 15-70 words on 2-4 short lines. A heads-up, a short list, or one useful observation. No re-pitch, no "following up". A no-ask note is often best here.',
    };
  }
  if (channel === 'email' && offset_days === 0) {
    return {
      label: 'email_day_of',
      instruction:
        'Day-of email. 15-70 words on short lines. One useful heads-up for the day. Do not invent a session, location or attendee behaviour. No ask unless the sender is attending.',
    };
  }
  return {
    label: 'email_post_event',
    instruction:
      'Post-event email. 20-90 words on short lines. Lead with something useful from the event for their problem, written in past tense. No "hope the event was productive". One soft ask or none.',
  };
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

export const GOLD_EXAMPLE = `Subject: Changeovers @ Halden Foods

Rafael,

Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.

A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.

Their two-page changeover checklist is attached.

We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?

- Megan`;

export function buildSystemPrompt(jb: ColdOutboundRules): string {
  const lengthTable = Object.entries(jb.channel_length_rules)
    .map(([k, v]) => {
      const parts: string[] = [];
      if (v.min_words !== undefined || v.max_words !== undefined) {
        parts.push(`${v.min_words ?? '?'}-${v.max_words ?? '?'} words`);
      }
      if (v.max_chars !== undefined) parts.push(`max ${v.max_chars} chars`);
      return `  ${k}: ${parts.join(', ')}`;
    })
    .join('\n');

  return `You write B2B event outreach that reads like a note from a helpful member of the reader's own team.
It is earned and contextual: it starts from their situation, gives them something useful that stands on its own,
and asks for very little. Never lazy, pushy, or meeting-grabbing.

The gold example. Match its shape, length and tone, in your own words:

${GOLD_EXAMPLE}

Why it works: line one shows you know what their team is dealing with and what it costs. The peer result is
anonymous and concrete. The checklist is useful even if they never reply. The ask is one short, soft line,
and it is earned by everything above it.

How to write each touch:
- Open with "{{first_name}}," on its own line. No "Hi", "Hey", "Hello", "Dear".
- Write about their world: what their team said or is dealing with, what it costs (hiring, spend, delays).
  Never about a product feature, never about the sender.
- Only quote something they said or did if it is in the supplied observed signals. Otherwise use a plain,
  honest situation trigger. Never invent a trigger.
- Give one useful thing: an anonymous peer result from the supplied proof points ("a fintech team at
  Money20/20 last year"), a short list, a heads-up, or an asset that was actually supplied. Never name a
  customer. Never invent a number, a peer, or an asset.
- Short lines: one thought per line, a blank line between lines, plain sentences of under 30 words.
  It has to read well on a phone. No walls of text.
- The ask is optional. If you ask, ask once, on the last line before the sign-off, as a soft "Worth a ...?"
  question. A note with no ask at all is often the strongest. No time slots, no "15 minutes", no calls,
  no calendar links, no stacked questions, no forced provocative question.
- Only suggest meeting at the event when the sender is confirmed to be attending.
- Sign off with "- " and the sender's first name on the last line. No "Best regards", no title, no company.
- Subject: short (1-6 words), lowercase-ish, specific to their event or situation, e.g.
  "changeovers @ {{company}}" or "fraud sign-off @ {{company}}". No "Re:", no question marks, no urgency.
- Use {{first_name}} for the reader and {{company}} for their company (subject or body). Never hard-code them.
- No em dashes, no exclamation marks, no emoji. No "X, not Y" contrast tags. No buzzwords
  (leverage, unlock, seamless, robust, game-changer). No "hope this finds you well", "circling back",
  "just checking in". No "should I send" or "want me to send": attach or link the useful thing.
- One problem per touch. Each touch in a sequence uses a different pain angle.

Length per touch type (content words, excluding the opener and sign-off):
${lengthTable}

Return JSON with subject (empty string for LinkedIn), body, cta_type (make_offer, ask_for_interest, or none),
and pain_angle {label, sourcePain, mechanism, costOfInaction}. The body includes the opener and sign-off lines.`;
}

function listOrNone(values: string[] | undefined): string {
  const items = (values ?? []).filter(Boolean);
  return items.length > 0 ? items.map((v) => `- ${v}`).join('\n') : '- none supplied';
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function buildUserPrompt(
  eventContext: EventContext,
  companyIcp: CompanyICP,
  persona: AttendeePersona,
  sequenceParams: SequenceParams,
  touchpoint: TimelineTouchpoint,
  brief: TouchBrief,
  previousErrors: ValidationError[],
  assignedPainAngle: PainAngle,
  usedPainAngles: PainAngle[],
): string {
  const retryNote = previousErrors.length
    ? `\n\nThe previous draft failed these checks. Fix every one:\n${previousErrors
        .map((e) => `- ${e.rule}: ${e.message}`)
        .join('\n')}`
    : '';
  const proof = [...(companyIcp.proofPoints ?? []), ...(persona.proofPoints ?? [])];
  const assets = [...(companyIcp.availableAssets ?? []), ...(persona.availableAssets ?? [])];
  const attending = sequenceParams.senderAttending === true;
  return `Event: ${eventContext.name} (${eventContext.dates}, ${eventContext.location}).
Agenda: ${eventContext.agendaTitles.slice(0, 6).join('; ') || 'not supplied'}.

Reader: ${persona.role} (${persona.seniority}).
Their job right now: ${persona.buyerJob ?? 'not supplied'}.
How they handle it today: ${persona.currentWorkaround ?? 'not supplied'}.
What it costs them: ${persona.hiddenRisk ?? 'not supplied'}.
Priorities: ${persona.priorities.join('; ')}.
Pain points in their words: ${persona.painPoints.join('; ')}.

Observed signals you may quote (nothing else):
${listOrNone(persona.observedSignals)}

Peer proof you may use, anonymised (nothing else):
${listOrNone(proof)}

Assets you may attach or link (nothing else):
${listOrNone(assets)}

Sender: ${firstName(sequenceParams.sendingIdentity.name)} at ${sequenceParams.sendingIdentity.company}. Sign off "- ${firstName(sequenceParams.sendingIdentity.name)}".
Sender attending the event: ${attending ? 'yes, one meetup line is allowed in the sequence' : 'unknown, so no meetup or coffee line'}.

Touch ${touchpoint.touch_slot}: ${touchpoint.channel}, ${touchpoint.offset_days} days from the event (${brief.label}).
${brief.instruction}

Pain angle for this touch: ${JSON.stringify(assignedPainAngle)}.
Angles already used: ${usedPainAngles.length > 0 ? usedPainAngles.map((a) => a.label).join('; ') : 'none'}.${retryNote}`;
}

// ---------------------------------------------------------------------------
// Validation: every path goes through scripts/validate-touch.mjs.
// ---------------------------------------------------------------------------

export type ExternalTouchInput = {
  subject: string;
  body: string;
  cta_type: CTAType;
  channel: 'email' | 'linkedin';
  touch_type: string;
  strictTruth?: boolean;
  apolloMergeFieldsRequired?: boolean;
  availableAssets?: string[];
  proofPoints?: string[];
  observedSignals?: string[];
  senderAttending?: boolean;
  strictAngleDiversity?: boolean;
  painAngle?: PainAngle;
  usedPainAngles?: PainAngle[];
};

function validateTouch(
  touch: ExternalTouchInput,
  eventContext: EventContext,
  persona: AttendeePersona,
): { result: ValidationResult; checks: TouchChecks } {
  const out = runTouchValidator({
    ...touch,
    eventName: eventContext.name,
    eventLocation: eventContext.location,
    personaPriorities: persona.priorities,
    personaPainPoints: persona.painPoints,
  });
  return { result: { isValid: out.isValid, errors: out.errors }, checks: out.checks };
}

export async function validateTouchExternal(
  touch: ExternalTouchInput,
  eventContext: EventContext,
  persona: AttendeePersona,
): Promise<{ result: ValidationResult; checks: TouchChecks }> {
  return validateTouch(touch, eventContext, persona);
}

// ---------------------------------------------------------------------------
// Main entry point.
// ---------------------------------------------------------------------------

export type GenerateSequenceOptions = {
  // Optional small-model tone check after the deterministic validator passes.
  judge?: TouchJudge;
  maxAttempts?: number;
};

export async function generateSequence(
  eventContext: EventContext,
  companyIcp: CompanyICP,
  sequenceParams: SequenceParams,
  touchGenerator?: TouchGenerator,
  options: GenerateSequenceOptions = {},
): Promise<SequencerOutput> {
  if (!touchGenerator) {
    throw new Error(
      'generateSequence() needs a TouchGenerator. Use createTouchGenerator() from src/llm for Claude or OpenAI, or inject your own. The installed skill uses the active Claude or Codex session and needs no API key.',
    );
  }
  const jbRules = await getColdOutboundRules();
  const systemPrompt = buildSystemPrompt(jbRules);
  const sequencesByPersona: { [personaId: string]: OutreachSequence } = {};
  const maxAttempts = options.maxAttempts ?? 3;
  const strictTruth = sequenceParams.strictTruth !== false;

  if (!companyIcp.personas || companyIcp.personas.length === 0) {
    console.warn('No personas in CompanyICP; returning empty output.');
    return { sequencesByPersona: {} };
  }

  for (const persona of companyIcp.personas) {
    const outreachSequence: OutreachSequence = {
      personaId: persona.personaId,
      touches: [],
      leadTimeWeeks: sequenceParams.leadTimeWeeks,
      channels: sequenceParams.channels,
      touchCount: sequenceParams.touchCount,
      minGapDays: sequenceParams.minGapDays ?? 4,
      today: sequenceParams.today,
    };

    const timeline = generateTimeline(sequenceParams.leadTimeWeeks, sequenceParams.channels, {
      touchCount: sequenceParams.touchCount,
      minGapDays: sequenceParams.minGapDays,
      today: sequenceParams.today,
      eventStartDate: eventContext.startDate,
      eventDates: eventContext.dates,
      includeDayOf: sequenceParams.includeDayOf,
      includePostEvent: sequenceParams.includePostEvent,
      preEventOnly: sequenceParams.preEventOnly,
    });
    const painAngleLedger = buildPainAngleLedger(persona, timeline.length);
    const usedPainAngles: PainAngle[] = [];
    const proofPoints = [...(companyIcp.proofPoints ?? []), ...(persona.proofPoints ?? [])];
    const availableAssets = [
      ...(companyIcp.availableAssets ?? []),
      ...(persona.availableAssets ?? []),
    ];

    let emailOrdinal = 0;
    for (let index = 0; index < timeline.length; index++) {
      const touchpoint = timeline[index];
      if (touchpoint.channel === 'email') emailOrdinal += 1;
      const brief = touchBrief(touchpoint, emailOrdinal);
      const touchTypeKey = canonicalTouchType(brief.label);
      const assignedPainAngle = painAngleLedger[index];
      let previousErrors: ValidationError[] = [];
      let finalTouch: OutreachTouch | null = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const userPrompt = buildUserPrompt(
          eventContext,
          companyIcp,
          persona,
          sequenceParams,
          touchpoint,
          brief,
          previousErrors,
          assignedPainAngle,
          usedPainAngles,
        );

        let llmTouch: LLMTouch;
        try {
          llmTouch = await touchGenerator({
            system: systemPrompt,
            user: userPrompt,
            attempt,
            temperature: 0.6 + (attempt - 1) * 0.2,
          });
        } catch (err) {
          console.error(`Generation failed for ${brief.label} attempt ${attempt}:`, err);
          previousErrors = [
            { rule: 'llmError', message: err instanceof Error ? err.message : String(err) },
          ];
          continue;
        }

        const painAngle = llmTouch.pain_angle ?? assignedPainAngle;
        const { result: vr, checks } = validateTouch(
          {
            subject: llmTouch.subject,
            body: llmTouch.body,
            cta_type: llmTouch.cta_type,
            channel: touchpoint.channel,
            touch_type: touchTypeKey,
            strictTruth,
            availableAssets,
            proofPoints,
            observedSignals: persona.observedSignals,
            senderAttending: sequenceParams.senderAttending === true,
            strictAngleDiversity: true,
            painAngle,
            usedPainAngles,
          },
          eventContext,
          persona,
        );

        const builtTouch: OutreachTouch = {
          send_at_offset_days: touchpoint.offset_days,
          channel: touchpoint.channel,
          touch_type: brief.label,
          subject: llmTouch.subject,
          body: llmTouch.body,
          pain_angle: painAngle,
          word_count: countWords(llmTouch.body),
          cta_type: llmTouch.cta_type,
          checks,
          validation_errors: vr.errors.length > 0 ? vr.errors : undefined,
        };

        let errors = vr.errors;
        if (vr.isValid && options.judge) {
          try {
            const verdict = await options.judge({
              touch: builtTouch,
              context: `${eventContext.name}; reader: ${persona.role}; angle: ${painAngle.label}`,
            });
            builtTouch.judge = verdict;
            if (!verdict.pass) {
              errors = [
                {
                  rule: 'judge',
                  message: `Tone review (score ${verdict.score}/5): ${verdict.reasons.join('; ')}`,
                },
              ];
              builtTouch.validation_errors = errors;
            }
          } catch (err) {
            console.warn(`Judge failed for ${brief.label}; keeping validator result:`, err);
          }
        }

        finalTouch = builtTouch;
        if (errors.length === 0) break;

        previousErrors = errors;
        console.warn(
          `Validation failed for ${brief.label} (attempt ${attempt}):`,
          errors.map((e) => e.rule).join(', '),
        );
      }

      // Flag after the loop so a failed draft kept from an early attempt is
      // still flagged when later attempts throw instead of returning copy.
      if (finalTouch?.validation_errors?.length) finalTouch.quality_flag = 'rules_violated';

      if (finalTouch) {
        outreachSequence.touches.push(finalTouch);
        if (finalTouch.pain_angle) usedPainAngles.push(finalTouch.pain_angle);
      }
    }

    sequencesByPersona[persona.personaId] = outreachSequence;
  }

  return { sequencesByPersona };
}
