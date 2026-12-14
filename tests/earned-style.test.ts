import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

type TouchResult = {
  isValid: boolean;
  errors: { rule: string; message: string }[];
  checks: Record<string, unknown>;
};

function runTouch(payload: Record<string, unknown>): TouchResult {
  const result = spawnSync('node', ['scripts/validate-touch.mjs', '--stdin'], {
    input: JSON.stringify(payload),
    encoding: 'utf-8',
  });
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as TouchResult;
}

const rules = (parsed: TouchResult) => parsed.errors.map((e) => e.rule);
const body = (...lines: string[]) => lines.join('\n\n');

const HALDEN = {
  subject: 'changeovers @ {{company}}',
  body: body(
    '{{first_name}},',
    "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.",
    'A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.',
    'Their two-page changeover checklist is attached.',
    "We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?",
    '- Megan',
  ),
  channel: 'email',
  touch_type: 'cold_email_first_touch',
  cta_type: 'ask_for_interest',
  eventName: 'Northgate Packaging Expo',
  personaPriorities: ['cut changeover time on the Leeds line'],
  personaPainPoints: ['90-minute changeovers force a weekend shift'],
};

const HALDEN_SOURCES = {
  strictTruth: true,
  observedSignals: [
    'Ines said on the webinar last month that Leeds line changeovers take 90 minutes and a weekend shift is being added',
  ],
  proofPoints: [
    'A snack maker in Ohio staged film and labels before the line stopped; changeovers dropped to 35 minutes without the extra shift',
  ],
  availableAssets: ['two-page changeover checklist'],
  senderAttending: true,
};

const SHORT = {
  ...HALDEN,
  body: body(
    '{{first_name}},',
    'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
    'Staging film and labels before the line stops is the cheapest place to win that time back.',
    'Worth a look before you staff the extra shift?',
    '- Megan',
  ),
};

describe('gold example', () => {
  it('passes the strict validator when its sources are supplied', () => {
    const parsed = runTouch({ ...HALDEN, ...HALDEN_SOURCES });
    expect(parsed.errors).toEqual([]);
    expect(parsed.checks.signoff).toBe('- Megan');
    expect(parsed.checks.askSentence).toBe('Worth a coffee there?');
  });

  it('fails strict truth on each unsourced claim', () => {
    const parsed = runTouch({ ...HALDEN, strictTruth: true });
    expect(rules(parsed)).toEqual(
      expect.arrayContaining([
        'unsourcedAssetPromise',
        'unsourcedProofClaim',
        'unsourcedTriggerClaim',
        'unsourcedEventPresence',
      ]),
    );
  });

  it('only allows the meetup line when the sender is attending', () => {
    const parsed = runTouch({ ...HALDEN, ...HALDEN_SOURCES, senderAttending: false });
    expect(rules(parsed)).toEqual(['unsourcedEventPresence']);
  });
});

describe('subject lines', () => {
  it('accepts short, specific, lowercase-ish subjects with "@" and a number', () => {
    expect(runTouch({ ...SHORT, subject: 'leeds changeovers @ {{company}}' }).isValid).toBe(true);
    expect(runTouch({ ...SHORT, subject: 'q3 changeovers' }).isValid).toBe(true);
  });

  it('rejects fake replies and forwards', () => {
    for (const subject of ['Re: changeovers', 'FW: changeovers', 'fwd: changeovers']) {
      expect(rules(runTouch({ ...SHORT, subject })), subject).toContain('subjectFakeReply');
    }
  });

  it('rejects clickbait', () => {
    for (const subject of ['quick question', '2x faster changeovers', 'changeovers?', 'act now']) {
      expect(rules(runTouch({ ...SHORT, subject })), subject).toContain('subjectClickbait');
    }
  });

  it('rejects Title Case and long subjects', () => {
    expect(rules(runTouch({ ...SHORT, subject: 'Faster Changeovers For Your Line' }))).toContain(
      'subjectTitleCase',
    );
    expect(
      rules(runTouch({ ...SHORT, subject: 'how the leeds line could get changeovers down this year' })),
    ).toContain('subjectWordCount');
  });

  it('rejects subjects with nothing about their event or situation', () => {
    expect(rules(runTouch({ ...SHORT, subject: 'following up' }))).toContain('subjectGeneric');
  });
});

describe('asks', () => {
  it('allows a touch with no ask at all', () => {
    const parsed = runTouch({
      ...SHORT,
      cta_type: 'none',
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'Staging film and labels before the line stops is the cheapest place to win that time back.',
        '- Megan',
      ),
    });
    expect(parsed.errors).toEqual([]);
    expect(parsed.checks.hasAsk).toBe(false);
  });

  it('no longer requires an illumination question or a lean-back CTA', () => {
    const parsed = runTouch(SHORT);
    expect(rules(parsed)).not.toContain('illuminationQuestion');
    expect(rules(parsed)).not.toContain('clearCta');
    expect(parsed.isValid).toBe(true);
  });

  it('rejects stacked questions and an ask that is not the last line', () => {
    const parsed = runTouch({
      ...SHORT,
      body: body(
        '{{first_name}},',
        'How long do changeovers on your Leeds line take today?',
        'Is a weekend shift really the fix?',
        'Staging film and labels before the line stops wins most of that time back.',
        '- Megan',
      ),
    });
    expect(rules(parsed)).toEqual(expect.arrayContaining(['tooManyQuestions', 'askNotLast']));
  });

  it('rejects meeting grabs', () => {
    for (const ask of [
      'Do you have 15 minutes on Tuesday?',
      'Can we book a call next week?',
      'Are you free Thursday afternoon?',
    ]) {
      const parsed = runTouch({
        ...SHORT,
        body: body(
          '{{first_name}},',
          'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
          'Staging film and labels before the line stops is the cheapest place to win that time back.',
          ask,
          '- Megan',
        ),
      });
      expect(rules(parsed), ask).toContain('meetingGrab');
    }
  });

  it('rejects a cta_type outside make_offer, ask_for_interest and none', () => {
    expect(rules(runTouch({ ...SHORT, cta_type: 'ask_for_meeting' }))).toContain('ctaType');
  });
});

describe('phone readability', () => {
  it('rejects a wall of text', () => {
    const parsed = runTouch({
      ...SHORT,
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes and a weekend shift is the usual fix when demand climbs, but staging film and labels before the line stops is the cheapest place to win that time back, which is what most packaging teams try first.',
        '- Megan',
      ),
    });
    expect(rules(parsed)).toEqual(expect.arrayContaining(['wallOfText', 'longSentence']));
  });

  it('reports line and sentence sizes', () => {
    const parsed = runTouch(SHORT);
    expect(parsed.checks.bodyLineCount).toBe(3);
    expect(parsed.checks.maxWordsPerLine).toBeLessThanOrEqual(32);
  });
});

describe('opener and sign-off', () => {
  it('requires "{{first_name}}," on its own line for email', () => {
    const parsed = runTouch({
      ...SHORT,
      body: SHORT.body.replace('{{first_name}},\n\n', '{{first_name}}, '),
    });
    expect(rules(parsed)).toContain('openerOwnLine');
  });

  it('rejects "Hi", "Hey" and "Dear" openers', () => {
    for (const opener of ['Hi {{first_name}},', 'Hey {{first_name}},', 'Dear {{first_name}},']) {
      const parsed = runTouch({ ...SHORT, body: SHORT.body.replace('{{first_name}},', opener) });
      expect(rules(parsed), opener).toContain('templateGreeting');
    }
  });

  it('requires "- Name" and rejects closing formulas and title blocks', () => {
    const noSignoff = runTouch({ ...SHORT, body: SHORT.body.replace('\n\n- Megan', '') });
    expect(rules(noSignoff)).toContain('missingSignoff');

    const regards = runTouch({
      ...SHORT,
      body: SHORT.body.replace('- Megan', 'Best regards,\nMegan Shaw\nHead of Sales, Acme'),
    });
    expect(rules(regards)).toEqual(expect.arrayContaining(['bannedClosing', 'missingSignoff']));
  });

  it('accepts a {{sender_first_name}} merge field as the sign-off', () => {
    const parsed = runTouch({ ...SHORT, body: SHORT.body.replace('- Megan', '- {{sender_first_name}}') });
    expect(parsed.isValid).toBe(true);
  });
});

describe('peer proof', () => {
  it('rejects a named customer, even with a source', () => {
    const parsed = runTouch({
      ...SHORT,
      proofPoints: ['Nestle cut changeovers to 35 minutes'],
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'Customers like Nestle cut that to 35 minutes by staging film before the line stopped.',
        'Worth a look before you staff the extra shift?',
        '- Megan',
      ),
    });
    expect(rules(parsed)).toContain('namedCustomerProof');
  });

  it('accepts anonymous peer proof that matches a supplied proof point', () => {
    const parsed = runTouch({
      ...SHORT,
      strictTruth: true,
      proofPoints: [
        'A snack maker in Ohio staged film and labels before the line stopped; changeovers dropped to 35 minutes',
      ],
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'A snack maker in Ohio started staging film and labels before the line stopped, and changeovers dropped to 35 minutes.',
        'Worth a look before you staff the extra shift?',
        '- Megan',
      ),
    });
    expect(parsed.errors).toEqual([]);
  });

  it('rejects invented anonymous proof in strict mode', () => {
    const parsed = runTouch({
      ...SHORT,
      strictTruth: true,
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'A snack maker in Ohio started staging film and labels before the line stopped, and changeovers dropped to 35 minutes.',
        'Worth a look before you staff the extra shift?',
        '- Megan',
      ),
    });
    expect(rules(parsed)).toContain('unsourcedProofClaim');
  });
});

describe('review follow-ups', () => {
  it('accepts sender names in any script and with apostrophes or initials', () => {
    for (const name of ['José', 'François', "O'Neil", 'AJ', 'Jean-Luc', 'Zoë']) {
      const parsed = runTouch({ ...SHORT, body: SHORT.body.replace('- Megan', `- ${name}`) });
      expect(parsed.errors, name).toEqual([]);
      expect(parsed.checks.signoff, name).toBe(`- ${name}`);
    }
  });

  it('rejects copy that follows the ask on the last line', () => {
    const parsed = runTouch({
      ...SHORT,
      body: SHORT.body.replace(
        'Worth a look before you staff the extra shift?',
        'Worth a look? Your team can use it today.',
      ),
    });
    expect(rules(parsed)).toContain('askNotLast');
  });

  it('flags a single named customer followed by a result', () => {
    const parsed = runTouch({
      ...SHORT,
      body: body(
        '{{first_name}},',
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'Nestle cut changeovers to 35 minutes by staging film before the line stopped.',
        'Worth a look before you staff the extra shift?',
        '- Megan',
      ),
    });
    expect(rules(parsed)).toContain('namedCustomerProof');
  });

  it('does not read sentence-opening pronouns or metric nouns as customer names', () => {
    for (const line of [
      'Changeovers dropped to 35 minutes once film was staged early.',
      'Downtime dropped by a third once film was staged early.',
      'They cut changeovers to 35 minutes by staging film early.',
    ]) {
      const parsed = runTouch({
        ...SHORT,
        body: body(
          '{{first_name}},',
          'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
          line,
          'Worth a look before you staff the extra shift?',
          '- Megan',
        ),
      });
      expect(rules(parsed), line).not.toContain('namedCustomerProof');
    }
  });

  const HIRING = {
    subject: 'chargeback reviews @ {{company}}',
    body: body(
      '{{first_name}},',
      'Your fraud team posted two analyst roles last month, both for manual chargeback review.',
      'Most of that queue is low-value disputes that rarely change the outcome.',
      'Worth a look before you fill the roles?',
      '- Maya',
    ),
    channel: 'email',
    touch_type: 'cold_email_first_touch',
    cta_type: 'ask_for_interest',
    eventName: 'Money20/20 Europe 2026',
    personaPriorities: ['chargeback review capacity'],
    personaPainPoints: ['manual chargeback review queue'],
    strictTruth: true,
  };

  it('treats a job-listing claim as a trigger that needs a source', () => {
    expect(rules(runTouch(HIRING))).toContain('unsourcedTriggerClaim');
    const sourced = runTouch({
      ...HIRING,
      observedSignals: ['fraud team posted two analyst roles last month for manual chargeback review'],
    });
    expect(sourced.errors).toEqual([]);
  });

  it('does not let unrelated research clear an invented claim', () => {
    const parsed = runTouch({
      ...HIRING,
      body: HIRING.body.replace(
        'Your fraud team posted two analyst roles last month, both for manual chargeback review.',
        'You said on your webinar last month that manual review is eating your margins.',
      ),
      observedSignals: ['fraud team posted two analyst roles last month for manual chargeback review'],
    });
    expect(rules(parsed)).toContain('unsourcedTriggerClaim');
    expect(parsed.checks.ungroundedSignalClaims).toHaveLength(1);
  });

  it('treats present-tense attendance and a hello ask as a meetup line', () => {
    for (const line of ["I'm at Northgate all week. Worth a hello after it?", 'Worth a hello at the expo?']) {
      const parsed = runTouch({
        ...SHORT,
        strictTruth: true,
        senderAttending: false,
        body: SHORT.body.replace('Worth a look before you staff the extra shift?', line),
      });
      expect(rules(parsed), line).toContain('unsourcedEventPresence');
      const attending = runTouch({
        ...SHORT,
        strictTruth: true,
        senderAttending: true,
        body: SHORT.body.replace('Worth a look before you staff the extra shift?', line),
      });
      expect(rules(attending), line).not.toContain('unsourcedEventPresence');
    }
  });

  it('does not read a query string in a supplied link as a question', () => {
    const withLink = (url: string) =>
      runTouch({
        ...SHORT,
        body: SHORT.body.replace(
          'Worth a look before you staff the extra shift?',
          `The changeover checklist is at ${url}\n\nWorth a look before you staff the extra shift?`,
        ),
      });
    const plain = withLink('https://example.com/checklist');
    const query = withLink('https://example.com/checklist?source=expo&step=2');
    expect(plain.errors).toEqual([]);
    expect(query.errors).toEqual([]);
    expect(query.checks.questionCount).toBe(1);
    expect(query.checks.bodySentenceCount).toBe(plain.checks.bodySentenceCount);
  });

  it('treats conditional advice as advice, and a past-tense peer story as proof', () => {
    const withLine = (line: string) =>
      runTouch({
        ...SHORT,
        strictTruth: true,
        body: SHORT.body.replace(
          'Worth a look before you staff the extra shift?',
          `${line}\n\nWorth a look before you staff the extra shift?`,
        ),
      });
    const advice = withLine(
      'If a team started staging film before the line stopped, changeovers could be shorter.',
    );
    expect(rules(advice)).not.toContain('unsourcedProofClaim');
    const story = withLine('A team started staging film before the line stopped, and changeovers dropped.');
    expect(rules(story)).toContain('unsourcedProofClaim');
  });

  it('treats a conditional situation as a situation trigger, and a stated hire as a claim', () => {
    const opener = (line: string) =>
      runTouch({
        ...SHORT,
        strictTruth: true,
        body: SHORT.body.replace(
          'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
          line,
        ),
      });
    for (const line of [
      "If you're hiring operators to cover 90-minute changeovers, staging film before the line stops could save that shift.",
      'When your team is hiring for changeovers, staging film before the line stops can save that shift.',
    ]) {
      expect(rules(opener(line)), line).not.toContain('unsourcedTriggerClaim');
    }
    expect(
      rules(opener("You're hiring operators to cover 90-minute changeovers on the Leeds line.")),
    ).toContain('unsourcedTriggerClaim');
    expect(
      rules(opener('When Ines said on your webinar that changeovers take 90 minutes, the shift cost stood out.')),
    ).toContain('unsourcedTriggerClaim');
  });

  it('treats a noticed claim about {{company}} as a trigger that needs a source', () => {
    const parsed = runTouch({
      ...SHORT,
      strictTruth: true,
      body: SHORT.body.replace(
        'Changeovers on your Leeds line take 90 minutes, and a weekend shift is the usual fix when demand climbs.',
        'I noticed {{company}} opened a new Leeds line last month.',
      ),
    });
    expect(rules(parsed)).toContain('unsourcedTriggerClaim');
  });

  it('reads process nouns as common nouns and keeps real names failing', () => {
    const proofLine = (line: string, proofPoints: string[]) =>
      runTouch({
        ...SHORT,
        strictTruth: true,
        proofPoints,
        body: SHORT.body.replace(
          'Worth a look before you staff the extra shift?',
          `${line}\n\nWorth a look before you staff the extra shift?`,
        ),
      });
    for (const [line, source] of [
      [
        'Staging cut changeovers to 35 minutes without adding a weekend shift.',
        'Staging cut changeovers to 35 minutes without adding a weekend shift',
      ],
      ['Automation cut changeovers to 35 minutes at a snack plant.', 'Automation cut changeovers to 35 minutes at a snack plant'],
      ['Prep cut changeovers to 35 minutes.', 'prep work before the stop cut changeovers to 35 minutes'],
    ]) {
      expect(rules(proofLine(line, [source])), line).not.toContain('namedCustomerProof');
    }
    for (const name of ['Nestle', 'PayPal', 'Klarna']) {
      const line = `${name} cut changeovers to 35 minutes.`;
      expect(rules(proofLine(line, [`${name} cut changeovers to 35 minutes`])), line).toContain(
        'namedCustomerProof',
      );
    }
  });

  it("reads a peer's hiring as proof, and the buyer's hiring as a trigger", () => {
    const line = (text: string, extra: Record<string, unknown> = {}) =>
      runTouch({
        ...SHORT,
        strictTruth: true,
        ...extra,
        body: SHORT.body.replace(
          'Worth a look before you staff the extra shift?',
          `${text}\n\nWorth a look before you staff the extra shift?`,
        ),
      });
    const peer = 'A snack maker in Ohio is hiring operators after moving to a second shift.';
    expect(rules(line(peer, { proofPoints: [peer] }))).not.toContain('unsourcedTriggerClaim');
    for (const buyer of [
      'Your plant team is hiring operators for a second shift.',
      'The {{company}} ops team posted three operator roles this month.',
    ]) {
      expect(rules(line(buyer)), buyer).toContain('unsourcedTriggerClaim');
    }
  });
});
