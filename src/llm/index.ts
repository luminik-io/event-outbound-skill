import type Anthropic from '@anthropic-ai/sdk';
import type OpenAI from 'openai';

import type { JudgeVerdict, OutreachTouch } from '../types/index.js';
import { callAnthropicJson } from './anthropic.js';
import { resolveModel, type Effort, type Provider, type ResolvedModel } from './config.js';
import { callOpenAIJson } from './openai.js';
import {
  JUDGE_SCHEMA,
  JUDGE_SYSTEM_PROMPT,
  TOUCH_SCHEMA,
  parseTouch,
  parseVerdict,
  type LLMTouch,
} from './schemas.js';

export { resolveModel, loadModelsConfig } from './config.js';
export type { Provider, Effort, ResolvedModel, ModelsConfig } from './config.js';
export { ModelRefusalError } from './anthropic.js';
export type { LLMTouch } from './schemas.js';

export type TouchGeneratorArgs = {
  system: string;
  user: string;
  attempt: number;
  // Kept for custom adapters. The bundled adapters ignore it: current Claude
  // and OpenAI reasoning models reject sampling parameters.
  temperature?: number;
};

export type TouchGenerator = (args: TouchGeneratorArgs) => Promise<LLMTouch>;

export type TouchJudgeArgs = {
  touch: Pick<OutreachTouch, 'subject' | 'body' | 'channel' | 'touch_type' | 'cta_type'>;
  context: string;
};

export type TouchJudge = (args: TouchJudgeArgs) => Promise<JudgeVerdict>;

export type AdapterOptions = {
  provider?: Provider;
  model?: string;
  effort?: Effort;
  env?: NodeJS.ProcessEnv;
  anthropicClient?: Pick<Anthropic, 'beta'>;
  openaiClient?: Pick<OpenAI, 'responses'>;
};

const schema = (value: unknown) => value as Record<string, unknown>;

/** The API key from the env variable named by the resolved provider's apiKeyEnv. */
export function resolveApiKey(
  resolved: Pick<ResolvedModel, 'apiKeyEnv'>,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const value = env[resolved.apiKeyEnv]?.trim();
  return value ? value : undefined;
}

async function callJson(
  resolved: ResolvedModel,
  system: string,
  user: string,
  schemaName: string,
  jsonSchema: Record<string, unknown>,
  options: AdapterOptions,
): Promise<string> {
  // Read the key from the variable config/models.json names (apiKeyEnv), so a
  // replacement config that uses another variable authenticates with it.
  const apiKey = resolveApiKey(resolved, options.env);
  if (resolved.provider === 'anthropic') {
    return callAnthropicJson(resolved, system, user, jsonSchema, options.anthropicClient, apiKey);
  }
  return callOpenAIJson(
    resolved,
    system,
    user,
    schemaName,
    jsonSchema,
    options.openaiClient,
    apiKey,
  );
}

/** Drafting model (default: a mid model). Reads the key from the configured apiKeyEnv variable. */
export function createTouchGenerator(options: AdapterOptions = {}): TouchGenerator & {
  resolved: ResolvedModel;
} {
  const resolved = resolveModel('draft', options, options.env);
  const generator = async ({ system, user }: TouchGeneratorArgs) =>
    parseTouch(
      await callJson(resolved, system, user, 'outreach_touch', schema(TOUCH_SCHEMA), options),
    );
  return Object.assign(generator, { resolved });
}

/** Tone judge (default: a small model). Runs after the deterministic validator. */
export function createTouchJudge(options: AdapterOptions = {}): TouchJudge & {
  resolved: ResolvedModel;
} {
  const resolved = resolveModel('judge', options, options.env);
  const judge = async ({ touch, context }: TouchJudgeArgs) => {
    const user = [
      `Context: ${context}`,
      `Channel: ${touch.channel} (${touch.touch_type}), cta_type: ${touch.cta_type}`,
      touch.subject ? `Subject: ${touch.subject}` : 'Subject: (none)',
      'Body:',
      touch.body,
    ].join('\n');
    const text = await callJson(
      resolved,
      JUDGE_SYSTEM_PROMPT,
      user,
      'outreach_verdict',
      schema(JUDGE_SCHEMA),
      options,
    );
    return parseVerdict(text, resolved.model);
  };
  return Object.assign(judge, { resolved });
}
