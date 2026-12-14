import { describe, expect, it, vi } from 'vitest';

import { generateSequence } from '../src/agents/sequencer.js';
import type { TouchGenerator, TouchJudge } from '../src/llm/index.js';
import { SAMPLE_SCENARIOS, type SampleScenario } from './fixtures/sample-sequences.js';

// A fixture model: returns the drafted touch for the slot named in the prompt.
function fixtureGenerator(scenario: SampleScenario): TouchGenerator {
  return async ({ user }) => {
    const slot = Number(user.match(/Touch (\d+):/)?.[1]);
    const touch = scenario.touches[slot];
    if (!touch) throw new Error(`${scenario.id} has no draft for slot ${slot}`);
    return touch;
  };
}

describe('dry-run sample sequences (fixture model, no API key)', () => {
  it.each(SAMPLE_SCENARIOS)('$id: every touch passes the validator on the first attempt', async (scenario) => {
    const generator = vi.fn(fixtureGenerator(scenario));
    const out = await generateSequence(scenario.event, scenario.icp, scenario.params, generator, {
      maxAttempts: 1,
    });
    const touches = Object.values(out.sequencesByPersona).flatMap((seq) => seq.touches);
    expect(touches.length).toBe(Object.keys(scenario.touches).length);
    for (const touch of touches) {
      expect(touch.validation_errors, `${scenario.id} ${touch.touch_type}`).toBeUndefined();
      expect(touch.quality_flag).toBeUndefined();
    }
    expect(generator).toHaveBeenCalledTimes(touches.length);
  });

  it('briefs the first email as a first touch even after a LinkedIn note', async () => {
    const scenario = SAMPLE_SCENARIOS[0];
    const out = await generateSequence(
      scenario.event,
      scenario.icp,
      scenario.params,
      fixtureGenerator(scenario),
      { maxAttempts: 1 },
    );
    const types = out.sequencesByPersona.plant_ops_director.touches.map((t) => t.touch_type);
    expect(types).toEqual(['linkedin_connect', 'email_cold', 'linkedin_day_of', 'linkedin_followup']);
  });

  it('prompts carry the gold example, the sources and the attendance flag', async () => {
    const scenario = SAMPLE_SCENARIOS[0];
    const seen: { system: string; user: string }[] = [];
    await generateSequence(
      scenario.event,
      scenario.icp,
      scenario.params,
      async (args) => {
        seen.push(args);
        return fixtureGenerator(scenario)(args);
      },
      { maxAttempts: 1 },
    );
    expect(seen[0].system).toContain('Changeovers @ Halden Foods');
    expect(seen[0].system).not.toMatch(/illumination/i);
    expect(seen[1].user).toContain('Sign off "- Megan"');
    expect(seen[1].user).toContain('two-page changeover checklist');
    expect(seen[1].user).toContain('Sender attending the event: yes');
  });

  it('retries with the failing rules when a draft breaks the rules', async () => {
    const scenario = SAMPLE_SCENARIOS[2];
    let calls = 0;
    const prompts: string[] = [];
    const generator: TouchGenerator = async (args) => {
      calls += 1;
      prompts.push(args.user);
      if (calls === 1) {
        return { ...scenario.touches[1], subject: 'Re: quick question' };
      }
      return fixtureGenerator(scenario)(args);
    };
    const out = await generateSequence(scenario.event, scenario.icp, scenario.params, generator);
    expect(prompts[1]).toContain('subjectFakeReply');
    const first = out.sequencesByPersona.it_service_desk_director.touches[0];
    expect(first.validation_errors).toBeUndefined();
  });

  it('flags a kept failing draft when the later attempts throw', async () => {
    const scenario = SAMPLE_SCENARIOS[2];
    let calls = 0;
    const generator: TouchGenerator = async (args) => {
      calls += 1;
      if (calls === 1) return { ...scenario.touches[1], subject: 'Re: quick question' };
      if (calls <= 3) throw new Error('model unavailable');
      return fixtureGenerator(scenario)(args);
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const out = await generateSequence(scenario.event, scenario.icp, scenario.params, generator);
    warn.mockRestore();
    error.mockRestore();
    const [first, ...rest] = out.sequencesByPersona.it_service_desk_director.touches;
    expect(first.subject).toBe('Re: quick question');
    expect(first.validation_errors?.map((e) => e.rule)).toContain('subjectFakeReply');
    expect(first.quality_flag).toBe('rules_violated');
    for (const touch of rest) expect(touch.quality_flag).toBeUndefined();
  });

  it('runs the optional judge after the validator and retries on a failing verdict', async () => {
    const scenario = SAMPLE_SCENARIOS[2];
    let judged = 0;
    const judge: TouchJudge = async () => {
      judged += 1;
      return judged === 1
        ? { pass: false, score: 2, reasons: ['reads like a template'], model: 'mock-judge' }
        : { pass: true, score: 5, reasons: [], model: 'mock-judge' };
    };
    const out = await generateSequence(
      scenario.event,
      scenario.icp,
      scenario.params,
      fixtureGenerator(scenario),
      { judge },
    );
    const touches = out.sequencesByPersona.it_service_desk_director.touches;
    expect(judged).toBe(touches.length + 1);
    expect(touches.every((t) => t.judge?.pass)).toBe(true);
  });

  it('refuses to run without a TouchGenerator', async () => {
    const scenario = SAMPLE_SCENARIOS[0];
    await expect(
      generateSequence(scenario.event, scenario.icp, scenario.params),
    ).rejects.toThrow(/createTouchGenerator/);
  });
});
