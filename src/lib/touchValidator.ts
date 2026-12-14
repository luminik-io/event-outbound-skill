import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { PainAngle, TouchChecks, ValidationError } from '../types/index.js';

// src/lib and dist/lib both sit two levels below the package root.
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TOUCH_VALIDATOR_PATH = join(PACKAGE_ROOT, 'scripts', 'validate-touch.mjs');

export type TouchValidatorInput = {
  subject: string;
  body: string;
  channel: 'email' | 'linkedin';
  touch_type: string;
  cta_type?: string;
  eventName?: string;
  eventLocation?: string;
  personaPriorities?: string[];
  personaPainPoints?: string[];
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

export type TouchValidatorResult = {
  isValid: boolean;
  errors: ValidationError[];
  checks: TouchChecks;
};

/**
 * Run scripts/validate-touch.mjs, the single source of truth shared with the
 * installed skill, so headless runs and Claude/Codex sessions cannot drift.
 */
export function runTouchValidator(input: TouchValidatorInput): TouchValidatorResult {
  const result = spawnSync(process.execPath, [TOUCH_VALIDATOR_PATH, '--stdin'], {
    input: JSON.stringify(input),
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`validate-touch.mjs exited ${result.status}: ${result.stderr}`);
  }
  return JSON.parse(result.stdout) as TouchValidatorResult;
}
