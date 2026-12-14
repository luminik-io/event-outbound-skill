import type OpenAI from 'openai';

import type { ResolvedModel } from './config.js';
import { ModelRefusalError } from './anthropic.js';

type OpenAIClient = Pick<OpenAI, 'responses'>;

// Loaded lazily so the package stays usable without the optional SDK.
export async function defaultOpenAIClient(apiKey?: string): Promise<OpenAIClient> {
  const mod = await import('openai');
  return new mod.default(apiKey ? { apiKey } : {});
}

export function buildOpenAIRequest(
  resolved: ResolvedModel,
  system: string,
  user: string,
  schemaName: string,
  schema: Record<string, unknown>,
): OpenAI.Responses.ResponseCreateParamsNonStreaming {
  // Reasoning models take reasoning.effort; sampling params are not sent.
  return {
    model: resolved.model,
    instructions: system,
    input: user,
    reasoning: { effort: resolved.effort },
    max_output_tokens: resolved.maxTokens,
    text: {
      format: { type: 'json_schema', name: schemaName, schema, strict: true },
    },
  };
}

export async function callOpenAIJson(
  resolved: ResolvedModel,
  system: string,
  user: string,
  schemaName: string,
  schema: Record<string, unknown>,
  client?: OpenAIClient,
  apiKey?: string,
): Promise<string> {
  const api = client ?? (await defaultOpenAIClient(apiKey));
  const response = await api.responses.create(
    buildOpenAIRequest(resolved, system, user, schemaName, schema),
  );
  if (response.status === 'incomplete') {
    throw new Error(
      `${resolved.model} returned an incomplete response (${response.incomplete_details?.reason ?? 'unknown'})`,
    );
  }
  for (const item of response.output ?? []) {
    if (item.type !== 'message') continue;
    for (const part of item.content) {
      if (part.type === 'refusal') throw new ModelRefusalError(resolved.model, part.refusal);
    }
  }
  const text = response.output_text;
  if (!text?.trim()) throw new Error(`${resolved.model} returned no text`);
  return text;
}
