export type EventContext = {
  name: string;
  dates: string;
  startDate?: string; // YYYY-MM-DD, used for date-aware cadence planning.
  endDate?: string; // YYYY-MM-DD.
  location: string;
  agendaTitles: string[];
  speakers: string[];
  exhibitorList: string[];
};

export type CompanyICP = {
  industry: string;
  sizeRange: string;
  website?: string;
  productSummary?: string;
  proofPoints?: string[];
  availableAssets?: string[];
  personas: AttendeePersona[];
};

export type AttendeePersona = {
  personaId: string; // Unique ID for this persona, deterministically generated.
  role: string;
  seniority:
    | 'junior'
    | 'mid-level'
    | 'senior'
    | 'lead'
    | 'executive'
    | 'manager'
    | 'other'
    | 'unknown';
  company?: string;
  buyerJob?: string;
  currentWorkaround?: string;
  hiddenRisk?: string;
  objections?: string[];
  proofPoints?: string[];
  availableAssets?: string[];
  // Real, checkable things the buyer or their team said or did (a webinar
  // remark, a post, a hire). Triggers that quote them need a source here.
  observedSignals?: string[];
  priorities: string[];
  painPoints: string[];
  exampleTitles: string[];
};

export type PainAngle = {
  label: string;
  sourcePain?: string;
  mechanism?: string;
  costOfInaction?: string;
};

export const CTA_TYPES = [
  'make_offer',
  'ask_for_interest',
  'ask_for_problem',
  'ask_for_meeting',
  'none',
] as const;

export type CTAType = (typeof CTA_TYPES)[number];

export type ValidationError = {
  rule: string;
  message: string;
  offendingValue?: string;
};

export type ValidationResult = {
  isValid: boolean;
  errors: ValidationError[];
};

export type TimelineTouchpoint = {
  offset_days: number;
  channel: 'email' | 'linkedin';
  touch_slot: number;
};

// Counters and hit lists reported by scripts/validate-touch.mjs, the one
// canonical validator. Extra keys from newer validator versions pass through.
export type TouchChecks = {
  subjectWordCount: number;
  subjectTitleCaseHits?: string[];
  subjectClickbaitHits?: string[];
  subjectSpecificityHits?: string[];
  bodyWordCount: number;
  bodyCharCount: number;
  bodySentenceCount: number;
  bodyLineCount?: number;
  maxWordsPerLine?: number;
  maxWordsPerSentence?: number;
  canonicalTouchType?: string;
  linkedinSubject?: string;
  opener?: string;
  signoff?: string;
  hasAsk?: boolean;
  askSentence?: string;
  questionCount?: number;
  meetingGrabHits?: string[];
  bannedClosingHits?: string[];
  bannedWordsFound: string[];
  llmClicheHardBans?: Record<string, string[]>;
  llmClicheSoftWarnings?: string[];
  youVsWeRatio: number;
  hasLeadingQuestion?: boolean;
  hasEmDash: boolean;
  hasExclamation: boolean;
  specificityHits: number;
  permissionToSendHits?: string[];
  forcedEventPhrasingHits?: string[];
  missingMergeFields?: string[];
  assetPromiseHits?: string[];
  proofClaimHits?: string[];
  namedCustomerHits?: string[];
  observedSignalHits?: string[];
  eventPresenceHits?: string[];
  previewSellerHits?: string[];
  previewEventHits?: string[];
  commaSplicedCtaHits?: string[];
  templateGreetingHits?: string[];
  awkwardCoordinatedClauseHits?: string[];
  painAngleLabel?: string;
  reusedPainAngleHits?: string[];
  painAngleBodyOverlap?: number;
  [key: string]: unknown;
};

export type OutreachTouch = {
  send_at_offset_days: number;
  channel: 'email' | 'linkedin';
  touch_type: string;
  subject: string;
  body: string;
  pain_angle?: PainAngle;
  word_count: number;
  cta_type: CTAType;
  checks: TouchChecks;
  validation_errors?: ValidationError[];
  quality_flag?: 'rules_violated';
  judge?: JudgeVerdict;
};

// Optional second opinion from a small model on tone: earned, contextual,
// non-pushy. Runs only after the deterministic validator passes.
export type JudgeVerdict = {
  pass: boolean;
  score: number; // 0-5
  reasons: string[];
  model?: string;
};

export type OutreachSequence = {
  personaId: string;
  touches: OutreachTouch[];
  leadTimeWeeks: number;
  channels: ('email' | 'linkedin')[];
  touchCount?: number;
  minGapDays?: number;
  today?: string;
};

export type SequencerOutput = {
  sequencesByPersona: { [personaId: string]: OutreachSequence };
};

export type SequenceParams = {
  leadTimeWeeks: number; // 1-8, default 4
  channels: ('email' | 'linkedin')[];
  touchCount?: number;
  minGapDays?: number; // Default 4. Adjacent steps should not be closer.
  today?: string; // YYYY-MM-DD. Defaults to the active session date in skill usage.
  includeDayOf?: boolean;
  includePostEvent?: boolean;
  preEventOnly?: boolean;
  sendingIdentity: {
    name: string;
    title: string;
    company: string;
    voiceSample?: string;
  };
  // True only when the sender confirmed they will be at the event. Unlocks
  // one meetup line ("We'll both be at ... Worth a coffee there?").
  senderAttending?: boolean;
  // Strict mode rejects unsourced proof, assets, triggers and meetups.
  strictTruth?: boolean;
};

export type RawEventContext = { html_content: string };
export type RawCompanyICP = { company_url: string };
