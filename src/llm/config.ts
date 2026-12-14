import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Provider = 'anthropic' | 'openai';
export type ModelRole = 'draft' | 'judge';
export type ModelTier = 'quality' | 'draft' | 'judge';
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export type ProviderConfig = {
  apiKeyEnv: string;
  models: Record<ModelTier, string>;
  effort: Record<ModelRole, Effort>;
  maxTokens: number;
  serverSideFallback?: {
    enabled: boolean;
    beta: string;
    models: string[];
  };
};

export type ModelsConfig = {
  defaultProvider: Provider;
  providers: Record<Provider, ProviderConfig>;
};

export type ResolvedModel = {
  provider: Provider;
  role: ModelRole;
  model: string;
  effort: Effort;
  maxTokens: number;
  apiKeyEnv: string;
  serverSideFallback?: { beta: string };
};

const PROVIDERS: Provider[] = ['anthropic', 'openai'];
const TIERS: ModelTier[] = ['quality', 'draft', 'judge'];
const EFFORTS: Effort[] = ['low', 'medium', 'high', 'xhigh', 'max'];

// src/llm and dist/llm both sit two levels below the package root.
export const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEFAULT_MODELS_CONFIG_PATH = join(PACKAGE_ROOT, 'config', 'models.json');

export function loadModelsConfig(env: NodeJS.ProcessEnv = process.env): ModelsConfig {
  const path = env.EVENT_OUTBOUND_MODELS_CONFIG || DEFAULT_MODELS_CONFIG_PATH;
  if (!existsSync(path)) {
    throw new Error(`event-outbound: models config not found at ${path}`);
  }
  const parsed = JSON.parse(readFileSync(path, 'utf-8')) as ModelsConfig;
  for (const provider of PROVIDERS) {
    const block = parsed.providers?.[provider];
    if (!block) throw new Error(`event-outbound: models config is missing provider "${provider}"`);
    for (const tier of TIERS) {
      if (!block.models?.[tier]) {
        throw new Error(`event-outbound: models config is missing ${provider}.models.${tier}`);
      }
    }
  }
  return parsed;
}

function parseProvider(value: string | undefined, fallback: Provider): Provider {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if ((PROVIDERS as string[]).includes(normalized)) return normalized as Provider;
  throw new Error(
    `event-outbound: EVENT_OUTBOUND_PROVIDER must be one of ${PROVIDERS.join(', ')} (got "${value}")`,
  );
}

function parseEffort(value: string | undefined, fallback: Effort): Effort {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if ((EFFORTS as string[]).includes(normalized)) return normalized as Effort;
  throw new Error(
    `event-outbound: effort must be one of ${EFFORTS.join(', ')} (got "${value}")`,
  );
}

/**
 * Resolve the model for a role. Precedence: explicit overrides, then env, then
 * config/models.json. A model value that names a tier (quality, draft, judge)
 * maps to that tier's model for the chosen provider.
 */
export function resolveModel(
  role: ModelRole,
  overrides: { provider?: Provider; model?: string; effort?: Effort } = {},
  env: NodeJS.ProcessEnv = process.env,
  config: ModelsConfig = loadModelsConfig(env),
): ResolvedModel {
  const provider =
    overrides.provider ?? parseProvider(env.EVENT_OUTBOUND_PROVIDER, config.defaultProvider);
  const block = config.providers[provider];
  const envModel =
    role === 'draft' ? env.EVENT_OUTBOUND_DRAFT_MODEL : env.EVENT_OUTBOUND_JUDGE_MODEL;
  const envEffort =
    role === 'draft' ? env.EVENT_OUTBOUND_DRAFT_EFFORT : env.EVENT_OUTBOUND_JUDGE_EFFORT;
  const requested = (overrides.model ?? envModel ?? role).trim();
  const model = (TIERS as string[]).includes(requested)
    ? block.models[requested as ModelTier]
    : requested;
  const effort = overrides.effort ?? parseEffort(envEffort, block.effort?.[role] ?? 'medium');
  const fallback = block.serverSideFallback;
  const fallbackOff = env.EVENT_OUTBOUND_SERVER_SIDE_FALLBACK === '0';
  return {
    provider,
    role,
    model,
    effort,
    maxTokens: block.maxTokens ?? 16000,
    apiKeyEnv: block.apiKeyEnv,
    serverSideFallback:
      fallback?.enabled && !fallbackOff && fallback.models.includes(model)
        ? { beta: fallback.beta }
        : undefined,
  };
}
