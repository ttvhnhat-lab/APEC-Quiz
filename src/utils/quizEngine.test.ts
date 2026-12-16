import test from 'node:test';
import assert from 'node:assert/strict';
import { APEC_ECONOMIES, APEC_PALETTE, APEC_QUESTIONS, APEC_TOPICS } from '../data/apecData';
import {
  buildQuizDeck,
  calculateQuizSummary,
  DEFAULT_PROGRESS,
  evaluateAnswer,
  filterEconomies,
  filterFlashcards,
  mergeCompletedQuizProgress,
  normalizeVietnamese,
  toggleMasteredCard,
} from './quizEngine';

test('dataset includes all 21 APEC economies and exact 6 required brand hex colors', () => {
  assert.equal(APEC_ECONOMIES.length, 21);
  assert.equal(APEC_TOPICS.length, 6);
  assert.equal(APEC_QUESTIONS.length, 24);

  const requiredHexes = ['#42AE85', '#98C44C', '#FFCC00', '#E1674C', '#AB69CE', '#24A4D3'];
  const paletteValues = Object.values(APEC_PALETTE);
  const topicHexes = APEC_TOPICS.map((t) => t.colorHex);

  for (const hex of requiredHexes) {
    assert.ok(paletteValues.includes(hex as (typeof paletteValues)[number]), `Missing palette hex ${hex}`);
    assert.ok(topicHexes.includes(hex), `Missing topic color hex ${hex}`);
  }
});

test('content strictly excludes land area info and sensitive China-Taiwan political terms', () => {
  const allText = [
    ...APEC_TOPICS.map((t) => `${t.title} ${t.description}`),
    ...APEC_ECONOMIES.map(
      (e) => `${e.name} ${e.englishName} ${e.currency} ${e.hostYears} ${e.highlight} ${e.keyIndustries.join(' ')}`
    ),
    ...APEC_QUESTIONS.map(
      (q) => `${q.question} ${q.options.join(' ')} ${q.hint} ${q.explanation} ${q.keyFact}`
    ),
  ]
    .join(' ')
    .toLowerCase();

  const forbiddenAreaTerms = ['diện tích', 'km²', 'km2', 'kilômét vuông', 'dặm vuông', 'square km', 'land area'];
  const forbiddenSensitiveTerms = [
    'chủ quyền',
    'độc lập',
    'ly khai',
    'eo biển đài loan',
    'đường lưỡi bò',
    'một trung quốc',
    'tranh chấp lãnh thổ',
    'trung hoa dân quốc',
    'tỉnh đài loan',
  ];

  for (const term of forbiddenAreaTerms) {
    assert.equal(allText.includes(term), false, `Found forbidden land area term: ${term}`);
  }
  for (const term of forbiddenSensitiveTerms) {
    assert.equal(allText.includes(term), false, `Found forbidden sensitive term: ${term}`);
  }
  assert.equal(/(^|[^\p{L}])úc([^\p{L}]|$)/iu.test(allText), false, 'Found "Úc" instead of "Australia"');
  assert.ok(APEC_ECONOMIES.some((e) => e.name === 'Australia'), 'Expected Australia in economies');
});

test('buildQuizDeck filters by topic, respects limit, and produces deterministic shuffles with seed', () => {
  const vnDeck = buildQuizDeck({ topicId: 'vietnam' });
  assert.equal(vnDeck.length, 4);
  assert.ok(vnDeck.every((q) => q.topicId === 'vietnam'));

  const deckA = buildQuizDeck({ topicId: 'all', limit: 10, shuffle: true, seed: 42 });
  const deckB = buildQuizDeck({ topicId: 'all', limit: 10, shuffle: true, seed: 42 });
  assert.equal(deckA.length, 10);
  assert.deepEqual(
    deckA.map((q) => q.id),
    deckB.map((q) => q.id)
  );
});

test('evaluateAnswer and calculateQuizSummary compute accuracy, streak, and topic breakdown', () => {
  const sample = APEC_QUESTIONS.slice(0, 5);
  const records = [
    evaluateAnswer(sample[0], sample[0].correctIndex), // correct (streak 1)
    evaluateAnswer(sample[1], sample[1].correctIndex), // correct (streak 2)
    evaluateAnswer(sample[2], (sample[2].correctIndex + 1) % 4), // wrong (streak 0)
    evaluateAnswer(sample[3], sample[3].correctIndex), // correct (streak 1)
    evaluateAnswer(sample[4], sample[4].correctIndex), // correct (streak 2)
  ];

  const summary = calculateQuizSummary(records);
  assert.equal(summary.total, 5);
  assert.equal(summary.correct, 4);
  assert.equal(summary.accuracyPercent, 80);
  assert.equal(summary.maxStreak, 2);
  assert.equal(summary.tierTitle, 'Nhà khám phá am hiểu');
  assert.ok(summary.topicBreakdown.length >= 1);
});

test('Vietnamese accent-insensitive search works for economies and flashcards', () => {
  assert.equal(normalizeVietnamese('Đà Nẵng — Việt Nam'), 'da nang — viet nam');

  const vietnamResults = filterEconomies('southeast-asia', 'viet nam');
  assert.equal(vietnamResults.length, 1);
  assert.equal(vietnamResults[0].id, 'vietnam');

  const cardResults = filterFlashcards('all', 'putrajaya');
  assert.ok(cardResults.length >= 2);
});

test('progress helpers update high scores and toggle mastered flashcards cleanly', () => {
  let progress = mergeCompletedQuizProgress(DEFAULT_PROGRESS, 75, 4);
  assert.equal(progress.bestScorePercent, 75);
  assert.equal(progress.totalQuizzesCompleted, 1);
  assert.equal(progress.bestStreak, 4);

  progress = mergeCompletedQuizProgress(progress, 60, 6);
  assert.equal(progress.bestScorePercent, 75);
  assert.equal(progress.totalQuizzesCompleted, 2);
  assert.equal(progress.bestStreak, 6);

  progress = toggleMasteredCard(progress, 'q-vn-1');
  assert.deepEqual(progress.masteredIds, ['q-vn-1']);

  progress = toggleMasteredCard(progress, 'q-vn-1');
  assert.deepEqual(progress.masteredIds, []);
});
