// Dry-run scenarios for generateSequence(). Each scenario pairs real-looking
// inputs with drafts written to the gold example, keyed by touch slot, so the
// full pipeline (timeline, briefs, prompts, validator, judge hook) runs
// without a model. Companies, people and results are illustrative.

import type { CompanyICP, EventContext, PainAngle, SequenceParams } from '../../src/types/index.js';
import type { LLMTouch } from '../../src/llm/schemas.js';

export type SampleScenario = {
  id: string;
  title: string;
  event: EventContext;
  icp: CompanyICP;
  params: SequenceParams;
  touches: Record<number, LLMTouch>;
};

const lines = (...parts: string[]) => parts.join('\n\n');
const angle = (label: string, sourcePain: string): PainAngle => ({ label, sourcePain });

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'packaging-expo-exhibitor',
    title: 'Packaging line software at a regional packaging expo (sender attending)',
    event: {
      name: 'Northgate Packaging Expo 2027',
      dates: 'March 12-14, 2027',
      startDate: '2027-03-12',
      endDate: '2027-03-14',
      location: 'Birmingham, UK',
      agendaTitles: ['Faster changeovers on mixed-SKU lines', 'Labour planning for food plants'],
      speakers: [],
      exhibitorList: [],
    },
    icp: {
      industry: 'Food and beverage manufacturing',
      sizeRange: '200-2,000 employees',
      proofPoints: [
        'A snack maker in Ohio staged film and labels before the line stopped; changeovers dropped to 35 minutes without the extra shift',
      ],
      availableAssets: ['two-page changeover checklist'],
      personas: [
        {
          personaId: 'plant_ops_director',
          role: 'Director of Plant Operations',
          seniority: 'executive',
          buyerJob: 'hit volume targets on the Leeds line without adding shifts',
          currentWorkaround: 'senior operators run changeovers from memory',
          hiddenRisk: 'a weekend shift becomes permanent cost',
          priorities: ['cut changeover time on the Leeds line', 'avoid a permanent weekend shift'],
          painPoints: [
            'mixed-SKU line planning',
            '90-minute changeovers on the Leeds line',
            'weekend shift added to keep up with demand',
            'changeover know-how lives with two senior operators',
            'film and label staging starts after the line stops',
          ],
          observedSignals: [
            'company ran a webinar last month on running mixed-SKU lines',
            'Ines said on the webinar last month that Leeds line changeovers take 90 minutes and a weekend shift is being added',
          ],
          exampleTitles: ['Director of Plant Operations', 'Head of Manufacturing'],
        },
      ],
    },
    params: {
      leadTimeWeeks: 3,
      channels: ['email', 'linkedin'],
      touchCount: 4,
      minGapDays: 4,
      today: '2027-02-15',
      includePostEvent: true,
      senderAttending: true,
      sendingIdentity: { name: 'Megan Shaw', title: 'Account Executive', company: 'Linewise' },
    },
    touches: {
      1: {
        subject: '',
        body: '{{first_name}}, the {{company}} webinar on running mixed-SKU lines was one of the more honest takes on plant planning this year. Open to connecting?',
        cta_type: 'ask_for_interest',
        pain_angle: angle('mixed-SKU planning', 'mixed-SKU line planning'),
      },
      2: {
        subject: 'changeovers @ {{company}}',
        body: lines(
          '{{first_name}},',
          "Ines said on your webinar last month that changeovers on your Leeds line take 90 minutes, and that you're adding a weekend shift to keep up.",
          'A snack maker in Ohio had the same problem last year. They started staging film and labels before the line stopped, and changeovers dropped to 35 minutes without the extra shift.',
          'Their two-page changeover checklist is attached.',
          "We'll both be at Northgate Packaging Expo on the 12th. Worth a coffee there?",
          '- Megan',
        ),
        cta_type: 'ask_for_interest',
        pain_angle: angle('weekend shift cost', 'weekend shift added to keep up with demand'),
      },
      3: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'If the changeover know-how at {{company}} still lives with two senior operators, the session on mixed-SKU changeovers today is the one to catch.',
          "I'm at Northgate all week. Worth a hello after it?",
        ),
        cta_type: 'ask_for_interest',
        pain_angle: angle('operator know-how', 'changeover know-how lives with two senior operators'),
      },
      4: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'Now that Northgate is done, the film and label staging question is probably back on the planning list at {{company}}.',
          'The two-page changeover checklist is linked below, in case it helps before that call.',
          '- Megan',
        ),
        cta_type: 'none',
        pain_angle: angle('film staging timing', 'film and label staging starts after the line stops'),
      },
    },
  },
  {
    id: 'money2020-fraud-ops',
    title: 'Dispute automation for a neobank fraud team at Money20/20 Europe (sender not attending)',
    event: {
      name: 'Money20/20 Europe 2027',
      dates: 'June 1-3, 2027',
      startDate: '2027-06-01',
      endDate: '2027-06-03',
      location: 'Amsterdam',
      agendaTitles: ['Dispute automation in practice', 'Instant payments fraud'],
      speakers: [],
      exhibitorList: [],
    },
    icp: {
      industry: 'Payments and fintech',
      sizeRange: '500-5,000 employees',
      proofPoints: [
        'A fintech team at Money20/20 last year moved low-value disputes to auto-accept rules and the review queue dropped by half without new hires',
      ],
      availableAssets: ['starter auto-accept rule set'],
      personas: [
        {
          personaId: 'head_fraud_ops',
          role: 'Head of Fraud Operations',
          seniority: 'executive',
          buyerJob: 'keep the chargeback queue under control without growing headcount',
          currentWorkaround: 'analysts review every dispute by hand',
          hiddenRisk: 'review cost exceeds the value of low disputes',
          priorities: ['chargeback review capacity', 'dispute automation'],
          painPoints: [
            'SCA exceptions split across queues',
            'manual chargeback review queue',
            'instant payment fraud rises with faster rails',
            'low-value disputes cost more to review than to refund',
            'auto-accept rules take weeks to draft',
          ],
          observedSignals: [
            'engineering post on moving SCA exceptions into one queue',
            'fraud team posted two analyst roles last month for manual chargeback review',
          ],
          exampleTitles: ['Head of Fraud Operations', 'Director of Disputes'],
        },
      ],
    },
    params: {
      leadTimeWeeks: 4,
      channels: ['email', 'linkedin'],
      touchCount: 5,
      minGapDays: 4,
      today: '2027-05-03',
      includeDayOf: true,
      includePostEvent: true,
      senderAttending: false,
      sendingIdentity: { name: 'Maya Reyes', title: 'Account Executive', company: 'Northstar Ledger' },
    },
    touches: {
      1: {
        subject: '',
        body: '{{first_name}}, the {{company}} engineering post on moving SCA exceptions into one queue was a clear write-up. Open to connecting?',
        cta_type: 'ask_for_interest',
        pain_angle: angle('sca exception queue', 'SCA exceptions split across queues'),
      },
      2: {
        subject: 'chargeback reviews @ {{company}}',
        body: lines(
          '{{first_name}},',
          'Your fraud team posted two analyst roles last month, both for manual chargeback review.',
          'A fintech team at Money20/20 last year was hiring for the same work. They moved low-value disputes to auto-accept rules, and the review queue dropped by half without new hires.',
          'The rule set they started with is linked below.',
          'Worth a look before you fill the roles?',
          '- Maya',
        ),
        cta_type: 'ask_for_interest',
        pain_angle: angle('manual review queue', 'manual chargeback review queue'),
      },
      3: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'If you catch one session today, the instant payments fraud session is the one closest to what faster rails mean for {{company}}.',
        ),
        cta_type: 'none',
        pain_angle: angle('faster rails fraud', 'instant payment fraud rises with faster rails'),
      },
      4: {
        subject: 'low-value disputes @ {{company}}',
        body: lines(
          '{{first_name}},',
          'One point from Money20/20 worth passing on: most low-value disputes cost more to review than to refund.',
          'If that holds in your queue, it changes how many of those analyst roles you need.',
          '- Maya',
        ),
        cta_type: 'none',
        pain_angle: angle('refund versus review cost', 'low-value disputes cost more to review than to refund'),
      },
      5: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'The starter auto-accept rule set is linked below, in case it saves your team at {{company}} a week of drafting.',
          'Worth a look before the roles are filled?',
        ),
        cta_type: 'ask_for_interest',
        pain_angle: angle('rule drafting time', 'auto-accept rules take weeks to draft'),
      },
    },
  },
  {
    id: 'rsac-help-desk-resets',
    title: 'Help-desk identity checks for an insurer around RSAC (email only, not attending)',
    event: {
      name: 'RSAC 2027',
      dates: 'April 26-29, 2027',
      startDate: '2027-04-26',
      endDate: '2027-04-29',
      location: 'San Francisco, CA',
      agendaTitles: ['Help desk social engineering: the reset call', 'Phishing-resistant MFA at scale'],
      speakers: [],
      exhibitorList: [],
    },
    icp: {
      industry: 'Insurance',
      sizeRange: '1,000-10,000 employees',
      proofPoints: [
        'A regional insurer moved help-desk resets to verified video ID checks and reset escalations dropped by a third in one quarter',
      ],
      availableAssets: ['help-desk reset runbook'],
      personas: [
        {
          personaId: 'it_service_desk_director',
          role: 'Director of IT Service Desk',
          seniority: 'executive',
          buyerJob: 'finish the phishing-resistant MFA rollout without help-desk loopholes',
          currentWorkaround: 'agents fall back to SMS codes when a caller lost their phone',
          hiddenRisk: 'the reset call becomes the easiest way in',
          priorities: ['phishing-resistant MFA rollout', 'help-desk reset security'],
          painPoints: [
            'help desk falls back to SMS resets',
            'reset call social engineering talks at the event',
            'reset volume spikes after every password policy change',
          ],
          exampleTitles: ['Director of IT Service Desk', 'Head of End User Services'],
        },
      ],
    },
    params: {
      leadTimeWeeks: 3,
      channels: ['email'],
      touchCount: 3,
      minGapDays: 4,
      today: '2027-04-05',
      includePostEvent: true,
      senderAttending: false,
      sendingIdentity: { name: 'Dan Okafor', title: 'Account Executive', company: 'Keystep' },
    },
    touches: {
      1: {
        subject: 'sms resets @ {{company}}',
        body: lines(
          '{{first_name}},',
          'Phishing-resistant MFA only holds if the help desk stops issuing SMS resets to whoever calls in without their phone.',
          'A regional insurer moved those resets to verified video ID checks, and reset escalations dropped by a third in one quarter.',
          'Their help-desk reset runbook is attached.',
          'Worth a look for your rollout?',
          '- Dan',
        ),
        cta_type: 'ask_for_interest',
        pain_angle: angle('sms reset fallback', 'help desk falls back to SMS resets'),
      },
      2: {
        subject: 'reset call talks @ rsac',
        body: lines(
          '{{first_name}},',
          'The RSAC agenda this week has a talk on help desk social engineering and the reset call, the part of an MFA rollout callers can still talk their way around.',
          'It is worth the hour if resets are on the {{company}} list.',
          '- Dan',
        ),
        cta_type: 'none',
        pain_angle: angle('reset call talks', 'reset call social engineering talks at the event'),
      },
      3: {
        subject: 'reset volume @ {{company}}',
        body: lines(
          '{{first_name}},',
          'One thing worth planning for after RSAC: reset volume spikes after every password policy change, and that is when impostor calls get through.',
          'If you have a policy change coming, it may be worth staffing the desk for it.',
          '- Dan',
        ),
        cta_type: 'none',
        pain_angle: angle('policy change spikes', 'reset volume spikes after every password policy change'),
      },
    },
  },
  {
    id: 'health-it-prior-auth',
    title: 'Prior authorization automation for a health system (LinkedIn only)',
    event: {
      name: 'Midwest Health IT Summit 2027',
      dates: 'March 9-11, 2027',
      startDate: '2027-03-09',
      endDate: '2027-03-11',
      location: 'Chicago, IL',
      agendaTitles: ['Prior authorization when payer rules change', 'Revenue cycle staffing'],
      speakers: [],
      exhibitorList: [],
    },
    icp: {
      industry: 'Healthcare providers',
      sizeRange: '2,000-20,000 employees',
      proofPoints: [
        'A two-hospital system in Wisconsin started checking payer rules at scheduling instead of at submission and auth denials fell 30 percent in two quarters',
      ],
      availableAssets: ['payer rule checklist for scheduling staff'],
      personas: [
        {
          personaId: 'vp_revenue_cycle',
          role: 'VP Revenue Cycle',
          seniority: 'executive',
          buyerJob: 'clear the prior authorization backlog without delaying procedures',
          currentWorkaround: 'specialists re-key payer portal data by hand',
          hiddenRisk: 'scheduled procedures slip while auths wait',
          priorities: ['prior authorization backlog', 'revenue cycle staffing'],
          painPoints: [
            'four prior authorization roles open',
            'prior authorization denials from payer rule changes',
            'payer rule changes land without notice',
            'staff re-keying payer portal data',
          ],
          observedSignals: ['health system posted four prior authorization roles this month'],
          exampleTitles: ['VP Revenue Cycle', 'Director of Patient Access'],
        },
      ],
    },
    params: {
      leadTimeWeeks: 4,
      channels: ['linkedin'],
      touchCount: 4,
      minGapDays: 4,
      today: '2027-02-08',
      includePostEvent: true,
      senderAttending: false,
      sendingIdentity: { name: 'Priya Nair', title: 'Account Executive', company: 'Authwise' },
    },
    touches: {
      1: {
        subject: '',
        body: '{{first_name}}, saw {{company}} posted four prior authorization roles this month. That is a hard hire right now, good luck with it.',
        cta_type: 'none',
        pain_angle: angle('prior auth hiring', 'four prior authorization roles open'),
      },
      2: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'A two-hospital system in Wisconsin started checking payer rules at scheduling instead of at submission, and auth denials fell 30 percent in two quarters.',
          'Their payer rule checklist for scheduling staff is linked below, in case it helps at {{company}}.',
        ),
        cta_type: 'none',
        pain_angle: angle('denials at submission', 'prior authorization denials from payer rule changes'),
      },
      3: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'If you catch one session at the summit today, the one on prior authorization when payer rules change is closest to the {{company}} backlog.',
        ),
        cta_type: 'none',
        pain_angle: angle('unannounced payer changes', 'payer rule changes land without notice'),
      },
      4: {
        subject: '',
        body: lines(
          '{{first_name}},',
          'Before the four roles are filled, it may be worth timing how much of each day goes to re-keying payer portal data at {{company}}.',
          'That number usually decides whether a fifth hire is needed.',
          '- Priya',
        ),
        cta_type: 'none',
        pain_angle: angle('portal re-keying time', 'staff re-keying payer portal data'),
      },
    },
  },
];
