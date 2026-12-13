import type { HearingWaitReasonApi } from '@/services/api/api.types';
import { DIN, formatDb, type HearingVerdict } from '@/utils/digits-in-noise';

/**
 * Every text on the hearing check, written for someone who has never heard of the test: what it is, what
 * to do, and what the result means.
 */
export const HEARING = {
  title: 'Hearing check',
  devBadge: 'Developer mode: no time limits',

  whatTitle: 'What is this?',
  what:
    'Loud music can dull your hearing for a while without you noticing. This check measures it with a short ' +
    'listening game, played twice: once in the afternoon, before the shows, and once the next morning. ' +
    'Comparing the two scores shows how much the night affected your hearing.',

  howTitle: 'How the game works',
  how: [
    'You hear a steady hiss. Over it, a voice says three digits, for example "4… 9… 2".',
    'When the sound stops, a box opens. Type the three digits you heard, in order. Not sure? Make your best guess.',
    `If you got all three right, the next voice is quieter. If not, it's louder. There are ${DIN.rounds} rounds, about 2 minutes.`,
    'Your score is how quiet the voice could get while you still understood it about half the time. Lower is better.',
  ],

  scheduleTitle: 'Your two tests',
  beforeName: 'The "before" test',
  beforeWhen: 'In the afternoon, 12:00 to 18:00',
  afterName: 'The "after" test',
  afterWhen: 'The next morning, 06:00 to 12:00',
  rules:
    'You can do the check once a day; a new one starts every day at 12:00. The "before" test has to come first: ' +
    'if you miss it, there is no "after" test the next morning.',
  statusOpen: 'Open now',
  statusLater: 'Not yet',
  statusMissed: 'Missed',
  statusDone: (score: number) => `Done · score ${formatDb(score)}`,

  startBefore: 'Start the "before" test',
  startAfter: 'Start the "after" test',
  wait: (reason: HearingWaitReasonApi, when: string | null): string => {
    switch (reason) {
      case 'WAIT_FOR_AFTER':
        return `Your "before" test is saved. Come back ${when ?? 'tomorrow morning'} for the "after" test (open until 12:00).`;
      case 'COOLDOWN':
        return `Leave at least 3 hours between the two tests. The "after" test opens ${when ?? 'soon'}.`;
      case 'MISSED_BEFORE':
        return `The "before" test is only open from 12:00 to 18:00, and it has to come first, so there's no test right now. The next hearing check starts ${when ?? 'at 12:00'}.`;
      case 'DONE_TODAY':
        return `You've done both tests for today. A new hearing check starts ${when ?? 'at 12:00'}.`;
    }
  },
  privacy: 'Your scores are saved to your account so the two tests can be compared. This is a quick check, not a medical test.',
  devReset: 'Start over (forget today\'s tests)',

  setupTitle: 'Before you start',
  setup: [
    'Find the quietest spot you can. Music and chatter around you make the test harder.',
    'Headphones give the most accurate result, but your phone\'s speaker works too. With the speaker, hold the phone in front of you, about an arm\'s length away.',
    'Use the same setup both times (headphones or speaker), so the two scores can be compared.',
    'Set the volume to a comfortable level. Tap "Play a sample": you should hear the hiss and the voice clearly, and it shouldn\'t hurt.',
  ],
  listeningLabel: 'How are you listening?',
  headphones: 'Headphones',
  speaker: 'Phone speaker',
  setupMismatch: (beforeHeadphones: boolean) =>
    `For the "before" test you used ${beforeHeadphones ? 'headphones' : 'the phone speaker'}. Use the same now if you can, otherwise the comparison is less reliable.`,
  playSample: 'Play a sample',
  playingSample: 'Playing…',
  startTest: 'Start the test',

  round: (round: number) => `Round ${round} of ${DIN.rounds}`,
  listen: 'Listen…',
  listenHint: 'Three digits are coming, over the hiss.',
  answerHint: 'Type what you heard in the box below.',
  stopTest: 'Stop the test',
  stopHint: 'Nothing is saved if you stop.',

  answerTitle: 'What did you hear?',
  answerLabel: 'The 3 digits, in order',
  answerPlaceholder: 'e.g. 492',
  answerHelp: 'Not sure? Guess. A wrong answer only makes the next round a little easier.',
  nextRound: 'Next round',
  finish: 'Finish',

  saving: 'Saving your result…',
  saveFailed: "Couldn't save your result",
  retry: 'Try again',
  done: 'Done',

  savedBeforeTitle: 'Your "before" score is saved',
  savedBeforeNext: 'Come back tomorrow morning, between 06:00 and 12:00, for the "after" test. Then you\'ll see how the night affected your hearing.',
  scoreExplained: (score: number) =>
    `Your score: ${formatDb(score)}. You could still follow the voice when it was ${Math.abs(score).toFixed(1)} dB ${score <= 0 ? 'quieter' : 'louder'} than the hiss. Lower is better.`,
  xp: (xp: number) => `+${xp} XP`,

  resultTitle: 'Your hearing this morning',
  resultBefore: 'Before the shows',
  resultAfter: 'This morning',
  resultChange: 'Change',
  verdict: (verdict: HearingVerdict, shift: number): string => {
    const louder = formatDb(Math.abs(shift));
    switch (verdict) {
      case 'better':
        return 'Your score is better than before the shows, so your hearing doesn\'t seem dulled. (Scores also improve a little with practice.)';
      case 'same':
        return 'About the same as before the shows. Your hearing doesn\'t seem affected.';
      case 'slightly-worse':
        return `Your hearing is a little dulled: the voice had to be ${louder} louder than before the shows for you to understand it. This usually goes away within a day or two.`;
      case 'clearly-worse':
        return `Your hearing is noticeably dulled: the voice had to be ${louder} louder than before the shows. Give your ears a rest, and wear earplugs near the speakers tonight. If your ears still ring or sound muffled after 2 days, see a doctor.`;
    }
  },
  mixedSetup: 'You used headphones for one test and the phone speaker for the other, so this comparison is less reliable.',
  loadFailed: "Couldn't load the hearing check",
} as const;

/** `today at 18:00`, `tomorrow at 06:00`, or `on Sat at 12:00`, in the phone's time zone. */
export function formatWhen(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000);
  if (days === 0) return `today at ${time}`;
  if (days === 1) return `tomorrow at ${time}`;
  return `on ${date.toLocaleDateString([], { weekday: 'short' })} at ${time}`;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}
