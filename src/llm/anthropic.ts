import type Anthropic from '@anthropic-ai/sdk';

import type { ResolvedModel } from './config.js';
import { TOUCH_SCHEMA, JUDGE_SCHEMA } from './schemas.js';

type AnthropicClient = Pick<Anthropic, 'beta'>;

// Loaded lazily so the package stays usable without the optional SDK.
export async function defaultAnthropicClient(apiKey?: string): Promise<AnthropicClient> {
  const mod = await import('@anthropic-ai/sdk');
  return new mod.default(apiKey ? { apiKey } : {});
}

export class ModelRefusalError extends Error {
  constructor(
    readonly model: string,
    readonly category: string | null,
  ) {
    super(`${model} declined the request${category ? ` (${category})` : ''}`);
    this.name = 'ModelRefusalError';
  }
}

export function buildAnthropicRequest(
  resolved: ResolvedModel,
  system: string,
  user: string,
  schema: Record<string, unknown>,
): Anthropic.Beta.Messages.MessageCreateParamsNonStreaming {
  // Current Claude models reject temperature/top_p and always think
  // adaptively; effort is the only depth control.
  return {
    model: resolved.model,
    max_tokens: resolved.maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
    output_config: {
      effort: resolved.effort,
      format: { type: 'json_schema', schema },
    },
    ...(resolved.serverSideFallback
      ? { betas: [resolved.serverSideFallback.beta], fallbacks: 'default' as const }
      : {}),
  };
}

export async function callAnthropicJson(
  resolved: ResolvedModel,
  system: string,
  user: string,
  schema: Record<string, unknown>,
  client?: AnthropicClient,
  apiKey?: string,
): Promise<string> {
  const api = client ?? (await defaultAnthropicClient(apiKey));
  const response = await api.beta.messages.create(
    buildAnthropicRequest(resolved, system, user, schema),
  );
  if (response.stop_reason === 'refusal') {
    const details = (response as { stop_details?: { category?: string | null } | null })
      .stop_details;
    throw new ModelRefusalError(resolved.model, details?.category ?? null);
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error(`${resolved.model} hit max_tokens before finishing the JSON`);
  }
  const text = response.content
    .filter((block): block is Anthropic.Beta.Messages.BetaTextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('');
  if (!text.trim()) throw new Error(`${resolved.model} returned no text`);
  return text;
}

export const ANTHROPIC_TOUCH_SCHEMA = TOUCH_SCHEMA as unknown as Record<string, unknown>;
export const ANTHROPIC_JUDGE_SCHEMA = JUDGE_SCHEMA as unknown as Record<string, unknown>;
