import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { buildAnthropicRequest } from '../src/llm/anthropic.js';
import { loadModelsConfig, resolveModel } from '../src/llm/config.js';
import {
  ModelRefusalError,
  createTouchGenerator,
  createTouchJudge,
} from '../src/llm/index.js';
import { buildOpenAIRequest } from '../src/llm/openai.js';
import { parseVerdict } from '../src/llm/schemas.js';

const NO_ENV = {} as NodeJS.ProcessEnv;

const TOUCH_JSON = JSON.stringify({
  subject: 'changeovers @ {{company}}',
  body: '{{first_name}},\n\nA line.\n\n- Megan',
  cta_type: 'none',
  pain_angle: { label: 'a', sourcePain: 'b', mechanism: 'c', costOfInaction: 'd' },
});

function anthropicClient(response: Record<string, unknown>) {
  const create = vi.fn().mockResolvedValue(response);
  return { client: { beta: { messages: { create } } } as never, create };
}

function openaiClient(response: Record<string, unknown>) {
  const create = vi.fn().mockResolvedValue(response);
  return { client: { responses: { create } } as never, create };
}

describe('model config', () => {
  it('defaults to a mid Claude model for drafting and a small one for judging', () => {
    expect(resolveModel('draft', {}, NO_ENV).model).toBe('claude-sonnet-5-5');
    expect(resolveModel('judge', {}, NO_ENV).model).toBe('claude-haiku-5-5');
    expect(loadModelsConfig(NO_ENV).providers.anthropic.models.quality).toBe('claude-opus-5-5');
  });

  it('has current OpenAI defaults', () => {
    const env = { EVENT_OUTBOUND_PROVIDER: 'openai' } as NodeJS.ProcessEnv;
    expect(resolveModel('draft', {}, env).model).toBe('gpt-6.2-sol');
    expect(resolveModel('judge', {}, env).model).toBe('gpt-6-luna');
    expect(resolveModel('draft', { model: 'quality' }, env).model).toBe('gpt-6.3-astra');
  });

  it('reads overrides from env, including tier names and effort', () => {
    const env = {
      EVENT_OUTBOUND_DRAFT_MODEL: 'quality',
      EVENT_OUTBOUND_JUDGE_MODEL: 'claude-sonnet-5-5',
      EVENT_OUTBOUND_DRAFT_EFFORT: 'high',
    } as NodeJS.ProcessEnv;
    const draft = resolveModel('draft', {}, env);
    expect(draft.model).toBe('claude-opus-5-5');
    expect(draft.effort).toBe('high');
    expect(resolveModel('judge', {}, env).model).toBe('claude-sonnet-5-5');
  });

  it('lets explicit options win over env', () => {
    const env = { EVENT_OUTBOUND_DRAFT_MODEL: 'claude-opus-5-5' } as NodeJS.ProcessEnv;
    expect(resolveModel('draft', { model: 'judge' }, env).model).toBe('claude-haiku-5-5');
  });

  it('rejects unknown providers and effort values', () => {
    expect(() => resolveModel('draft', {}, { EVENT_OUTBOUND_PROVIDER: 'other' } as never)).toThrow(
      /EVENT_OUTBOUND_PROVIDER/,
    );
    expect(() =>
      resolveModel('draft', {}, { EVENT_OUTBOUND_DRAFT_EFFORT: 'turbo' } as never),
    ).toThrow(/effort/);
  });

  it('loads a replacement config file from EVENT_OUTBOUND_MODELS_CONFIG', () => {
    const dir = mkdtempSync(join(tmpdir(), 'event-outbound-models-'));
    try {
      const config = JSON.parse(readFileSync(join(process.cwd(), 'config', 'models.json'), 'utf-8'));
      config.providers.anthropic.models.draft = 'claude-custom-draft';
      const path = join(dir, 'models.json');
      writeFileSync(path, JSON.stringify(config));
      const env = { EVENT_OUTBOUND_MODELS_CONFIG: path } as NodeJS.ProcessEnv;
      expect(resolveModel('draft', {}, env).model).toBe('claude-custom-draft');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps model ids and keys out of source: every default lives in config/models.json', () => {
    const raw = readFileSync(join(process.cwd(), 'config', 'models.json'), 'utf-8');
    expect(raw).not.toMatch(/sk-[A-Za-z0-9]/);
    expect(loadModelsConfig(NO_ENV).providers.openai.apiKeyEnv).toBe('OPENAI_API_KEY');
  });
});

describe('Anthropic adapter', () => {
  it('sends effort and a JSON schema, never temperature, and enables server-side fallback on Sonnet and Opus', () => {
    const req = buildAnthropicRequest(resolveModel('draft', {}, NO_ENV), 'sys', 'user', {});
    expect(req).not.toHaveProperty('temperature');
    expect(req.output_config?.effort).toBe('medium');
    expect(req.output_config?.format?.type).toBe('json_schema');
    expect(req.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect(req.fallbacks).toBe('default');
  });

  it('does not send fallbacks for Haiku, which has none', () => {
    const req = buildAnthropicRequest(resolveModel('judge', {}, NO_ENV), 'sys', 'user', {});
    expect(req).not.toHaveProperty('fallbacks');
    expect(req).not.toHaveProperty('betas');
    expect(req.output_config?.effort).toBe('low');
  });

  it('can switch server-side fallback off from env', () => {
    const env = { EVENT_OUTBOUND_SERVER_SIDE_FALLBACK: '0' } as NodeJS.ProcessEnv;
    const req = buildAnthropicRequest(resolveModel('draft', {}, env), 'sys', 'user', {});
    expect(req).not.toHaveProperty('fallbacks');
  });

  it('parses a structured touch and ignores temperature from the caller', async () => {
    const { client, create } = anthropicClient({
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: TOUCH_JSON }],
    });
    const generate = createTouchGenerator({ env: NO_ENV, anthropicClient: client });
    const touch = await generate({ system: 's', user: 'u', attempt: 1, temperature: 0.9 });
    expect(touch.subject).toBe('changeovers @ {{company}}');
    expect(touch.cta_type).toBe('none');
    expect(create.mock.calls[0][0]).not.toHaveProperty('temperature');
    expect(create.mock.calls[0][0].model).toBe('claude-sonnet-5-5');
  });

  it('raises a typed error on refusal instead of reading content', async () => {
    const { client } = anthropicClient({
      stop_reason: 'refusal',
      stop_details: { category: 'cyber' },
      content: [],
    });
    const generate = createTouchGenerator({ env: NO_ENV, anthropicClient: client });
    await expect(generate({ system: 's', user: 'u', attempt: 1 })).rejects.toBeInstanceOf(
      ModelRefusalError,
    );
  });

  it('judges with the small model', async () => {
    const { client, create } = anthropicClient({
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify({ pass: true, score: 5, reasons: [] }) }],
    });
    const judge = createTouchJudge({ env: NO_ENV, anthropicClient: client });
    const verdict = await judge({
      touch: { subject: 's', body: 'b', channel: 'email', touch_type: 'email_cold', cta_type: 'none' },
      context: 'ctx',
    });
    expect(verdict).toEqual({ pass: true, score: 5, reasons: [], model: 'claude-haiku-5-5' });
    expect(create.mock.calls[0][0].model).toBe('claude-haiku-5-5');
  });
});

describe('OpenAI adapter', () => {
  const env = { EVENT_OUTBOUND_PROVIDER: 'openai' } as NodeJS.ProcessEnv;

  it('uses the Responses API with reasoning effort and a strict JSON schema', () => {
    const req = buildOpenAIRequest(resolveModel('draft', {}, env), 'sys', 'user', 'outreach_touch', {});
    expect(req.model).toBe('gpt-6.2-sol');
    expect(req.reasoning).toEqual({ effort: 'medium' });
    expect(req.text?.format).toMatchObject({ type: 'json_schema', name: 'outreach_touch', strict: true });
    expect(req).not.toHaveProperty('temperature');
  });

  it('parses output_text and surfaces refusals and incomplete responses', async () => {
    const ok = openaiClient({ status: 'completed', output: [], output_text: TOUCH_JSON });
    const generate = createTouchGenerator({ env, openaiClient: ok.client });
    expect((await generate({ system: 's', user: 'u', attempt: 1 })).subject).toBe(
      'changeovers @ {{company}}',
    );

    const refused = openaiClient({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }],
      output_text: '',
    });
    await expect(
      createTouchGenerator({ env, openaiClient: refused.client })({ system: 's', user: 'u', attempt: 1 }),
    ).rejects.toBeInstanceOf(ModelRefusalError);

    const cut = openaiClient({ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } });
    await expect(
      createTouchGenerator({ env, openaiClient: cut.client })({ system: 's', user: 'u', attempt: 1 }),
    ).rejects.toThrow(/incomplete/);
  });
});

describe('judge verdict parsing', () => {
  it('fails a passing verdict whose score is below the minimum', () => {
    expect(parseVerdict(JSON.stringify({ pass: true, score: 2, reasons: ['too pushy'] })).pass).toBe(false);
    expect(parseVerdict(JSON.stringify({ pass: true, score: 4, reasons: [] })).pass).toBe(true);
    expect(parseVerdict(JSON.stringify({ pass: false, score: 5, reasons: ['names a customer'] })).pass).toBe(false);
    expect(parseVerdict(JSON.stringify({ pass: true, score: 'high', reasons: [] })).pass).toBe(false);
  });
});
