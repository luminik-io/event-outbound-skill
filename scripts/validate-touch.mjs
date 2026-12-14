#!/usr/bin/env node
// Validator CLI for a single outreach touch.
//
// The single source of truth for touch rules. SKILL.md calls it through
// skills/event-outbound/scripts/run.mjs, and src/agents/sequencer.ts spawns it
// (src/lib/touchValidator.ts), so interactive and headless runs cannot drift.
// Reads a JSON document describing the touch + the persona context and writes
// a JSON result to stdout.
//
// Usage:
//   node scripts/validate-touch.mjs --touch path/to/touch.json
//   echo '{...}' | node scripts/validate-touch.mjs --stdin
//
// Input shape:
//   {
//     "subject": "string",            // empty for LinkedIn touches
//     "body": "string",               // "{{first_name}}," ... "- Name"
//     "channel": "email" | "linkedin",
//     "touch_type": "cold_email_first_touch" | "cold_email_followup_2" | ...,
//     "cta_type": "make_offer" | "ask_for_interest" | "none", // optional
//     "eventName": "Money20/20 USA 2026",
//     "eventLocation": "Las Vegas",  // optional; catches CTAs that bolt on the city
//     "personaPriorities": ["..."],   // 0-N strings
//     "personaPainPoints":  ["..."],  // 0-N strings
//     "strictTruth": true,             // optional; every claim needs a source below
//     "availableAssets": ["..."],      // real assets the sender can attach/link
//     "proofPoints": ["..."],          // real peer results (described, never named)
//     "observedSignals": ["..."],      // things the buyer or their team said or did
//     "senderAttending": true,         // unlocks one "we'll both be at" line
//     "strictAngleDiversity": true,    // optional; rejects recycled sequence angles
//     "painAngle": { "label": "...", "sourcePain": "...", ... },
//     "usedPainAngles": [{ "label": "..." }] // prior touches across all channels
//   }
//
// Output shape (always exit 0; errors are part of the contract):
//   {
//     "isValid": true | false,
//     "errors":  [{ "rule": "...", "message": "...", "offendingValue": "..." }],
//     "checks":  { ...counters and booleans... }
//   }

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const DATA_DIR = join(REPO_ROOT, 'data');

// --- Argument parsing -------------------------------------------------------

const argv = process.argv.slice(2);
let touchPath = null;
let useStdin = false;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--touch' && argv[i + 1]) {
    touchPath = argv[++i];
  } else if (a === '--stdin') {
    useStdin = true;
  } else if (a === '-h' || a === '--help') {
    process.stdout.write(
      'Usage: validate-touch.mjs (--touch <file> | --stdin)\n' +
        'See script header for the input/output JSON shapes.\n',
    );
    process.exit(0);
  }
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf-8');
}

let raw;
if (touchPath) {
  raw = readFileSync(touchPath, 'utf-8');
} else if (useStdin) {
  raw = await readStdin();
} else {
  process.stderr.write(
    'validate-touch: pass --touch <file> or --stdin with a JSON payload.\n',
  );
  process.exit(2);
}

let touch;
try {
  touch = JSON.parse(raw);
} catch (err) {
  process.stderr.write(`validate-touch: input is not valid JSON: ${err.message}\n`);
  process.exit(2);
}

// --- Load rules -------------------------------------------------------------

const benchmarks = JSON.parse(
  readFileSync(join(DATA_DIR, 'cold-email-benchmarks.json'), 'utf-8'),
);
const rules = JSON.parse(
  readFileSync(join(DATA_DIR, 'cold-outbound-rules.json'), 'utf-8'),
);
const blocklist = rules.llm_cliche_blocklist || {};

const HARD_BAN_CATEGORIES = [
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

const TOUCH_TYPE_ALIASES = {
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

const canonicalTouchType = (touchType) =>
  touchType ? TOUCH_TYPE_ALIASES[touchType] || touchType : '';

// --- Helpers ---------------------------------------------------------------

const lower = (s) => String(s || '').toLowerCase();
const countWords = (s) =>
  String(s || '')
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
const previewTokens = (text, maxWords) =>
  String(text || '')
    .toLowerCase()
    .match(/\{\{[a-z0-9_]+\}\}|[a-z0-9]+(?:[/-][a-z0-9]+)*(?:'[a-z]+)?/g)
    ?.slice(0, maxWords) || [];
const normalizePreviewToken = (token) =>
  token
    .replace(/^i(?:'m|'d|'ll|'ve)?$/, 'i')
    .replace(/^we(?:'re|'d|'ll|'ve)?$/, 'we');
const countSentences = (s) => {
  // Scan once instead of applying a backtracking regexp to model output.
  // Punctuation clusters ("?!") count once. Preserve the legacy rule that a
  // terminator immediately followed by a digit does not count.
  const text = String(s || '');
  let count = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char !== '.' && char !== '!' && char !== '?') continue;

    const next = text[index + 1];
    if (next >= '0' && next <= '9') continue;
    // Inside a token such as a link ("example.com/a?b=1"), not a sentence end.
    if (next && /[A-Za-z/=&_%-]/.test(next) && /[A-Za-z0-9/]/.test(text[index - 1] || '')) continue;

    count += 1;
    while (index + 1 < text.length && '.!?'.includes(text[index + 1])) {
      index += 1;
    }
  }
  return count;
};
const findHits = (text, list) => {
  const hay = lower(text);
  return list.filter((p) => p && hay.includes(lower(p)));
};
const patternHits = (text, patterns) => {
  const found = new Set();
  for (const pattern of patterns) {
    const match = String(text || '').match(pattern.regex);
    if (match?.[0]) found.add(match[0]);
  }
  return Array.from(found);
};
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const eventAliases = (eventName) => {
  const name = lower(eventName);
  const aliases = new Set();
  if (name.includes('rsa')) {
    aliases.add('rsa');
    aliases.add('rsa conference');
  }
  if (name.includes('money20/20') || name.includes('money2020')) {
    aliases.add('money20/20');
    aliases.add('money2020');
    aliases.add('m20/20');
    aliases.add('m2020');
  }
  if (name.includes('black hat') || name.includes('blackhat')) {
    aliases.add('black hat');
    aliases.add('blackhat');
  }
  const stripped = name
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
};
const locationAliases = (eventLocation) => {
  const name = lower(eventLocation);
  const aliases = new Set();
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
  const cleaned = name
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
};
const findPermissionToSendPhrasing = (text) =>
  patternHits(text, [
    {
      regex: /\b(?:should|can|may)\s+i\s+(?:send|share|forward|drop|pass|show|walk)\b/i,
    },
    {
      regex: /\b(?:want|need)\s+(?:me|us)\s+to\s+(?:send|share|forward|drop|pass|show|walk)\b/i,
    },
    {
      regex: /\bhappy to\s+(?:send|share|chat|connect|jump|hop|forward|drop|walk)\b/i,
    },
    {
      regex: /\b(?:want|need)\s+the\s+(?:one[-\s]?pager|one[-\s]?page|write[-\s]?up|map|checklist|worksheet|recap|diagram|note|sheet)\b/i,
    },
    {
      regex: /\breply\s+(?:yes|y)\b[^.!?]*(?:send|share|forward|drop)\b/i,
    },
    {
      regex: /\bsay so\b[^.!?]*(?:send|share|forward|drop|come back)\b/i,
    },
    {
      regex: /\b(?:free for|worth)\s+(?:ten|fifteen|twenty|thirty|\d+)\s+minutes?\b/i,
    },
  ]);
const COMMA_SPLICED_CTA_PATTERNS = [
  {
    regex:
      /\b(?:i\s+)?attached\b[^.!?]{0,160},\s*(?:worth|open\s+to|does\s+this\s+belong|is\s+this\s+on|what\s+do\s+you\s+think)\b[^?]{0,100}\?/i,
  },
];
const findCommaSplicedCtaPhrasing = (text) =>
  patternHits(text, COMMA_SPLICED_CTA_PATTERNS);
const findAwkwardCoordinatedClause = (text) =>
  patternHits(text, [
    {
      regex:
        /,\s+and\s+(?:talking|comparing|working|looking|thinking|meeting|checking|reviewing|walking)\b[^.!?]{0,120}/i,
    },
  ]);
const findMissingMergeFields = (text, requiredFields = ['{{first_name}}']) => {
  const hay = lower(text);
  return requiredFields.filter((field) => !hay.includes(lower(field)));
};
const ASSET_NOUNS =
  '(?:1[-\\s]?pager|one[-\\s]?pager|one[-\\s]?page|two[-\\s]?page|worksheet|checklist|matrix|brief|recap|report|audit|doc|write[-\\s]?up|map|notes?|list|template|guide)';
const findAssetPromisePhrasing = (text) =>
  patternHits(text, [
    {
      regex: new RegExp(
        `\\b(?:attached|linked|enclosed|included)\\b[^.!?]{0,80}\\b${ASSET_NOUNS}\\b`,
        'i',
      ),
    },
    {
      regex: new RegExp(
        `\\b${ASSET_NOUNS}\\b[^.!?]{0,50}\\b(?:attached|linked|enclosed|included|below)\\b`,
        'i',
      ),
    },
    {
      regex: new RegExp(
        `\\b(?:i\\s+)?(?:put together|wrote up|pulled together|built|made)\\b[^.!?]{0,100}\\b${ASSET_NOUNS}\\b`,
        'i',
      ),
    },
    {
      regex: new RegExp(
        `\\b(?:here(?:'s| is)|below is|below are)\\b[^.!?]{0,80}\\b${ASSET_NOUNS}\\b`,
        'i',
      ),
    },
  ]);
const PEER_NOUNS =
  '(?:team|teams|maker|makers|company|companies|bank|banks|lender|insurer|retailer|brand|manufacturer|processor|fintech|startup|org|orgs|organization|customer|customers|client|clients|peer|peers|group|firm|carrier|hospital|agency|operator|operators|plant|exhibitor|exhibitors|sponsor|vendor)';
const OUTCOME_VERBS =
  '(?:cut|cuts|dropped|drops|reduced|went\\s+from|raised|lifted|saved|doubled|halved|shrank|caught|stopped|hit|booked|shipped|had\\s+the\\s+same|did\\s+the\\s+same|started|switched|moved|replaced|kept)';
// Conditional advice ("If a team started staging film early, changeovers could
// be shorter.") states no peer result, so it needs no proof point.
const isHypotheticalSentence = (sentence) =>
  /^(?:if|suppose|imagine|say)\b/i.test(sentence.trim()) &&
  /\b(?:could|would|might|may|can|should)\b/i.test(sentence);
const findProofClaimPhrasing = (text) =>
  patternHits(
    String(text || '')
      .split(/\n|(?<=[.!?])\s+/)
      .filter((sentence) => !isHypotheticalSentence(sentence))
      .join('\n'),
    [
    {
      regex: /\b(?:using|used by|worked with|helped|seen|customer|customers|client|clients)\b[^.!?]{0,120}\b(?:compared to|instead of|cut|reduced|lifted|increased|saved|caught|shipped|booked|hit|kept|killed)\b/i,
    },
    {
      regex: /\b(?:two|three|four|five|\d+)\s+(?:payments?|fintech|security|cybersecurity|saas|identity|compliance|risk|fraud)?\s*(?:orgs?|teams?|companies|customers|clients|leaders|operators)\b[^.!?]{0,120}\b(?:compared to|instead of|cut|reduced|lifted|increased|saved|caught|shipped|booked|hit|kept|killed)\b/i,
    },
    {
      regex: new RegExp(
        `\\b(?:a|an|one|another|two|three)\\s+(?:[\\w/-]+\\s+){0,4}${PEER_NOUNS}\\b[^.!?]{0,160}\\b${OUTCOME_VERBS}\\b`,
        'i',
      ),
    },
    {
      regex: /\b(?:from\s+\d+(?:\.\d+)?%?\s+to\s+\d+(?:\.\d+)?%?|compared to\s+\d+(?:\.\d+)?%?\s+before|\d+(?:\.\d+)?%?\s+instead of\s+\d+(?:\.\d+)?%?)\b/i,
    },
    {
      regex: /\b(?:dropped|fell|went|cut|rose|grew|shrank)\s+(?:from\s+\S+\s+(?:\S+\s+)?)?to\s+[\d£$€]/i,
    },
  ],
  );
const findForcedEventPhrasing = (text, eventName, eventLocation) => {
  const aliases = eventAliases(eventName).map(escapeRegex).join('|');
  const patterns = [
    {
      regex: new RegExp(
        `\\b(?:keeps?\\s+coming\\s+up|comes\\s+up|keep\\s+hearing|hearing)\\b[^.!?]{0,100}\\b(?:before|into)\\s+(?:${aliases})\\b`,
        'i',
      ),
    },
    { regex: new RegExp(`\\bweek\\s+of\\s+(?:${aliases})\\b`, 'i') },
    {
      regex: new RegExp(
        `\\b(?:week\\s+one|two\\s+weeks?)\\s+post[-\\s](?:${aliases})\\b`,
        'i',
      ),
    },
    { regex: new RegExp(`\\btoday\\s+at\\s+(?:${aliases})\\b`, 'i') },
    {
      regex: new RegExp(
        `\\bhow\\s+(?:are|do|is|can|could|would|should|did)\\s+(?:you|your)\\b[^?]{0,140}\\bbefore\\s+(?:${aliases})\\?`,
        'i',
      ),
    },
    {
      regex: new RegExp(
        `\\b(?:is\\s+this\\s+)?(?:worth|useful|open\\s+to|does\\s+this\\s+belong)\\b[^?]{0,120}\\b(?:before|for|around|into)\\s+(?:the\\s+)?(?:${aliases})(?:\\s+(?:prep|planning|review|readout|trip))?\\?`,
        'i',
      ),
    },
    { regex: /\bm(?:20\/20|2020)\b/i },
  ];
  const locations = locationAliases(eventLocation).map(escapeRegex).join('|');
  if (locations) {
    patterns.push({
      regex: new RegExp(
        `\\b(?:is\\s+this\\s+)?(?:worth|useful|open\\s+to|does\\s+this\\s+belong)\\b[^?]{0,120}\\b(?:before|for|around|into|in)\\s+(?:the\\s+)?(?:${locations})(?:\\s+(?:prep|planning|review|readout|trip))?\\?`,
        'i',
      ),
    });
  }
  return patternHits(text, patterns);
};
const findSellerFirstPreviewPhrasing = (
  text,
  wordWindow = 18,
  bannedPronouns = ['i', 'me', 'my', 'we', 'us', 'our', 'ours'],
) => {
  const banned = new Set(bannedPronouns.map((p) => lower(p)));
  const found = new Set();
  for (const token of previewTokens(text, wordWindow).map(normalizePreviewToken)) {
    if (banned.has(token)) found.add(token);
  }
  return Array.from(found);
};
const findEventFirstPreviewPhrasing = (text, eventName, wordWindow = 12) => {
  const tokens = previewTokens(text, wordWindow);
  const preview = tokens
    .filter((t) => !/^\{\{[a-z0-9_]+\}\}$/.test(t))
    .join(' ')
    .trim();
  const found = new Set();
  for (const alias of eventAliases(eventName).map(escapeRegex)) {
    const direct = new RegExp(`^(?:the\\s+)?${alias}\\b`, 'i');
    const prep = new RegExp(
      `^(?:at|before|ahead\\s+of|going\\s+into|during|after|today\\s+at|week\\s+of|the\\s+week\\s+of)\\s+(?:the\\s+)?${alias}\\b`,
      'i',
    );
    const match = preview.match(prep) || preview.match(direct);
    if (match?.[0]) found.add(match[0]);
  }
  return Array.from(found);
};
const youVsWe = (s) => {
  const y = (lower(s).match(/\b(you|your)\b/g) || []).length;
  const w = (lower(s).match(/\b(we|our)\b/g) || []).length;
  return { you: y, we: w };
};
const PAIN_STOPWORDS = new Set([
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
const painAngleText = (angle) => {
  if (!angle) return '';
  if (typeof angle === 'string') return angle;
  return [
    angle.label,
    angle.sourcePain || angle.source_pain,
    angle.mechanism,
    angle.costOfInaction || angle.cost_of_inaction,
  ]
    .filter(Boolean)
    .join(' ');
};
const painAngleLabel = (angle) => {
  if (!angle) return '';
  if (typeof angle === 'string') return angle;
  return angle.label || angle.sourcePain || angle.source_pain || '';
};
const painAngleTokens = (text) => {
  const tokens =
    lower(text)
      .replace(/\{\{[a-z0-9_]+\}\}/g, ' ')
      .match(/[a-z0-9]+(?:[-/][a-z0-9]+)*/g) || [];
  return Array.from(
    new Set(
      tokens
        .map((token) =>
          token
            .replace(/(?:ing|tion|sion|ment|ness|ities|ity|ed|es|s)$/i, '')
            .replace(/[-/]/g, ''),
        )
        .filter((token) => token.length >= 4 && !PAIN_STOPWORDS.has(token)),
    ),
  );
};
const painSimilarity = (a, b) => {
  const left = new Set(painAngleTokens(a));
  const right = new Set(painAngleTokens(b));
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection++;
  }
  return intersection / new Set([...left, ...right]).size;
};
const normalizedPainLabel = (angle) => painAngleTokens(painAngleLabel(angle)).join(' ');
const findReusedPainAngles = (current, previousAngles = [], bodyText = '') => {
  const hits = new Set();
  const currentLabel = normalizedPainLabel(current);
  const currentText = painAngleText(current);
  let bodyOverlap = 0;
  const bodyTokenSet = new Set(painAngleTokens(bodyText));
  for (const previous of previousAngles) {
    const previousLabel = normalizedPainLabel(previous);
    const previousText = painAngleText(previous);
    if (!previousText.trim()) continue;
    const previousTokens = painAngleTokens(previousText);
    const sharedWithBody = previousTokens.filter((token) => bodyTokenSet.has(token));
    const overlap =
      previousTokens.length === 0 ? 0 : sharedWithBody.length / previousTokens.length;
    bodyOverlap = Math.max(bodyOverlap, overlap);
    if (
      (currentLabel && previousLabel && currentLabel === previousLabel) ||
      painSimilarity(currentText, previousText) >= 0.42 ||
      (sharedWithBody.length >= 2 && overlap >= 0.6)
    ) {
      hits.add(painAngleLabel(previous) || previousText);
    }
  }
  return { hits: Array.from(hits), bodyOverlap: Number(bodyOverlap.toFixed(2)) };
};
const painAngleMatchesBody = (angle, bodyText) => {
  const tokens = painAngleTokens(painAngleText(angle));
  if (tokens.length === 0) return false;
  const bodyTokenSet = new Set(painAngleTokens(bodyText));
  return tokens.some((token) => bodyTokenSet.has(token));
};

// --- Style helpers (opener, sign-off, lines, ask, subject, peer proof) -----

// Unicode-aware so senders such as "- José", "- O'Neil" or "- AJ" pass.
const SIGNOFF_REGEX = rules.signoff_rules?.signoff_regex
  ? new RegExp(rules.signoff_rules.signoff_regex, rules.signoff_rules.signoff_regex_flags ?? 'u')
  : /^-\s?(?:\{\{sender_first_name\}\}|\p{Lu}[\p{L}\p{M}'’.]*(?:[-\s]\p{Lu}[\p{L}\p{M}'’.]*)?)$/u;
const splitBody = (text) => {
  const allLines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const firstLine = allLines[0] || '';
  const lastLine = allLines.length > 1 ? allLines[allLines.length - 1] : '';
  const signoff = SIGNOFF_REGEX.test(lastLine) ? lastLine : '';
  const badSignoff = Boolean(lastLine && /^[-–]\s*\S/.test(lastLine) && !signoff);
  let contentLines = allLines.slice();
  let inlineOpener = false;
  if (firstLine === '{{first_name}},') contentLines = contentLines.slice(1);
  else if (/^\{\{first_name\}\},\s*/.test(firstLine) && contentLines.length > 0) {
    contentLines[0] = firstLine.replace(/^\{\{first_name\}\},\s*/, '');
    inlineOpener = true;
  }
  if (signoff || badSignoff) contentLines = contentLines.slice(0, -1);
  return { allLines, firstLine, lastLine, signoff, badSignoff, contentLines, inlineOpener };
};
const findTemplateGreeting = (text, bannedOpeners = []) => {
  const first = String(text || '').trim().split(/\r?\n/)[0] || '';
  const openers = bannedOpeners.length
    ? bannedOpeners
    : ['hi', 'hey', 'hello', 'dear', 'greetings', 'good morning', 'good afternoon'];
  const pattern = new RegExp(
    `^(?:${openers.map(escapeRegex).join('|')})\\b[^\\n]{0,40}`,
    'i',
  );
  const match = first.match(pattern);
  return match ? [match[0]] : [];
};
const findBannedClosings = (lines, closings = []) => {
  const hits = new Set();
  for (const line of lines) {
    const l = lower(line);
    for (const closing of closings) {
      if (!closing) continue;
      const c = lower(closing);
      if (l === c || l === c.replace(/,$/, '') || l.startsWith(c)) hits.add(closing);
    }
  }
  return Array.from(hits);
};
const sentencesOf = (text) =>
  String(text || '')
    .split(/(?<=[.!?])\s+(?=[A-Z{"'(])/)
    .map((s) => s.trim())
    .filter(Boolean);
const findReadabilityProblems = (contentLines, spec) => {
  const result = { errors: [], maxWordsPerLine: 0, maxWordsPerSentence: 0 };
  const maxLineWords = spec.max_words_per_line ?? 32;
  const maxLineSentences = spec.max_sentences_per_line ?? 2;
  const maxSentenceWords = spec.max_words_per_sentence ?? 30;
  const longLines = [];
  const crowdedLines = [];
  const longSentences = [];
  for (const line of contentLines) {
    const words = countWords(line);
    result.maxWordsPerLine = Math.max(result.maxWordsPerLine, words);
    if (words > maxLineWords) longLines.push(line);
    if (countSentences(line) > maxLineSentences) crowdedLines.push(line);
    for (const sentence of sentencesOf(line)) {
      const sentenceWords = countWords(sentence);
      result.maxWordsPerSentence = Math.max(result.maxWordsPerSentence, sentenceWords);
      if (sentenceWords > maxSentenceWords) longSentences.push(sentence);
    }
  }
  if (longLines.length > 0 || crowdedLines.length > 0) {
    result.errors.push({
      rule: 'wallOfText',
      message: `Break it up: one short thought per line, at most ${maxLineWords} words and ${maxLineSentences} sentences per line, so it reads on a phone.`,
      offendingValue: [...longLines, ...crowdedLines].map((l) => l.slice(0, 80)).join(' / '),
    });
  }
  if (longSentences.length > 0) {
    result.errors.push({
      rule: 'longSentence',
      message: `Sentences over ${maxSentenceWords} words. Use plain, short sentences.`,
      offendingValue: longSentences.map((s) => s.slice(0, 80)).join(' / '),
    });
  }
  const totalWords = countWords(contentLines.join(' '));
  const minLines = spec.min_lines_when_over_words;
  if (minLines && totalWords > minLines.words && contentLines.length < minLines.lines) {
    result.errors.push({
      rule: 'tooFewLines',
      message: `A ${totalWords}-word note needs at least ${minLines.lines} separate lines. Put each thought on its own line.`,
    });
  }
  return result;
};
// A "?" inside a link ("checklist?source=expo") is a query delimiter, not a
// question. A "?" that ends the link token still counts.
const maskUrlQueries = (line) =>
  String(line || '').replace(/\b(?:https?:\/\/|www\.)\S+/gi, (url) =>
    url.replace(/\?(?=[^\s"'”’)\]])/g, '&'),
  );
const analyzeAsk = (rawLines) => {
  const contentLines = rawLines.map(maskUrlQueries);
  const questionCount = (contentLines.join('\n').match(/\?/g) || []).length;
  const lastLine = contentLines[contentLines.length - 1] || '';
  const earlier = contentLines.slice(0, -1).join('\n');
  // The question must close the last content line: "Worth a look? It ships today." fails.
  const askIsLast =
    questionCount === 0 || (!earlier.includes('?') && /\?["'”’)\]]*$/.test(lastLine));
  const lastSentences = sentencesOf(lastLine);
  const askSentence = lastSentences.find((s) => s.includes('?')) || '';
  return {
    questionCount,
    askIsLast,
    askSentence,
    askWordCount: askSentence ? countWords(askSentence) : 0,
  };
};
const findWordHits = (text, list) => {
  const hay = String(text || '');
  return list.filter(
    (p) => p && new RegExp(`(?:^|[^a-z0-9])${escapeRegex(p)}(?:$|[^a-z0-9])`, 'i').test(hay),
  );
};
const subjectWordList = (s) =>
  String(s || '')
    .split(/\s+/)
    .filter((w) => w.length > 0 && w !== '@' && w !== '&' && w !== '+');
const findSubjectClickbait = (s, spec = {}) => {
  const hits = new Set(findWordHits(s, spec.clickbait_phrases || []));
  if (spec.clickbait_regex) {
    const match = String(s || '').match(new RegExp(spec.clickbait_regex, 'i'));
    if (match?.[0]) hits.add(match[0]);
  }
  return Array.from(hits);
};
const findSubjectTitleCase = (s, eventName) => {
  const eventWords = new Set(
    lower(eventName)
      .split(/[\s,]+/)
      .filter(Boolean),
  );
  const beforeAt = String(s || '').split('@')[0];
  const words = beforeAt.split(/\s+/).filter((w) => /[A-Za-z]/.test(w));
  const hits = [];
  words.forEach((word, index) => {
    if (/^\{\{/.test(word)) return;
    const letters = word.replace(/[^A-Za-z]/g, '');
    if (!letters) return;
    const isAcronym = /^[A-Z0-9/&.-]+$/.test(word) && letters.length <= 5;
    if (isAcronym || eventWords.has(lower(word))) return;
    const shouting = letters.length > 5 && letters === letters.toUpperCase();
    if (shouting) {
      hits.push(word, word);
      return;
    }
    if (index === 0) return;
    if (/^[A-Z]/.test(word)) hits.push(word);
  });
  return hits;
};
const stemTokens = (text) =>
  (lower(text)
    .replace(/\{\{[a-z0-9_]+\}\}/g, ' ')
    .match(/[a-z0-9]+(?:[-/][a-z0-9]+)*/g) || [])
    .filter((t) => t.length >= 4 && !PAIN_STOPWORDS.has(t))
    .map((t) => t.slice(0, 5));
const hasSubjectContext = (ctx) =>
  Boolean(
    ctx.eventName ||
      (ctx.personaPriorities || []).length ||
      (ctx.personaPainPoints || []).length ||
      ctx.painAngle,
  );
const findSubjectSpecificity = (s, ctx) => {
  const subjectText = String(s || '');
  const hits = new Set();
  if (/@|\{\{company\}\}|\{\{event_name\}\}/i.test(subjectText)) hits.add('@/{{company}}');
  for (const alias of eventAliases(ctx.eventName || '')) {
    if (alias && lower(subjectText).includes(alias)) hits.add(alias);
  }
  const contextStems = new Set(
    stemTokens(
      [
        ...(ctx.personaPriorities || []),
        ...(ctx.personaPainPoints || []),
        ctx.painAngle ? painAngleText(ctx.painAngle) : '',
      ].join(' '),
    ),
  );
  for (const stem of stemTokens(subjectText)) {
    if (contextStems.has(stem)) hits.add(stem);
  }
  return Array.from(hits);
};
// Process and metric nouns ("Staging", "Automation", "Shrinkage") open
// sentences without naming anyone.
const COMMON_NOUN_SUFFIX = /(?:ing|tion|sion|ment|ance|ence|ity|ness|ism|age|ure|ery)$/;
const findNamedCustomerProof = (text, spec, eventName, sourceText = '') => {
  if (!spec?.named_customer_regex) return [];
  // A word that also appears in lowercase in the copy or the supplied sources
  // ("staging film") is a common noun, not a customer name.
  const lowercaseWords = new Set(
    `${text}\n${sourceText}`.match(/(?<![\p{L}])[a-z][a-z-]+/gu) || [],
  );
  const eventWords = new Set(lower(eventName).split(/[\s,]+/).filter(Boolean));
  const regex = new RegExp(spec.named_customer_regex);
  const nonNames = new Set(spec.non_name_words || []);
  const hits = new Set();
  for (const sentence of String(text || '').split(/\n|(?<=[.!?])\s+/)) {
    const match = sentence.trim().match(regex);
    if (!match?.[0]) continue;
    const names = (match[0].match(/[A-Z][\w&.-]+/g) || []).filter(
      (name) => !eventWords.has(lower(name)) && !nonNames.has(name),
    );
    // A lone sentence-opening plural ("Chargebacks dropped 40%") is a common noun.
    const loneOpener = /^\S+\s+\S+$/.test(match[0].trim()) && names.length === 1;
    if (loneOpener) {
      const word = names[0];
      // A name shows itself with an inner capital, a digit or "&" (PayPal, 3M,
      // H&M). Without one, lone plurals, process nouns and words the copy also
      // uses in lowercase are common nouns.
      const nameShaped = /[A-Z0-9&]/.test(word.slice(1));
      if (
        !nameShaped &&
        (/^[A-Z][a-z]*[^s\W]s$/.test(word) ||
          COMMON_NOUN_SUFFIX.test(word) ||
          lowercaseWords.has(word.toLowerCase()))
      ) {
        continue;
      }
    }
    if (names.length > 0 || /using\s+us/i.test(match[0])) hits.add(match[0]);
  }
  return Array.from(hits);
};

// A trigger claim is supported only when a supplied signal is the same kind of
// source (a webinar claim needs a webinar signal) and shares at least two
// content words with it. A non-empty but unrelated signal list does not count.
const SIGNAL_GENERIC_STEMS = new Set(
  [
    'said', 'mentioned', 'posted', 'wrote', 'shared', 'told', 'noticed', 'spotted',
    'hiring', 'adding', 'opening', 'launching', 'rolling', 'team', 'teams', 'month',
    'week', 'year', 'last', 'your', 'both', 'yours', 'company',
  ].map((t) => t.slice(0, 5)),
);
// A trigger inside a conditional ("If you're hiring operators, ...") is a
// situation trigger, not a claim about the buyer. "When" and "once" count as
// conditional only alongside a modal, since "When Ines said on your webinar
// that ..." is a claim.
const CONDITIONAL_LEAD = /\b(?:if|unless|assuming|in\s+case|whether|suppose|imagine)\b[^,;:]*$/i;
const TEMPORAL_LEAD = /\b(?:when|whenever|once)\b[^,;:]*$/i;
const MODAL = /\b(?:could|would|might|may|can|should|will)\b/i;
const isFactualTriggerMatch = (sentence, index) => {
  const lead = sentence.slice(0, index);
  if (CONDITIONAL_LEAD.test(lead)) return false;
  if (TEMPORAL_LEAD.test(lead) && MODAL.test(sentence)) return false;
  return true;
};
const factualTriggerSentences = (text, patterns) =>
  String(text || '')
    .split(/\n|(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) =>
      patterns.some((pattern) => {
        const global = new RegExp(pattern.regex.source, 'gi');
        for (const match of sentence.matchAll(global)) {
          if (isFactualTriggerMatch(sentence, match.index)) return true;
        }
        return false;
      }),
    );
const findUngroundedSignalClaims = (text, patterns, signals, kinds = {}) => {
  const kindRegexes = Object.entries(kinds || {}).map(([kind, source]) => [
    kind,
    new RegExp(source, 'i'),
  ]);
  const signalText = signals.join('\n');
  const signalStems = new Set(stemTokens(signalText));
  const ungrounded = [];
  for (const sentence of factualTriggerSentences(text, patterns)) {
    const kindsInClaim = kindRegexes.filter(([, re]) => re.test(sentence));
    const kindMissing = kindsInClaim.some(([, re]) => !re.test(signalText));
    const claimStems = Array.from(new Set(stemTokens(sentence))).filter(
      (stem) => !SIGNAL_GENERIC_STEMS.has(stem),
    );
    const shared = claimStems.filter((stem) => signalStems.has(stem)).length;
    const needed = Math.min(2, claimStems.length);
    if (kindMissing || shared < needed) ungrounded.push(sentence);
  }
  return ungrounded;
};

// --- Validate --------------------------------------------------------------

const errors = [];
const subject = touch.subject || '';
const body = touch.body || '';
const channel = touch.channel;
const touchType = touch.touch_type;
const ruleKey = canonicalTouchType(touchType);
const isLinkedIn = channel === 'linkedin';
const isEmail = channel === 'email';
const combined = `${subject} ${body}`;
const parts = splitBody(body);
const content = parts.contentLines.join('\n');

if (!channel || (channel !== 'email' && channel !== 'linkedin')) {
  errors.push({ rule: 'channel', message: `channel must be "email" or "linkedin" (got: ${channel})` });
}
if (!touchType) {
  errors.push({ rule: 'touch_type', message: 'touch_type is required' });
}

// Subject: short, lowercase-ish, specific, no clickbait or fake reply prefix.
const subjectSpec = rules.subject_rules || {};
const subjectWords = subjectWordList(subject).length;
const subjectContext = {
  eventName: touch.eventName,
  personaPriorities: touch.personaPriorities,
  personaPainPoints: touch.personaPainPoints,
  painAngle: touch.painAngle || touch.pain_angle,
};
let subjectTitleCaseHits = [];
let subjectClickbaitHits = [];
let subjectSpecificityHits = [];
if (isLinkedIn) {
  if (subject.trim().length > 0) {
    errors.push({
      rule: 'linkedinSubject',
      message: 'LinkedIn touches must not include a subject.',
      offendingValue: subject,
    });
  }
} else {
  if (subjectWords === 0) {
    errors.push({ rule: 'emptySubject', message: 'Email subject is empty.' });
  } else if (subjectWords > (subjectSpec.max_words ?? benchmarks.subject_line_rules.max_word_count)) {
    errors.push({
      rule: 'subjectWordCount',
      message: `Subject has ${subjectWords} words; keep it to ${subjectSpec.max_words ?? benchmarks.subject_line_rules.max_word_count} or fewer.`,
      offendingValue: subject,
    });
  }
  if (subjectSpec.max_chars && subject.length > subjectSpec.max_chars) {
    errors.push({
      rule: 'subjectCharCount',
      message: `Subject has ${subject.length} characters; keep it under ${subjectSpec.max_chars} so it fits a phone inbox.`,
      offendingValue: subject,
    });
  }
  if (subjectSpec.fake_reply_prefix_regex && new RegExp(subjectSpec.fake_reply_prefix_regex, 'i').test(subject)) {
    errors.push({
      rule: 'subjectFakeReply',
      message: 'Subject fakes a reply or forward ("Re:", "Fwd:"). Write a plain subject about their situation.',
      offendingValue: subject,
    });
  }
  subjectClickbaitHits = findSubjectClickbait(subject, subjectSpec);
  if (subjectClickbaitHits.length > 0) {
    errors.push({
      rule: 'subjectClickbait',
      message: 'Subject reads as clickbait (questions, urgency, numbers-as-bait). Name their event or situation plainly.',
      offendingValue: subjectClickbaitHits.join(', '),
    });
  }
  subjectTitleCaseHits = findSubjectTitleCase(subject, touch.eventName);
  if (subjectTitleCaseHits.length > (subjectSpec.max_title_case_words ?? 1)) {
    errors.push({
      rule: 'subjectTitleCase',
      message: 'Subject is Title Case or shouting. Keep it lowercase-ish: capitalize only the first word, names after "@", acronyms and the event name.',
      offendingValue: subjectTitleCaseHits.join(', '),
    });
  }
  const subjectMergeFields = subject.match(/\{\{[a-z0-9_]+\}\}/gi) || [];
  const disallowedSubjectMerge = subjectMergeFields.filter(
    (field) => !['{{company}}', '{{event_name}}'].includes(lower(field)),
  );
  if (disallowedSubjectMerge.length > 0) {
    errors.push({
      rule: 'subjectMergeField',
      message: 'Only {{company}} or {{event_name}} may appear in a subject. A first-name subject reads as mail merge.',
      offendingValue: disallowedSubjectMerge.join(', '),
    });
  }
  const subjectBuzzHits = findWordHits(
    subject,
    benchmarks.subject_line_rules.buzzwords_banned || [],
  );
  if (subjectBuzzHits.length > 0) {
    errors.push({
      rule: 'subjectBuzzwords',
      message: `Subject contains banned buzzwords: ${subjectBuzzHits.join(', ')}.`,
      offendingValue: subjectBuzzHits.join(', '),
    });
  }
  subjectSpecificityHits = findSubjectSpecificity(subject, subjectContext);
  if (subjectWords > 0 && hasSubjectContext(subjectContext) && subjectSpecificityHits.length === 0) {
    errors.push({
      rule: 'subjectGeneric',
      message: 'Subject is not specific to their event or situation. Use the problem or event in their words, or "<topic> @ {{company}}".',
      offendingValue: subject,
    });
  }
}

// Opener: "{{first_name}}," first, on its own line in email. No Hi/Hey/Dear.
const greetingSpec = rules.greeting_rules || {};
const templateGreetingHits = findTemplateGreeting(body, greetingSpec.banned_openers);
if (templateGreetingHits.length > 0) {
  errors.push({
    rule: 'templateGreeting',
    message: 'Do not open with a greeting word ("Hi", "Hey", "Dear"). Start with {{first_name}}, on its own line.',
    offendingValue: templateGreetingHits.join(', '),
  });
} else if (!new RegExp(greetingSpec.opener_regex || '^\\s*\\{\\{first_name\\}\\},').test(body)) {
  errors.push({
    rule: 'openerFormat',
    message: 'Open with "{{first_name}}," (first name and a comma).',
  });
} else if (isEmail && greetingSpec.email_opener_own_line !== false && parts.firstLine !== '{{first_name}},') {
  errors.push({
    rule: 'openerOwnLine',
    message: 'In email, put "{{first_name}}," on its own line, then the first short line.',
    offendingValue: parts.firstLine,
  });
}

// Sign-off: "- Name" on the last line for email. Never "Best regards" or a title block.
const signoffSpec = rules.signoff_rules || {};
const signoffRequired = (signoffSpec.required_for_channels || ['email']).includes(channel);
const bannedClosingHits = findBannedClosings(parts.allLines, signoffSpec.banned_closings);
if (bannedClosingHits.length > 0) {
  errors.push({
    rule: 'bannedClosing',
    message: 'Drop the closing formula ("Best regards", "Thanks,", "Cheers,"). Sign with "- Name" only.',
    offendingValue: bannedClosingHits.join(', '),
  });
}
if (signoffRequired && !parts.signoff) {
  errors.push({
    rule: 'missingSignoff',
    message: 'End the email with "- Name" on its own last line (sender first name or {{sender_first_name}}). No title or company block.',
    offendingValue: parts.lastLine,
  });
}
if (!signoffRequired && parts.badSignoff) {
  errors.push({
    rule: 'signoffFormat',
    message: 'If a LinkedIn note is signed, use "- Name" only.',
    offendingValue: parts.lastLine,
  });
}

// Body length (content lines only: no opener, no sign-off).
const lenRule = (rules.channel_length_rules || {})[ruleKey];
const bodyWords = countWords(content);
const bodySentences = countSentences(content);
const bodyChars = body.length;

if (!ruleKey || !lenRule) {
  errors.push({
    rule: 'unknownTouchType',
    message: `Unknown touch_type '${touchType}'. Use a supported channel length rule key.`,
    offendingValue: touchType,
  });
} else {
  if (lenRule.min_words !== undefined && bodyWords < lenRule.min_words) {
    errors.push({
      rule: 'bodyWordCount',
      message: `Body has ${bodyWords} words; expected min ${lenRule.min_words} for ${ruleKey}.`,
    });
  }
  if (lenRule.max_words !== undefined && bodyWords > lenRule.max_words) {
    errors.push({
      rule: 'bodyWordCount',
      message: `Body has ${bodyWords} words; expected max ${lenRule.max_words} for ${ruleKey}. Cut it down.`,
    });
  }
  if (lenRule.min_sent !== undefined && bodySentences < lenRule.min_sent) {
    errors.push({
      rule: 'bodySentenceCount',
      message: `Body has ${bodySentences} sentences; expected min ${lenRule.min_sent} for ${ruleKey}.`,
    });
  }
  if (lenRule.max_sent !== undefined && bodySentences > lenRule.max_sent) {
    errors.push({
      rule: 'bodySentenceCount',
      message: `Body has ${bodySentences} sentences; expected max ${lenRule.max_sent} for ${ruleKey}.`,
    });
  }
  if (lenRule.max_chars !== undefined && bodyChars > lenRule.max_chars) {
    errors.push({
      rule: 'bodyCharCount',
      message: `Body has ${bodyChars} chars; expected max ${lenRule.max_chars} for ${ruleKey}.`,
    });
  }
}

// Readability: short lines, short sentences, no walls of text.
const readability = findReadabilityProblems(parts.contentLines, rules.readability_rules || {});
for (const problem of readability.errors) errors.push(problem);

// Ask: one soft ask on the last line, or no ask at all. Never a meeting grab.
const askSpec = rules.ask_rules || {};
const ask = analyzeAsk(parts.contentLines, askSpec);
if (ask.questionCount > (askSpec.max_questions ?? 1)) {
  errors.push({
    rule: 'tooManyQuestions',
    message: `Body asks ${ask.questionCount} questions. Use one soft ask at the end, or none.`,
  });
}
if (ask.questionCount > 0 && askSpec.ask_must_be_last_line !== false && !ask.askIsLast) {
  errors.push({
    rule: 'askNotLast',
    message: 'Put the one soft ask on the last line before the sign-off. Earlier lines should give, not ask.',
  });
}
if (ask.askWordCount > 14) {
  errors.push({
    rule: 'askTooLong',
    message: `The ask is ${ask.askWordCount} words. Keep it to a short "Worth a ...?" line.`,
    offendingValue: ask.askSentence,
  });
}
const meetingGrabHits = askSpec.meeting_grab_regex
  ? patternHits(body, [{ regex: new RegExp(askSpec.meeting_grab_regex, 'i') }])
  : [];
if (meetingGrabHits.length > 0) {
  errors.push({
    rule: 'meetingGrab',
    message: 'Body grabs for a meeting (time slot, call, calendar). Offer something useful and use a soft ask, or no ask.',
    offendingValue: meetingGrabHits.join(', '),
  });
}
const ctaType = touch.cta_type;
const allowedCtaTypes = askSpec.cta_types_allowed || ['make_offer', 'ask_for_interest', 'none'];
if (ctaType && !allowedCtaTypes.includes(ctaType)) {
  errors.push({
    rule: 'ctaType',
    message: `cta_type '${ctaType}' is pushy for this style. Use one of: ${allowedCtaTypes.join(', ')}.`,
    offendingValue: ctaType,
  });
}
if (ctaType === 'none' && ask.questionCount > 0) {
  errors.push({
    rule: 'ctaMismatch',
    message: 'cta_type is "none" but the body asks a question. Drop the question or set the cta_type.',
  });
}

// Banned phrases (CEB + canon merged)
const allBanned = [
  ...(benchmarks.banned_words_and_phrases || []),
  ...(rules.additional_banned_phrases || []),
];
const banHits = findHits(combined, allBanned);
if (banHits.length > 0) {
  errors.push({
    rule: 'bannedWords',
    message: `Banned phrases present: ${banHits.join(', ')}.`,
    offendingValue: banHits.join(', '),
  });
}

const permissionToSendHits = findPermissionToSendPhrasing(combined);
if (permissionToSendHits.length > 0) {
  errors.push({
    rule: 'permissionToSendCta',
    message:
      'Body asks permission to send/share an asset or uses minutes as the CTA. Attach/link the useful thing instead.',
    offendingValue: permissionToSendHits.join(', '),
  });
}

const commaSplicedCtaHits = findCommaSplicedCtaPhrasing(body);
if (commaSplicedCtaHits.length > 0) {
  errors.push({
    rule: 'commaSplicedCta',
    message:
      'Do not comma-splice an asset statement into the ask. Give the asset its own line.',
    offendingValue: commaSplicedCtaHits.join(', '),
  });
}

const awkwardCoordinatedClauseHits = findAwkwardCoordinatedClause(body);
if (awkwardCoordinatedClauseHits.length > 0) {
  errors.push({
    rule: 'awkwardCoordinatedClause',
    message:
      'Copy has an awkward comma-plus-gerund clause. Rewrite as a direct sentence with one clear action or observation.',
    offendingValue: awkwardCoordinatedClauseHits.join(', '),
  });
}

const forcedEventPhrasingHits = findForcedEventPhrasing(
  combined,
  touch.eventName,
  touch.eventLocation,
);
if (forcedEventPhrasingHits.length > 0) {
  errors.push({
    rule: 'forcedEventPhrasing',
    message:
      'Event reference feels forced. Use the buyer situation as the reason to write; use the event naturally only when it helps the ask.',
    offendingValue: forcedEventPhrasingHits.join(', '),
  });
}

// Peer proof: anonymous only. Never name a customer.
const namedCustomerHits = findNamedCustomerProof(
  content,
  rules.peer_proof_rules,
  touch.eventName,
  (Array.isArray(touch.proofPoints) ? touch.proofPoints : []).join('\n'),
);
if (namedCustomerHits.length > 0) {
  errors.push({
    rule: 'namedCustomerProof',
    message:
      'Peer proof names a customer. Describe them instead ("a fintech team at Money20/20 last year", "a snack maker in Ohio").',
    offendingValue: namedCustomerHits.join(', '),
  });
}

const strictContext = touch.strictTruth === true;
const mergeSpec = rules.strict_context_rules?.apollo_merge_fields;
const mergeApplies =
  touch.apolloMergeFieldsRequired === true ||
  (strictContext &&
    Array.isArray(mergeSpec?.applies_to) &&
    mergeSpec.applies_to.includes(ruleKey));
const missingMergeFields = mergeApplies
  ? [
      ...findMissingMergeFields(body, mergeSpec?.required_fields || ['{{first_name}}']),
      ...findMissingMergeFields(combined, mergeSpec?.subject_or_body_fields || ['{{company}}']),
    ]
  : [];
if (missingMergeFields.length > 0) {
  errors.push({
    rule: 'missingMergeFields',
    message: `Copy must include sequencer merge fields: ${missingMergeFields.join(', ')} ({{company}} may sit in the subject).`,
    offendingValue: missingMergeFields.join(', '),
  });
}

const availableAssets = Array.isArray(touch.availableAssets)
  ? touch.availableAssets.filter(Boolean)
  : [];
const proofPoints = Array.isArray(touch.proofPoints)
  ? touch.proofPoints.filter(Boolean)
  : [];
const observedSignals = Array.isArray(touch.observedSignals)
  ? touch.observedSignals.filter(Boolean)
  : [];
const assetPromiseHits = findAssetPromisePhrasing(combined);
if (strictContext && assetPromiseHits.length > 0 && availableAssets.length === 0) {
  errors.push({
    rule: 'unsourcedAssetPromise',
    message:
      'Body promises or references an asset, but no availableAssets were supplied. Do not invent checklists, write-ups, or reports.',
    offendingValue: assetPromiseHits.join(', '),
  });
}

const proofClaimHits = findProofClaimPhrasing(combined);
if (strictContext && proofClaimHits.length > 0 && proofPoints.length === 0) {
  errors.push({
    rule: 'unsourcedProofClaim',
    message:
      'Body tells a peer story or before/after result, but no proofPoints were supplied. Never present an invented specific as fact.',
    offendingValue: proofClaimHits.join(', '),
  });
}

const observedSignalPatterns = (rules.observed_signal_regexes || []).map((source) => ({
  regex: new RegExp(source, 'i'),
}));
const observedSignalHits = patternHits(
  factualTriggerSentences(body, observedSignalPatterns).join('\n'),
  observedSignalPatterns,
);
const ungroundedSignalClaims =
  observedSignals.length > 0
    ? findUngroundedSignalClaims(
        body,
        observedSignalPatterns,
        observedSignals,
        rules.observed_signal_source_kinds,
      )
    : [];
if (strictContext && observedSignalHits.length > 0 && observedSignals.length === 0) {
  errors.push({
    rule: 'unsourcedTriggerClaim',
    message:
      'Body claims something they said, posted or are doing, but no observedSignals were supplied. Use a real signal or a plain situation trigger.',
    offendingValue: observedSignalHits.join(', '),
  });
} else if (strictContext && ungroundedSignalClaims.length > 0) {
  errors.push({
    rule: 'unsourcedTriggerClaim',
    message:
      'Body claims something they said, posted or are doing that none of the supplied observedSignals supports. Quote only what a signal says, from the same kind of source.',
    offendingValue: ungroundedSignalClaims.map((c) => c.slice(0, 100)).join(' / '),
  });
}

const eventPresenceHits = rules.event_presence_regex
  ? patternHits(body, [{ regex: new RegExp(rules.event_presence_regex, 'i') }])
  : [];
if (strictContext && eventPresenceHits.length > 0 && touch.senderAttending !== true) {
  errors.push({
    rule: 'unsourcedEventPresence',
    message:
      'Body offers to meet at the event, but sender attendance was not supplied (senderAttending: true). Drop the meetup line.',
    offendingValue: eventPresenceHits.join(', '),
  });
}

const previewSpec = rules.preview_line_rules;
const previewApplies = Boolean(
  Array.isArray(previewSpec?.applies_to) && previewSpec.applies_to.includes(ruleKey),
);
const previewSellerHits = previewApplies
  ? findSellerFirstPreviewPhrasing(
      body,
      previewSpec?.word_window ?? 18,
      previewSpec?.seller_pronouns_banned,
    )
  : [];
if (previewSellerHits.length > 0) {
  errors.push({
    rule: 'previewLineSellerFirst',
    message:
      'First inbox-preview words are seller-first. Open with their situation, not I/we/us.',
    offendingValue: previewSellerHits.join(', '),
  });
}

const previewEventHits = previewApplies
  ? findEventFirstPreviewPhrasing(
      body,
      touch.eventName,
      previewSpec?.event_first_word_window ?? 12,
    )
  : [];
if (previewEventHits.length > 0) {
  errors.push({
    rule: 'previewLineEventFirst',
    message:
      'First inbox-preview words are event-first. Open with their situation and use the event as supporting context.',
    offendingValue: previewEventHits.join(', '),
  });
}

const strictAngleDiversity = touch.strictAngleDiversity === true;
const currentPainAngle = touch.painAngle || touch.pain_angle;
const usedPainAngles = Array.isArray(touch.usedPainAngles || touch.used_pain_angles)
  ? touch.usedPainAngles || touch.used_pain_angles
  : [];
const reusedPainAngle = findReusedPainAngles(currentPainAngle, usedPainAngles, body);
const painAngleBodyMatches =
  !currentPainAngle || painAngleMatchesBody(currentPainAngle, combined);
if (strictAngleDiversity && !currentPainAngle) {
  errors.push({
    rule: 'missingPainAngle',
    message: 'Strict angle diversity requires a painAngle label for every touch.',
  });
}
if (strictAngleDiversity && currentPainAngle && !painAngleBodyMatches) {
  errors.push({
    rule: 'painAngleMismatch',
    message:
      'Touch declares a pain angle, but the copy does not visibly use that angle. Rewrite so the metadata and copy match.',
    offendingValue: painAngleLabel(currentPainAngle),
  });
}
if (strictAngleDiversity && reusedPainAngle.hits.length > 0) {
  errors.push({
    rule: 'painAngleReused',
    message:
      'Touch reuses a pain angle or angle vocabulary from an earlier sequence step. Pick a different problem, consequence, or useful thing.',
    offendingValue: reusedPainAngle.hits.join(', '),
  });
}

// LLM-cliche blocklist
const hardBans = {};
for (const cat of HARD_BAN_CATEGORIES) {
  const phrases = blocklist[cat];
  if (!phrases || !Array.isArray(phrases)) continue;
  const hits = findHits(combined, phrases);
  if (hits.length > 0) {
    hardBans[cat] = hits;
    errors.push({
      rule: `llmCliche:${cat}`,
      message: `LLM-cliche (${cat}) phrases present: ${hits.join(', ')}.`,
      offendingValue: hits.join(', '),
    });
  }
}
const softHits = (() => {
  const phrases = blocklist.hedge_softener_warnings;
  if (!phrases || !Array.isArray(phrases)) return [];
  return findHits(combined, phrases);
})();

// Pronoun ratio
const pronoun = youVsWe(content);
if (benchmarks.pronoun_ratio?.majority_you_your) {
  // A note with no pronouns can still be about them; fail only when "we" wins.
  const ratio = pronoun.we === 0 ? Infinity : pronoun.you / pronoun.we;
  if (pronoun.we > pronoun.you) {
    errors.push({
      rule: 'pronounRatio',
      message: `you/we pronoun ratio is ${ratio.toFixed(2)} (you=${pronoun.you}, we=${pronoun.we}); write about them, not you.`,
    });
  }
}

// Sentence-start capitalization in content lines.
if (content.trim().length > 0) {
  // "{{first_name}}, saw your post..." keeps a lowercase word after the comma.
  const checkedLines = parts.inlineOpener ? parts.contentLines.slice(1) : parts.contentLines;
  const lowerLineStarts = checkedLines.filter((line) => /^[a-z]/.test(line));
  const lowerStarts = content.match(/[.!?]\s+[a-z]/g) || [];
  if (lowerLineStarts.length > 0 || lowerStarts.length > 0) {
    errors.push({
      rule: 'sentenceCapitalization',
      message:
        'Capitalize the first letter of every sentence and line. Only subjects stay lowercase-ish.',
      offendingValue: [...lowerLineStarts, ...lowerStarts].join(' / '),
    });
  }
}

// Exclamation, emoji, em-dash
if (benchmarks.exclamation_marks_banned !== false && /[!]/.test(combined)) {
  errors.push({ rule: 'exclamationMark', message: 'No exclamation marks allowed.' });
}
if (benchmarks.emoji_banned !== false && /[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F6FF}]/u.test(combined)) {
  errors.push({ rule: 'emoji', message: 'No emoji allowed.' });
}
if (/—/.test(combined)) {
  errors.push({
    rule: 'emDash',
    message: 'Em-dash (—) found. Replace with comma, period, colon, or parens.',
  });
}

// Leading-question pattern
const lqSpec = rules.leading_question_pattern;
let hasLeadingQuestion = false;
if (lqSpec && lqSpec.fail) {
  const lqRegex = new RegExp(lqSpec.regex, lqSpec.flags || 'i');
  hasLeadingQuestion = lqRegex.test(body);
  if (hasLeadingQuestion) {
    errors.push({
      rule: 'leadingQuestion',
      message:
        'Body contains a leading / moon-and-stars question. Give something useful and use a soft ask, or none.',
    });
  }
}

// Specificity (event/persona/pain anchors)
const eventTokens = (touch.eventName || '')
  .toLowerCase()
  .split(/\s+/)
  .filter((t) => t.length > 3);
const priorityTokens = (touch.personaPriorities || [])
  .join(' ')
  .toLowerCase()
  .split(/\s+/)
  .filter((t) => t.length > 4);
const painTokens = (touch.personaPainPoints || [])
  .join(' ')
  .toLowerCase()
  .split(/\s+/)
  .filter((t) => t.length > 4);
const allTokens = [...eventTokens, ...priorityTokens, ...painTokens];
const combinedLower = lower(combined);
const specificityHits = allTokens.filter((t) => combinedLower.includes(t)).length;
if (allTokens.length > 0 && specificityHits === 0) {
  errors.push({
    rule: 'specificity',
    message: 'Touch lacks event-name / persona-priority / pain-point specificity.',
  });
}

// --- Output ----------------------------------------------------------------

const checks = {
  subjectWordCount: subjectWords,
  subjectTitleCaseHits,
  subjectClickbaitHits,
  subjectSpecificityHits,
  bodyWordCount: bodyWords,
  bodyCharCount: bodyChars,
  bodySentenceCount: bodySentences,
  bodyLineCount: parts.contentLines.length,
  maxWordsPerLine: readability.maxWordsPerLine,
  maxWordsPerSentence: readability.maxWordsPerSentence,
  canonicalTouchType: ruleKey,
  linkedinSubject: isLinkedIn ? subject : undefined,
  opener: parts.firstLine,
  signoff: parts.signoff || undefined,
  hasAsk: ask.questionCount > 0,
  askSentence: ask.askSentence || undefined,
  questionCount: ask.questionCount,
  meetingGrabHits,
  bannedClosingHits,
  bannedWordsFound: banHits,
  llmClicheHardBans: hardBans,
  llmClicheSoftWarnings: softHits,
  youVsWeRatio:
    pronoun.we === 0 ? (pronoun.you > 0 ? 99 : 0) : Number((pronoun.you / pronoun.we).toFixed(2)),
  hasLeadingQuestion,
  hasEmDash: /—/.test(combined),
  hasExclamation: /[!]/.test(combined),
  specificityHits,
  permissionToSendHits,
  forcedEventPhrasingHits,
  missingMergeFields,
  assetPromiseHits,
  proofClaimHits,
  namedCustomerHits,
  observedSignalHits,
  ungroundedSignalClaims,
  eventPresenceHits,
  previewSellerHits,
  previewEventHits,
  commaSplicedCtaHits,
  templateGreetingHits,
  awkwardCoordinatedClauseHits,
  painAngleLabel: currentPainAngle ? painAngleLabel(currentPainAngle) : undefined,
  reusedPainAngleHits: reusedPainAngle.hits,
  painAngleBodyOverlap: reusedPainAngle.bodyOverlap,
};

process.stdout.write(
  JSON.stringify(
    { isValid: errors.length === 0, errors, checks },
    null,
    2,
  ) + '\n',
);
