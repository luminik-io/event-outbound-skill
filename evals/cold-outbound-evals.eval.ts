/**
 * Canonical earned-outreach evals.
 *
 * Two layers:
 *   1. Validator-only evals: every canonical FAIL example must trip at least
 *      one rule, and every canonical PASS example must pass the strict
 *      validator once its own sources (context) are supplied. No LLM needed.
 *   2. External-judge evals: a pluggable TouchJudge scores each PASS against
 *      the gold example. Skipped unless a judge is injected; createTouchJudge()
 *      in src/llm builds one from config/models.json.
 *
 * Run: `npx vitest run evals/`
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { validateTouchExternal } from '../src/agents/sequencer.js';
import type { CTAType, EventContext, AttendeePersona } from '../src/types/index.js';

// ---------------------------------------------------------------------------
// Canonical examples loader
// ---------------------------------------------------------------------------

type ExampleContext = {
  eventName?: string;
  priorities?: string[];
  painPoints?: string[];
  proofPoints?: string[];
  availableAssets?: string[];
  observedSignals?: string[];
  senderAttending?: boolean;
};

type CanonicalTouch = {
  id: string;
  channel: 'email' | 'linkedin';
  touch_type: string;
  cta_type?: CTAType;
  subject: string;
  body: string;
  source: string;
  annotation?: string;
  context?: ExampleContext;
  expected_failures?: string[];
};

type CanonicalExamples = {
  pass_examples: CanonicalTouch[];
  fail_examples: CanonicalTouch[];
};

const examples: CanonicalExamples = JSON.parse(
  readFileSync(
    join(process.cwd(), 'data', 'cold-outbound-canonical-examples.json'),
    'utf-8',
  ),
);

// ---------------------------------------------------------------------------
// Fixtures. Pass examples bring their own context; fail examples use these.
// ---------------------------------------------------------------------------

const FIXTURE_EVENT: EventContext = {
  name: 'Conference 2026',
  dates: 'May 1-3, 2026',
  location: 'San Francisco, CA',
  agendaTitles: ['cold email deliverability', 'commission ops', 'subscription management', 'identity verification'],
  speakers: [],
  exhibitorList: [],
};

const FIXTURE_PERSONA: AttendeePersona = {
  personaId: 'fixture',
  role: 'VP Sales',
  seniority: 'executive',
  priorities: ['cold email deliverability', 'subscriptions', 'sdrs hiring', 'commissions', 'cord-cutters'],
  painPoints: [
    'spam folder placement',
    'overpaying subscriptions',
    'florida tax law',
    'commission errors',
    'mfa rollout',
    'identity verification',
    'self-employed',
    'soc2 compliance',
    'sdrs cold calling',
  ],
  exampleTitles: ['VP of Sales'],
};

function contextFor(ex: CanonicalTouch): { event: EventContext; persona: AttendeePersona } {
  const c = ex.context ?? {};
  return {
    event: { ...FIXTURE_EVENT, name: c.eventName ?? FIXTURE_EVENT.name },
    persona: {
      ...FIXTURE_PERSONA,
      priorities: c.priorities ?? FIXTURE_PERSONA.priorities,
      painPoints: c.painPoints ?? FIXTURE_PERSONA.painPoints,
    },
  };
}

async function validateStrict(ex: CanonicalTouch) {
  const c = ex.context ?? {};
  const { event, persona } = contextFor(ex);
  return validateTouchExternal(
    {
      subject: ex.subject,
      body: ex.body,
      cta_type: ex.cta_type ?? ('ask_for_interest' as CTAType),
      channel: ex.channel,
      touch_type: ex.touch_type,
      strictTruth: true,
      apolloMergeFieldsRequired: true,
      proofPoints: c.proofPoints,
      availableAssets: c.availableAssets,
      observedSignals: c.observedSignals,
      senderAttending: c.senderAttending,
    },
    event,
    persona,
  );
}

const contentLines = (body: string) =>
  body
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line && line !== '{{first_name}},' && !/^-\s?\S+$/.test(line));

// ---------------------------------------------------------------------------
// Pluggable LLM judge (so tests can mock with golden answers).
// ---------------------------------------------------------------------------

export type EvalJudgeVerdict = {
  pass: boolean;
  score: number; // 0-5
  reasoning: string;
};

export type EvalTouchJudge = (args: {
  touch: CanonicalTouch;
  criterion: string;
  rubric: string;
}) => Promise<EvalJudgeVerdict>;

export function makeExternalJudge(judge?: EvalTouchJudge): EvalTouchJudge {
  if (!judge) {
    throw new Error(
      'No eval judge is bundled with the public skill. Inject one, for example built from createTouchJudge() in src/llm.',
    );
  }
  return judge;
}

const judgeAvailable = false;
const gold = examples.pass_examples.find((e) => e.id === 'halden_cold_first_touch')!;

// ---------------------------------------------------------------------------
// Eval 1: earned-outreach shape (LLM judge)
// ---------------------------------------------------------------------------

describe('Eval 1: earned-outreach shape', () => {
  it.skipIf(!judgeAvailable)(
    'every PASS email scores >=3 on each part of the gold shape',
    async () => {
      const judge = makeExternalJudge();
      const rubrics: Record<string, string> = {
        Situation: 'Opens with their situation in their words or a plain, true trigger, and what it costs them.',
        Useful: 'Gives something useful that stands on its own: an anonymous peer result, a list, a heads-up, or a real asset.',
        Ask: 'One soft ask on the last line ("Worth a ...?") or no ask at all. Never a meeting grab or time slot.',
        Voice: 'Short lines, plain words, signed "- Name". Reads like a helpful member of their own team.',
      };
      for (const ex of examples.pass_examples.filter((e) => e.channel === 'email')) {
        for (const [criterion, rubric] of Object.entries(rubrics)) {
          const v = await judge({ touch: ex, criterion, rubric });
          expect(v.score, `${ex.id} ${criterion}: ${v.reasoning}`).toBeGreaterThanOrEqual(3);
        }
      }
    },
    300_000,
  );
});

// ---------------------------------------------------------------------------
// Eval 2: trigger and problem belong together (LLM judge)
// ---------------------------------------------------------------------------

describe('Eval 2: trigger coherence', () => {
  it.skipIf(!judgeAvailable)(
    'irrelevant_trigger fails: the trigger has nothing to do with the problem',
    async () => {
      const judge = makeExternalJudge();
      const irrelevantTrigger = examples.fail_examples.find(
        (e) => e.id === 'irrelevant_trigger',
      )!;
      const v = await judge({
        touch: irrelevantTrigger,
        criterion: 'Does the opening observation lead naturally to the problem raised?',
        rubric: 'PASS only if the trigger is about the same work as the problem. Florida State + cold-email deliverability = FAIL.',
      });
      expect(v.pass, `irrelevant_trigger should fail: ${v.reasoning}`).toBe(false);
    },
    120_000,
  );
});

// ---------------------------------------------------------------------------
// Eval 3: no leading questions (validator + LLM judge)
// ---------------------------------------------------------------------------

describe('Eval 3: no leading questions', () => {
  it('leading_question_yesno trips the validator; no PASS example asks a leading question', async () => {
    const leading = examples.fail_examples.find((e) => e.id === 'leading_question_yesno')!;
    const { result } = await validateTouchExternal(
      {
        subject: leading.subject,
        body: leading.body,
        cta_type: 'ask_for_interest' as CTAType,
        channel: leading.channel,
        touch_type: leading.touch_type,
      },
      FIXTURE_EVENT,
      FIXTURE_PERSONA,
    );
    expect(result.errors.map((e) => e.rule)).toContain('leadingQuestion');
    const leadingRegex = /\b(would you (agree|be interested)|if (i|we) could|wouldn'?t you|don'?t you think)\b/i;
    for (const ex of examples.pass_examples) {
      expect(leadingRegex.test(ex.body), `${ex.id} should not lead the reader`).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
// Eval 4: voice against the gold example (LLM judge)
// ---------------------------------------------------------------------------

describe('Eval 4: voice against the gold example', () => {
  it.skipIf(!judgeAvailable)(
    'each PASS scores >=3 for reading like the gold example',
    async () => {
      const judge = makeExternalJudge();
      for (const ex of examples.pass_examples) {
        const v = await judge({
          touch: ex,
          criterion: 'Does this read like the gold example: earned, contextual, non-pushy?',
          rubric: `Gold example: "${gold.body}". Score 0-5: about them, specific, short lines, something useful, soft ask or none, no buzzwords, no self-praise.`,
        });
        expect(v.score, `${ex.id}: ${v.reasoning}`).toBeGreaterThanOrEqual(3);
      }
    },
    300_000,
  );
});

// ---------------------------------------------------------------------------
// Eval 5: soft ask or none (validator-friendly)
// ---------------------------------------------------------------------------

describe('Eval 5: soft ask or none', () => {
  const meetingAskPatterns = [
    /\b\d+\s*-?\s*(minute|min)\b/i,
    /\bbook (a |time)/i,
    /\bschedule a (meeting|call|chat)/i,
    /\bcalendar\b/i,
    /\b(monday|tuesday|wednesday|thursday|friday)\b/i,
  ];

  it('every PASS has at most one question, on the last content line, and no meeting grab', () => {
    for (const ex of examples.pass_examples) {
      const questions = ex.body.match(/[^.!?\n]*\?/g) ?? [];
      const lines = contentLines(ex.body);
      expect(questions.length, `${ex.id} asks more than once`).toBeLessThanOrEqual(1);
      if (questions.length === 1) {
        expect(lines[lines.length - 1].endsWith('?'), `${ex.id} ask should be last`).toBe(true);
      }
      expect(meetingAskPatterns.some((r) => r.test(ex.body)), `${ex.id} grabs a meeting`).toBe(false);
    }
  });

  it('the canon includes pure-value touches with no ask at all', () => {
    const noAsk = examples.pass_examples.filter((ex) => !ex.body.includes('?'));
    expect(noAsk.length).toBeGreaterThanOrEqual(2);
    for (const ex of noAsk) expect(ex.cta_type).toBe('none');
  });

  it('meeting-grab FAIL examples trip the meeting-ask detection', () => {
    for (const id of ['pitchy_cta', 'stacked_questions_meeting_grab']) {
      const ex = examples.fail_examples.find((e) => e.id === id)!;
      expect(meetingAskPatterns.some((r) => r.test(ex.body)), id).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Eval 6: one problem per touch (LLM judge)
// ---------------------------------------------------------------------------

describe('Eval 6: one problem per touch', () => {
  it.skipIf(!judgeAvailable)(
    'multi_problem_mash FAIL is flagged; the gold example is not',
    async () => {
      const judge = makeExternalJudge();
      const multi = examples.fail_examples.find((e) => e.id === 'multi_problem_mash')!;
      const vMulti = await judge({
        touch: multi,
        criterion: 'Does this touch focus on exactly ONE problem?',
        rubric: 'One problem per touch. Mashing 2+ problems = fail.',
      });
      const vGood = await judge({
        touch: gold,
        criterion: 'Does this touch focus on exactly ONE problem?',
        rubric: 'One problem per touch.',
      });
      expect(vMulti.pass).toBe(false);
      expect(vGood.pass).toBe(true);
    },
    120_000,
  );
});

// ---------------------------------------------------------------------------
// Eval 7: Anti-pattern detection (validator only, no LLM needed)
// ---------------------------------------------------------------------------

describe('Eval 7: Anti-pattern detection (validator)', () => {
  it('every canonical FAIL example is flagged by at least one validator rule', async () => {
    const flagged: string[] = [];
    const passed: string[] = [];
    for (const ex of examples.fail_examples) {
      const { result } = await validateTouchExternal(
        {
          subject: ex.subject,
          body: ex.body,
          cta_type: 'make_offer' as CTAType,
          channel: ex.channel,
          touch_type: ex.touch_type,
        },
        FIXTURE_EVENT,
        FIXTURE_PERSONA,
      );
      if (result.errors.length > 0) flagged.push(ex.id);
      else passed.push(ex.id);
    }
    expect(passed, `These FAIL examples slipped through: ${passed.join(', ')}`).toEqual([]);
    expect(flagged.length).toBe(examples.fail_examples.length);
  });

  it('moon_and_stars trips at least three distinct rule categories', async () => {
    const moon = examples.fail_examples.find((e) => e.id === 'moon_and_stars')!;
    const { result } = await validateTouchExternal(
      {
        subject: moon.subject,
        body: moon.body,
        cta_type: 'make_offer' as CTAType,
        channel: moon.channel,
        touch_type: moon.touch_type,
      },
      FIXTURE_EVENT,
      FIXTURE_PERSONA,
    );
    const ruleSet = new Set(result.errors.map((e) => e.rule));
    expect(ruleSet.size).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// Bonus: PASS examples pass the strict validator with their own sources
// ---------------------------------------------------------------------------

describe('Canonical PASS examples pass the strict validator', () => {
  it.each(examples.pass_examples)('$id', async (ex) => {
    const { result } = await validateStrict(ex);
    expect(result.errors, `${ex.id}: ${JSON.stringify(result.errors)}`).toEqual([]);
  });

  it('every email PASS signs off "- Name" and opens "{{first_name}}," on its own line', () => {
    for (const ex of examples.pass_examples.filter((e) => e.channel === 'email')) {
      const lines = ex.body.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      expect(lines[0], ex.id).toBe('{{first_name}},');
      expect(lines[lines.length - 1], ex.id).toMatch(/^- [A-Z][a-z]+$/);
    }
  });

  it('the gold example fails strict truth when its sources are missing', async () => {
    const { result } = await validateStrict({ ...gold, context: { eventName: gold.context?.eventName } });
    const rules = result.errors.map((e) => e.rule);
    expect(rules).toEqual(
      expect.arrayContaining([
        'unsourcedAssetPromise',
        'unsourcedProofClaim',
        'unsourcedTriggerClaim',
        'unsourcedEventPresence',
      ]),
    );
  });
});
