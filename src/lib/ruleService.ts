import { readFileSync } from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

export type ColdEmailBenchmarks = {
  subject_line_rules: {
    max_word_count: number;
    all_lowercase: boolean;
    buzzwords_banned: string[];
    numbers_banned?: boolean;
    social_proof_banned?: boolean;
    empty_subjects_banned?: boolean;
  };
  email_body_targets: {
    min_word_count: number;
    max_word_count: number;
    min_sentence_count: number;
    max_sentence_count: number;
    structure?: string;
  };
  pronoun_ratio: {
    majority_you_your: boolean;
  };
  cta_type_ranking: Array<{ type: string; reply_rate_delta: number }>;
  banned_words_and_phrases: string[];
  exclamation_marks_banned: boolean;
  emoji_banned: boolean;
  personalization_tier_ranking?: string[];
};

export type ColdOutboundPatterns = string;
export type ColdOutboundFrameworks = string;

export type ChannelLengthRule = {
  min_words?: number;
  max_words?: number;
  min_sent?: number;
  max_sent?: number;
  max_chars?: number;
};

export type ColdOutboundRules = {
  channel_length_rules: { [touchType: string]: ChannelLengthRule };
  readability_rules?: {
    max_words_per_line?: number;
    max_sentences_per_line?: number;
    max_words_per_sentence?: number;
    min_lines_when_over_words?: { words: number; lines: number };
  };
  subject_rules?: {
    min_words?: number;
    max_words?: number;
    max_chars?: number;
    fake_reply_prefix_regex?: string;
    clickbait_phrases?: string[];
    clickbait_regex?: string;
    max_title_case_words?: number;
  };
  greeting_rules?: {
    opener_regex: string;
    email_opener_own_line?: boolean;
    banned_openers?: string[];
  };
  signoff_rules?: {
    required_for_channels: string[];
    signoff_regex: string;
    banned_closings?: string[];
  };
  ask_rules?: {
    max_questions?: number;
    ask_must_be_last_line?: boolean;
    meeting_grab_regex?: string;
    cta_types_allowed?: string[];
  };
  peer_proof_rules?: { named_customer_regex: string };
  observed_signal_regexes?: string[];
  event_presence_regex?: string;
  strict_context_rules?: {
    apollo_merge_fields?: {
      applies_to: string[];
      required_fields: string[];
      subject_or_body_fields?: string[];
    };
    asset_promise_terms?: string[];
    proof_claim_terms?: string[];
  };
  preview_line_rules?: {
    applies_to: string[];
    word_window: number;
    event_first_word_window?: number;
    seller_pronouns_banned?: string[];
  };
  additional_banned_phrases: string[];
  leading_question_pattern: { regex: string; flags?: string; fail: boolean };
  specific_pass_phrases?: { soft_asks?: string[] };
  llm_cliche_blocklist?: {
    performative_empathy?: string[];
    generic_compliments?: string[];
    sales_speak_openers?: string[];
    manufactured_intimacy?: string[];
    marketing_buzzwords?: string[];
    cold_email_overused?: string[];
    lazy_generalization_openers?: string[];
    llm_transition_tics?: string[];
    gpt_vocabulary?: string[];
    hedge_softener_warnings?: string[];
  };
};

export const TOUCH_TYPE_ALIASES: Record<string, string> = {
  email_cold: 'cold_email_first_touch',
  email_followup: 'cold_email_followup_2',
  email_followup_2: 'cold_email_followup_2',
  email_followup_3plus: 'cold_email_followup_3plus',
  email_day_of: 'cold_email_followup_3plus',
  email_post_event: 'post_event_followup',
  post_event: 'post_event_followup',
  linkedin_connect: 'linkedin_connection_request',
  linkedin_connection: 'linkedin_connection_request',
  linkedin_nudge: 'linkedin_day_of_nudge',
  linkedin_day_of: 'linkedin_day_of_nudge',
  linkedin_followup: 'post_event_followup',
  linkedin_post_event: 'post_event_followup',
};

export function canonicalTouchType(touchType?: string): string {
  if (!touchType) return '';
  return TOUCH_TYPE_ALIASES[touchType] ?? touchType;
}

export type LlmClicheCategory =
  | 'performative_empathy'
  | 'generic_compliments'
  | 'sales_speak_openers'
  | 'manufactured_intimacy'
  | 'marketing_buzzwords'
  | 'cold_email_overused'
  | 'lazy_generalization_openers'
  | 'llm_transition_tics'
  | 'gpt_vocabulary'
  | 'hedge_softener_warnings';

const HARD_BAN_CATEGORIES: LlmClicheCategory[] = [
  'performative_empathy',
  'generic_compliments',
  'sales_speak_openers',
  'manufactured_intimacy',
  'marketing_buzzwords',
  'cold_email_overused',
  'lazy_generalization_openers',
  'llm_transition_tics',
  'gpt_vocabulary',
];

const SOFT_WARNING_CATEGORIES: LlmClicheCategory[] = ['hedge_softener_warnings'];

/**
 * Scan text for LLM-cliche phrases. Returns a per-category map of phrases
 * that fired, separated into hard-ban (operator must rewrite) and soft-warning
 * (operator can review). Phrases match case-insensitively as substrings; the
 * caller is responsible for word-boundary tightening if needed.
 */
export function findLlmCliches(
  text: string,
  blocklist: NonNullable<ColdOutboundRules['llm_cliche_blocklist']> | undefined,
): {
  hardBans: { [K in LlmClicheCategory]?: string[] };
  softWarnings: { [K in LlmClicheCategory]?: string[] };
} {
  const out: {
    hardBans: { [K in LlmClicheCategory]?: string[] };
    softWarnings: { [K in LlmClicheCategory]?: string[] };
  } = { hardBans: {}, softWarnings: {} };
  if (!blocklist) return out;
  const lower = text.toLowerCase();
  for (const cat of HARD_BAN_CATEGORIES) {
    const phrases = blocklist[cat];
    if (!phrases) continue;
    const hits = phrases.filter((p) => lower.includes(p.toLowerCase()));
    if (hits.length > 0) out.hardBans[cat] = hits;
  }
  for (const cat of SOFT_WARNING_CATEGORIES) {
    const phrases = blocklist[cat];
    if (!phrases) continue;
    const hits = phrases.filter((p) => lower.includes(p.toLowerCase()));
    if (hits.length > 0) out.softWarnings[cat] = hits;
  }
  return out;
}

type PhrasePattern = {
  regex: RegExp;
  label: string;
};

const PERMISSION_TO_SEND_PATTERNS: PhrasePattern[] = [
  {
    label: 'permission-to-send question',
    regex: /\b(?:should|can|may)\s+i\s+(?:send|share|forward|drop|pass|show|walk)\b/i,
  },
  {
    label: 'want-me-to-send question',
    regex: /\b(?:want|need)\s+(?:me|us)\s+to\s+(?:send|share|forward|drop|pass|show|walk)\b/i,
  },
  {
    label: 'happy-to-send phrase',
    regex: /\bhappy to\s+(?:send|share|chat|connect|jump|hop|forward|drop|walk)\b/i,
  },
  {
    label: 'gated asset question',
    regex: /\b(?:want|need)\s+the\s+(?:one[-\s]?pager|one[-\s]?page|write[-\s]?up|map|checklist|worksheet|recap|diagram|note|sheet)\b/i,
  },
  {
    label: 'reply-yes-to-send phrase',
    regex: /\breply\s+(?:yes|y)\b[^.!?]*(?:send|share|forward|drop)\b/i,
  },
  {
    label: 'say-so-to-send phrase',
    regex: /\bsay so\b[^.!?]*(?:send|share|forward|drop|come back)\b/i,
  },
  {
    label: 'minutes-as-cta phrase',
    regex: /\b(?:free for|worth)\s+(?:ten|fifteen|twenty|thirty|\d+)\s+minutes?\b/i,
  },
];

const COMMA_SPLICED_CTA_PATTERNS: PhrasePattern[] = [
  {
    label: 'attached-comma-cta',
    regex:
      /\b(?:i\s+)?attached\b[^.!?]{0,160},\s*(?:worth|open\s+to|does\s+this\s+belong|is\s+this\s+on|what\s+do\s+you\s+think)\b[^?]{0,100}\?/i,
  },
];

function patternHits(text: string, patterns: PhrasePattern[]): string[] {
  const found = new Set<string>();
  for (const pattern of patterns) {
    const match = text.match(pattern.regex);
    if (match?.[0]) found.add(match[0]);
  }
  return Array.from(found);
}

function previewTokens(text: string, maxWords: number): string[] {
  const tokens =
    text
      .toLowerCase()
      .match(/\{\{[a-z0-9_]+\}\}|[a-z0-9]+(?:[/-][a-z0-9]+)*(?:'[a-z]+)?/g) ||
    [];
  return tokens.slice(0, maxWords);
}

function normalizePreviewToken(token: string): string {
  return token
    .replace(/^i(?:'m|'d|'ll|'ve)?$/, 'i')
    .replace(/^we(?:'re|'d|'ll|'ve)?$/, 'we');
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function eventAliases(eventName?: string): string[] {
  const lower = (eventName || '').toLowerCase();
  const aliases = new Set<string>();
  if (lower.includes('rsa')) {
    aliases.add('rsa');
    aliases.add('rsa conference');
  }
  if (lower.includes('money20/20') || lower.includes('money2020')) {
    aliases.add('money20/20');
    aliases.add('money2020');
    aliases.add('m20/20');
    aliases.add('m2020');
  }
  if (lower.includes('black hat') || lower.includes('blackhat')) {
    aliases.add('black hat');
    aliases.add('blackhat');
  }
  const stripped = lower
    .replace(/\b(20\d{2}|conference|europe|usa|us|global|summit|event)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length >= 3) aliases.add(stripped);
  if (aliases.size === 0) {
    aliases.add('rsa');
    aliases.add('money20/20');
    aliases.add('money2020');
    aliases.add('m20/20');
    aliases.add('m2020');
  }
  return Array.from(aliases).sort((a, b) => b.length - a.length);
}

function locationAliases(eventLocation?: string): string[] {
  const lower = (eventLocation || '').toLowerCase();
  const aliases = new Set<string>();
  const knownCities = [
    'amsterdam',
    'las vegas',
    'new york',
    'san francisco',
    'london',
    'paris',
    'berlin',
    'singapore',
    'barcelona',
    'miami',
    'boston',
    'chicago',
    'austin',
    'seattle',
    'orlando',
    'toronto',
    'dubai',
    'oslo',
  ];
  const cleaned = lower
    .replace(/[()[\]]/g, ' ')
    .replace(/\b(online|virtual|hybrid|conference|venue|center|centre|hall)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  for (const city of knownCities) {
    if (cleaned.includes(city)) aliases.add(city);
  }
  for (const segment of cleaned.split(/[,|/]+/)) {
    const stripped = segment
      .replace(
        /\b(netherlands|united states|usa|us|uk|united kingdom|germany|france|spain|italy|canada|norway|ca|ny|tx|nv|il|ma|dc)\b/g,
        ' ',
      )
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped.length >= 3) aliases.add(stripped);
  }
  return Array.from(aliases).sort((a, b) => b.length - a.length);
}

/**
 * Catch asset-gating CTAs. Good copy attaches or links the useful thing and
 * asks a real question. It does not ask permission to send the thing.
 */
export function findPermissionToSendPhrasing(text: string): string[] {
  return patternHits(text, PERMISSION_TO_SEND_PATTERNS);
}

export function findCommaSplicedCtaPhrasing(text: string): string[] {
  return patternHits(text, COMMA_SPLICED_CTA_PATTERNS);
}

export function findMissingMergeFields(
  text: string,
  requiredFields = ['{{first_name}}'],
): string[] {
  const lowerText = text.toLowerCase();
  return requiredFields.filter((field) => !lowerText.includes(field.toLowerCase()));
}

const ASSET_NOUNS =
  '(?:1[-\\s]?pager|one[-\\s]?pager|one[-\\s]?page|two[-\\s]?page|worksheet|checklist|matrix|brief|recap|report|audit|doc|write[-\\s]?up|map|notes?|list|template|guide)';

// Mirrors scripts/validate-touch.mjs, the canonical validator.
export function findAssetPromisePhrasing(text: string): string[] {
  return patternHits(text, [
    {
      label: 'attached-or-linked-asset',
      regex: new RegExp(`\\b(?:attached|linked|enclosed|included)\\b[^.!?]{0,80}\\b${ASSET_NOUNS}\\b`, 'i'),
    },
    {
      label: 'asset-attached-or-linked',
      regex: new RegExp(`\\b${ASSET_NOUNS}\\b[^.!?]{0,50}\\b(?:attached|linked|enclosed|included|below)\\b`, 'i'),
    },
    {
      label: 'created-asset',
      regex: new RegExp(`\\b(?:i\\s+)?(?:put together|wrote up|pulled together|built|made)\\b[^.!?]{0,100}\\b${ASSET_NOUNS}\\b`, 'i'),
    },
    {
      label: 'presented-asset',
      regex: new RegExp(`\\b(?:here(?:'s| is)|below is|below are)\\b[^.!?]{0,80}\\b${ASSET_NOUNS}\\b`, 'i'),
    },
  ]);
}

const PEER_NOUNS =
  '(?:team|teams|maker|makers|company|companies|bank|banks|lender|insurer|retailer|brand|manufacturer|processor|fintech|startup|org|orgs|organization|customer|customers|client|clients|peer|peers|group|firm|carrier|hospital|agency|operator|operators|plant|exhibitor|exhibitors|sponsor|vendor)';
const OUTCOME_VERBS =
  '(?:cut|cuts|dropped|drops|reduced|went\\s+from|raised|lifted|saved|doubled|halved|shrank|caught|stopped|hit|booked|shipped|had\\s+the\\s+same|did\\s+the\\s+same|started|switched|moved|replaced|kept)';

export function findProofClaimPhrasing(text: string): string[] {
  return patternHits(text, [
    {
      label: 'named-customer-proof',
      regex: /\b(?:using|used by|worked with|helped|seen|customer|customers|client|clients)\b[^.!?]{0,120}\b(?:compared to|instead of|cut|reduced|lifted|increased|saved|caught|shipped|booked|hit|kept|killed)\b/i,
    },
    {
      label: 'peer-count-proof',
      regex: /\b(?:two|three|four|five|\d+)\s+(?:payments?|fintech|security|cybersecurity|saas|identity|compliance|risk|fraud)?\s*(?:orgs?|teams?|companies|customers|clients|leaders|operators)\b[^.!?]{0,120}\b(?:compared to|instead of|cut|reduced|lifted|increased|saved|caught|shipped|booked|hit|kept|killed)\b/i,
    },
    {
      label: 'anonymous-peer-story',
      regex: new RegExp(
        `\\b(?:a|an|one|another|two|three)\\s+(?:[\\w/-]+\\s+){0,4}${PEER_NOUNS}\\b[^.!?]{0,160}\\b${OUTCOME_VERBS}\\b`,
        'i',
      ),
    },
    {
      label: 'before-after-number',
      regex: /\b(?:from\s+\d+(?:\.\d+)?%?\s+to\s+\d+(?:\.\d+)?%?|compared to\s+\d+(?:\.\d+)?%?\s+before|\d+(?:\.\d+)?%?\s+instead of\s+\d+(?:\.\d+)?%?)\b/i,
    },
    {
      label: 'result-number',
      regex: /\b(?:dropped|fell|went|cut|rose|grew|shrank)\s+(?:from\s+\S+\s+(?:\S+\s+)?)?to\s+[\d£$€]/i,
    },
  ]);
}

/**
 * Catch event references that read like a template variable was pushed into
 * the wrong sentence. Natural event asks such as "Worth coffee at RSA?" pass.
 */
export function findForcedEventPhrasing(
  text: string,
  eventName?: string,
  eventLocation?: string,
): string[] {
  const aliases = eventAliases(eventName).map(escapeRegex).join('|');
  const patterns: PhrasePattern[] = [
    {
      label: 'keeps-coming-up-before-event opener',
      regex: new RegExp(
        `\\b(?:keeps?\\s+coming\\s+up|comes\\s+up|keep\\s+hearing|hearing)\\b[^.!?]{0,100}\\b(?:before|into)\\s+(?:${aliases})\\b`,
        'i',
      ),
    },
    {
      label: 'week-of-event opener',
      regex: new RegExp(`\\bweek\\s+of\\s+(?:${aliases})\\b`, 'i'),
    },
    {
      label: 'post-event shorthand opener',
      regex: new RegExp(
        `\\b(?:week\\s+one|two\\s+weeks?)\\s+post[-\\s](?:${aliases})\\b`,
        'i',
      ),
    },
    {
      label: 'today-at-event opener',
      regex: new RegExp(`\\btoday\\s+at\\s+(?:${aliases})\\b`, 'i'),
    },
    {
      label: 'forced-before-event question',
      regex: new RegExp(
        `\\bhow\\s+(?:are|do|is|can|could|would|should|did)\\s+(?:you|your)\\b[^?]{0,140}\\bbefore\\s+(?:${aliases})\\?`,
        'i',
      ),
    },
    {
      label: 'forced-before-event CTA',
      regex: new RegExp(
        `\\b(?:is\\s+this\\s+)?(?:worth|useful|open\\s+to|does\\s+this\\s+belong)\\b[^?]{0,120}\\b(?:before|for|around|into)\\s+(?:the\\s+)?(?:${aliases})(?:\\s+(?:prep|planning|review|readout|trip))?\\?`,
        'i',
      ),
    },
    {
      label: 'vague event shorthand',
      regex: /\bm(?:20\/20|2020)\b/i,
    },
  ];
  const locations = locationAliases(eventLocation).map(escapeRegex).join('|');
  if (locations) {
    patterns.push({
      label: 'event-location-as-buyer-reason CTA',
      regex: new RegExp(
        `\\b(?:is\\s+this\\s+)?(?:worth|useful|open\\s+to|does\\s+this\\s+belong)\\b[^?]{0,120}\\b(?:before|for|around|into|in)\\s+(?:the\\s+)?(?:${locations})(?:\\s+(?:prep|planning|review|readout|trip))?\\?`,
        'i',
      ),
    });
  }
  return patternHits(text, patterns);
}

/**
 * The inbox preview is the subject line's partner. If the first ~18 words start
 * seller-first, the touch has already become a pitch before the reader sees
 * anything about their own situation.
 */
export function findSellerFirstPreviewPhrasing(
  text: string,
  wordWindow = 18,
  bannedPronouns = ['i', 'me', 'my', 'we', 'us', 'our', 'ours'],
): string[] {
  const banned = new Set(bannedPronouns.map((p) => p.toLowerCase()));
  const found = new Set<string>();
  for (const token of previewTokens(text, wordWindow).map(normalizePreviewToken)) {
    if (banned.has(token)) found.add(token);
  }
  return Array.from(found);
}

/**
 * Event-first previews read like a template variable. Buyer responsibility
 * should create relevance; the event should usually support the ask.
 */
export function findEventFirstPreviewPhrasing(
  text: string,
  eventName?: string,
  wordWindow = 12,
): string[] {
  const tokens = previewTokens(text, wordWindow);
  const preview = tokens
    .filter((t) => !/^\{\{[a-z0-9_]+\}\}$/.test(t))
    .join(' ')
    .trim();
  const aliases = eventAliases(eventName).map(escapeRegex);
  const found = new Set<string>();
  for (const alias of aliases) {
    const direct = new RegExp(`^(?:the\\s+)?${alias}\\b`, 'i');
    const prep = new RegExp(
      `^(?:at|before|ahead\\s+of|going\\s+into|during|after|today\\s+at|week\\s+of|the\\s+week\\s+of)\\s+(?:the\\s+)?${alias}\\b`,
      'i',
    );
    const match = preview.match(prep) || preview.match(direct);
    if (match?.[0]) found.add(match[0]);
  }
  return Array.from(found);
}

export type PainAngleInput =
  | string
  | {
      label?: string;
      sourcePain?: string;
      source_pain?: string;
      mechanism?: string;
      costOfInaction?: string;
      cost_of_inaction?: string;
    };

const PAIN_ANGLE_STOPWORDS = new Set([
  'about',
  'across',
  'after',
  'again',
  'against',
  'also',
  'before',
  'being',
  'between',
  'could',
  'every',
  'from',
  'have',
  'into',
  'just',
  'like',
  'more',
  'most',
  'need',
  'only',
  'over',
  'still',
  'that',
  'their',
  'there',
  'these',
  'they',
  'this',
  'those',
  'through',
  'today',
  'using',
  'what',
  'when',
  'where',
  'which',
  'while',
  'with',
  'without',
  'would',
  'your',
]);

export function painAngleText(angle: PainAngleInput | undefined): string {
  if (!angle) return '';
  if (typeof angle === 'string') return angle;
  return [
    angle.label,
    angle.sourcePain ?? angle.source_pain,
    angle.mechanism,
    angle.costOfInaction ?? angle.cost_of_inaction,
  ]
    .filter(Boolean)
    .join(' ');
}

export function painAngleLabel(angle: PainAngleInput | undefined): string {
  if (!angle) return '';
  if (typeof angle === 'string') return angle;
  return angle.label || angle.sourcePain || angle.source_pain || '';
}

export function painAngleTokens(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/\{\{[a-z0-9_]+\}\}/g, ' ')
    .match(/[a-z0-9]+(?:[-/][a-z0-9]+)*/g);
  if (!normalized) return [];
  const tokens = normalized
    .map((token) =>
      token
        .replace(/(?:ing|tion|sion|ment|ness|ities|ity|ed|es|s)$/i, '')
        .replace(/[-/]/g, ''),
    )
    .filter((token) => token.length >= 4 && !PAIN_ANGLE_STOPWORDS.has(token));
  return Array.from(new Set(tokens));
}

export function painAngleSimilarity(a: string, b: string): number {
  const left = new Set(painAngleTokens(a));
  const right = new Set(painAngleTokens(b));
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection++;
  }
  const union = new Set([...left, ...right]).size;
  return union === 0 ? 0 : intersection / union;
}

export function normalizePainAngleLabel(angle: PainAngleInput | undefined): string {
  return painAngleTokens(painAngleLabel(angle)).join(' ');
}

export function findReusedPainAngles(
  current: PainAngleInput | undefined,
  previousAngles: PainAngleInput[] = [],
  body = '',
): { hits: string[]; bodyOverlap: number } {
  const hits = new Set<string>();
  const currentLabel = normalizePainAngleLabel(current);
  const currentText = painAngleText(current);
  let bodyOverlap = 0;

  for (const previous of previousAngles) {
    const previousLabel = normalizePainAngleLabel(previous);
    const previousText = painAngleText(previous);
    const readableLabel = painAngleLabel(previous) || previousText;
    if (!previousText.trim()) continue;

    const labelMatches =
      currentLabel.length > 0 &&
      previousLabel.length > 0 &&
      currentLabel === previousLabel;
    const metadataSimilarity = painAngleSimilarity(currentText, previousText);
    const previousTokens = painAngleTokens(previousText);
    const bodyTokens = new Set(painAngleTokens(body));
    const sharedWithBody = previousTokens.filter((token) => bodyTokens.has(token));
    const overlap =
      previousTokens.length === 0 ? 0 : sharedWithBody.length / previousTokens.length;
    bodyOverlap = Math.max(bodyOverlap, overlap);

    if (
      labelMatches ||
      metadataSimilarity >= 0.42 ||
      (sharedWithBody.length >= 2 && overlap >= 0.6)
    ) {
      hits.add(readableLabel);
    }
  }

  return { hits: Array.from(hits), bodyOverlap: Number(bodyOverlap.toFixed(2)) };
}

export function painAngleMatchesBody(
  angle: PainAngleInput | undefined,
  body: string,
): boolean {
  const angleTokens = painAngleTokens(painAngleText(angle));
  if (angleTokens.length === 0) return false;
  const bodyTokens = new Set(painAngleTokens(body));
  return angleTokens.some((token) => bodyTokens.has(token));
}

// src/lib and dist/lib both sit two levels below the package root.
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');

let coldEmailBenchmarksCache: ColdEmailBenchmarks | null = null;
let coldOutboundPatternsCache: ColdOutboundPatterns | null = null;
let coldOutboundFrameworksCache: ColdOutboundFrameworks | null = null;
let coldOutboundRulesCache: ColdOutboundRules | null = null;

const FALLBACK_BENCHMARKS: ColdEmailBenchmarks = {
  subject_line_rules: {
    max_word_count: 6,
    all_lowercase: false,
    buzzwords_banned: [
      'AI',
      'platform',
      'leverage',
      'synergy',
      'solution',
      'revolutionary',
      'transform',
      'unlock',
      'supercharge',
    ],
  },
  email_body_targets: {
    min_word_count: 50,
    max_word_count: 100,
    min_sentence_count: 3,
    max_sentence_count: 4,
  },
  pronoun_ratio: { majority_you_your: true },
  cta_type_ranking: [
    { type: 'make_offer', reply_rate_delta: 0.28 },
    { type: 'ask_for_interest', reply_rate_delta: 0.07 },
    { type: 'ask_for_problem', reply_rate_delta: -0.29 },
    { type: 'ask_for_meeting', reply_rate_delta: -0.44 },
  ],
  banned_words_and_phrases: [
    'happy to',
    'excited to',
    'hope this finds you well',
    'just checking in',
    'circling back',
    'touching base',
    'wanted to reach out',
    'quick question',
    'at your convenience',
    'revolutionary',
    'leverage',
    'synergy',
    'solution',
    'best-in-class',
    'paradigm',
    'game-changer',
    'transform',
    'unlock',
    'supercharge',
  ],
  exclamation_marks_banned: true,
  emoji_banned: true,
};

export async function getValidationRules(): Promise<ColdEmailBenchmarks> {
  if (coldEmailBenchmarksCache) return coldEmailBenchmarksCache;
  const filePath = path.join(DATA_DIR, 'cold-email-benchmarks.json');
  try {
    const content = readFileSync(filePath, 'utf-8');
    coldEmailBenchmarksCache = JSON.parse(content) as ColdEmailBenchmarks;
    return coldEmailBenchmarksCache;
  } catch (error) {
    console.error(
      `Error loading cold-email-benchmarks.json from ${filePath}:`,
      error,
    );
    return FALLBACK_BENCHMARKS;
  }
}

export async function getColdOutboundPatterns(): Promise<ColdOutboundPatterns> {
  if (coldOutboundPatternsCache) return coldOutboundPatternsCache;
  const filePath = path.join(DATA_DIR, 'cold-outbound-patterns.md');
  try {
    coldOutboundPatternsCache = readFileSync(filePath, 'utf-8');
    return coldOutboundPatternsCache;
  } catch (error) {
    console.error(`Error loading cold-outbound-patterns.md from ${filePath}:`, error);
    return 'No cold-outbound patterns available.';
  }
}

const FALLBACK_COLD_OUTBOUND_RULES: ColdOutboundRules = {
  channel_length_rules: {
    cold_email_first_touch: { min_words: 30, max_words: 110, max_sent: 7 },
    cold_email_followup_2: { min_words: 20, max_words: 90, max_sent: 6 },
    cold_email_followup_3plus: { min_words: 15, max_words: 70, max_sent: 5 },
    linkedin_connection_request: { min_words: 8, max_words: 40, max_chars: 200, max_sent: 3 },
    linkedin_dm_post_connect: { min_words: 20, max_words: 90, max_sent: 6 },
    linkedin_day_of_nudge: { min_words: 12, max_words: 60, max_sent: 4 },
    post_event_followup: { min_words: 20, max_words: 90, max_sent: 6 },
  },
  additional_banned_phrases: [
    'would you be interested',
    'if I could',
    "wouldn't you agree",
    "we're the best",
    "we're the only",
    'industry-leading',
    'world-class',
    'best-in-class',
    'cutting-edge',
    'book a call',
    'schedule a meeting',
    'calendar link',
    'happy to send',
    'happy to share',
    'happy to chat',
    'should i send',
    'can i send',
    'want me to send',
    'want me to share',
    'want me to walk',
    'want the one-pager',
    'want the one-page',
  ],
  leading_question_pattern: {
    regex: "\\b(if I could|wouldn'?t you|don'?t you think|would you be interested|would you agree)\\b",
    flags: 'i',
    fail: true,
  },
};

export async function getColdOutboundRules(): Promise<ColdOutboundRules> {
  if (coldOutboundRulesCache) return coldOutboundRulesCache;
  const filePath = path.join(DATA_DIR, 'cold-outbound-rules.json');
  try {
    const content = readFileSync(filePath, 'utf-8');
    coldOutboundRulesCache = JSON.parse(content) as ColdOutboundRules;
    return coldOutboundRulesCache;
  } catch (error) {
    console.error(
      `Error loading cold-outbound-rules.json from ${filePath}:`,
      error,
    );
    return FALLBACK_COLD_OUTBOUND_RULES;
  }
}

export async function getColdOutboundFrameworks(): Promise<ColdOutboundFrameworks> {
  if (coldOutboundFrameworksCache) return coldOutboundFrameworksCache;
  const filePath = path.join(DATA_DIR, 'cold-outbound-frameworks.md');
  try {
    coldOutboundFrameworksCache = readFileSync(filePath, 'utf-8');
    return coldOutboundFrameworksCache;
  } catch (error) {
    console.error(
      `Error loading cold-outbound-frameworks.md from ${filePath}:`,
      error,
    );
    return 'No cold-outbound frameworks available.';
  }
}
