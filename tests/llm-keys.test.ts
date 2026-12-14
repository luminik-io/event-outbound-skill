import { describe, expect, it, vi } from 'vitest';

const anthropicCtor = vi.fn();
const openaiCtor = vi.fn();

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    beta = {
      messages: {
        create: async () => ({
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: JSON.stringify({ pass: true, score: 5, reasons: [] }) }],
        }),
      },
    };
    constructor(options: unknown) {
      anthropicCtor(options);
    }
  },
}));

vi.mock('openai', () => ({
  default: class {
    responses = {
      create: async () => ({
        status: 'completed',
        output: [],
        output_text: JSON.stringify({ pass: true, score: 5, reasons: [] }),
      }),
    };
    constructor(options: unknown) {
      openaiCtor(options);
    }
  },
}));

const { createTouchJudge, resolveApiKey } = await import('../src/llm/index.js');

const TOUCH = {
  subject: 's',
  body: 'b',
  channel: 'email' as const,
  touch_type: 'email_cold',
  cta_type: 'none' as const,
};

describe('API keys follow the configured apiKeyEnv', () => {
  it('passes the configured Anthropic key to the default client', async () => {
    const env = { ANTHROPIC_API_KEY: 'test-anthropic-key' } as NodeJS.ProcessEnv;
    await createTouchJudge({ env })({ touch: TOUCH, context: 'ctx' });
    expect(anthropicCtor).toHaveBeenLastCalledWith({ apiKey: 'test-anthropic-key' });
  });

  it('passes the configured OpenAI key to the default client', async () => {
    const env = {
      EVENT_OUTBOUND_PROVIDER: 'openai',
      OPENAI_API_KEY: 'test-openai-key',
    } as NodeJS.ProcessEnv;
    await createTouchJudge({ env })({ touch: TOUCH, context: 'ctx' });
    expect(openaiCtor).toHaveBeenLastCalledWith({ apiKey: 'test-openai-key' });
  });

  it('reads a renamed key variable', () => {
    const env = { TEAM_CLAUDE_KEY: ' test-team-key ' } as NodeJS.ProcessEnv;
    expect(resolveApiKey({ apiKeyEnv: 'TEAM_CLAUDE_KEY' }, env)).toBe('test-team-key');
    expect(
      resolveApiKey({ apiKeyEnv: 'TEAM_CLAUDE_KEY' }, {} as NodeJS.ProcessEnv),
    ).toBeUndefined();
  });
});
