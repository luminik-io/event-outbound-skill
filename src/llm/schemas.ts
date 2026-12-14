import type { CTAType, JudgeVerdict, PainAngle } from '../types/index.js';

// Shape every touch generator returns. Validated again after parsing because
// structured outputs constrain shape, not copy quality.
export type LLMTouch = {
  subject: string;
  body: string;
  cta_type: CTAType;
  pain_angle?: PainAngle;
};

export const TOUCH_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['subject', 'body', 'cta_type', 'pain_angle'],
  properties: {
    subject: { type: 'string' },
    body: { type: 'string' },
    cta_type: { type: 'string', enum: ['make_offer', 'ask_for_interest', 'none'] },
    pain_angle: {
      type: 'object',
      additionalProperties: false,
      required: ['label', 'sourcePain', 'mechanism', 'costOfInaction'],
      properties: {
        label: { type: 'string' },
        sourcePain: { type: 'string' },
        mechanism: { type: 'string' },
        costOfInaction: { type: 'string' },
      },
    },
  },
} as const;

export const JUDGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['pass', 'score', 'reasons'],
  properties: {
    pass: { type: 'boolean' },
    score: { type: 'integer' },
    reasons: { type: 'array', items: { type: 'string' } },
  },
} as const;

const CTA_VALUES = new Set(['make_offer', 'ask_for_interest', 'none']);

export function parseTouch(text: string): LLMTouch {
  const value = JSON.parse(text) as Partial<LLMTouch>;
  if (typeof value.subject !== 'string' || typeof value.body !== 'string') {
    throw new Error('model output is missing subject or body');
  }
  const cta = CTA_VALUES.has(String(value.cta_type)) ? (value.cta_type as CTAType) : 'none';
  return { subject: value.subject, body: value.body, cta_type: cta, pain_angle: value.pain_angle };
}

// Matches the judge prompt: pass only when score >= 4.
export const JUDGE_MIN_PASS_SCORE = 4;

export function parseVerdict(text: string, model?: string): JudgeVerdict {
  const value = JSON.parse(text) as Partial<JudgeVerdict>;
  const raw = Number(value.score ?? 0);
  const score = Number.isFinite(raw) ? Math.max(0, Math.min(5, raw)) : 0;
  return {
    // Structured output fixes the field types, not how they relate, so a
    // "pass" with a low score is treated as a fail.
    pass: value.pass === true && score >= JUDGE_MIN_PASS_SCORE,
    score,
    reasons: Array.isArray(value.reasons) ? value.reasons.map(String) : [],
    model,
  };
}

export const JUDGE_SYSTEM_PROMPT = `You review one B2B event outreach draft before a human sees it.
The bar is the gold example below: earned, contextual, specific, short lines, about the reader's world,
a useful thing that stands on its own, one soft ask or no ask, signed "- Name".

Gold example:
Subject: Changeovers @ Halden Foods
Rafael,
Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.
A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.
Their two-page changeover checklist is attached.
We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?
- Megan

Fail the draft if any of these is true:
- It is about the sender or a product feature rather than the reader's situation.
- It is pushy: grabs for a meeting, names a time slot, stacks questions, or leans on urgency.
- It forces a provocative question the reader did not need.
- It reads like a template or an AI: vague, generic, padded, clever-for-its-own-sake, or "X, not Y" contrast tags.
- It gives nothing useful that stands on its own (an observation, a peer result, a list, a heads-up).
- It names a customer, or states specifics that sound invented.

Score 0-5 (5 = as good as the gold example). pass is true only when score >= 4 and nothing above applies.
Give short, concrete reasons a writer can act on. Return JSON only.`;
