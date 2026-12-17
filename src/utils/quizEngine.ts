import { APEC_ECONOMIES, APEC_QUESTIONS, APEC_TOPICS } from '../data/apecData';
import type {
  ApecEconomy,
  ApecQuestion,
  ApecTopic,
  QuizAnswerRecord,
  RegionId,
  SavedProgress,
  TopicBreakdown,
  TopicId,
} from '../types/apec';

export const PROGRESS_STORAGE_KEY = 'apec_kham_pha_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  bestScorePercent: 0,
  totalQuizzesCompleted: 0,
  bestStreak: 0,
  masteredIds: [],
};

/**
 * Deterministic Fisher-Yates shuffle using a linear congruential generator when a seed is provided.
 */
export function shuffleItems<T>(items: readonly T[], seed?: number): T[] {
  const copy = [...items];
  let state = seed !== undefined ? Math.abs(Math.floor(seed)) || 1 : null;

  const nextRand = () => {
    if (state === null) {
      return Math.random();
    }
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getTopicById(topicId: TopicId): ApecTopic {
  return APEC_TOPICS.find((t) => t.id === topicId) ?? APEC_TOPICS[0];
}

export function buildQuizDeck(options: {
  topicId: TopicId | 'all';
  limit?: number;
  shuffle?: boolean;
  seed?: number;
}): ApecQuestion[] {
  const filtered =
    options.topicId === 'all'
      ? [...APEC_QUESTIONS]
      : APEC_QUESTIONS.filter((q) => q.topicId === options.topicId);

  const ordered = options.shuffle ? shuffleItems(filtered, options.seed) : filtered;
  if (options.limit && options.limit > 0) {
    return ordered.slice(0, Math.min(options.limit, ordered.length));
  }
  return ordered;
}

export function evaluateAnswer(question: ApecQuestion, selectedIndex: number): QuizAnswerRecord {
  return {
    questionId: question.id,
    topicId: question.topicId,
    selectedIndex,
    correctIndex: question.correctIndex,
    isCorrect: selectedIndex === question.correctIndex,
  };
}

export function calculateQuizSummary(records: readonly QuizAnswerRecord[]): {
  total: number;
  correct: number;
  accuracyPercent: number;
  maxStreak: number;
  tierTitle: string;
  tierMessage: string;
  topicBreakdown: TopicBreakdown[];
} {
  const total = records.length;
  const correct = records.filter((r) => r.isCorrect).length;
  const accuracyPercent = total === 0 ? 0 : Math.round((correct / total) * 100);

  let currentStreak = 0;
  let maxStreak = 0;
  for (const record of records) {
    if (record.isCorrect) {
      currentStreak += 1;
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }
    } else {
      currentStreak = 0;
    }
  }

  let tierTitle = 'Khởi đầu khám phá';
  let tierMessage = 'Bạn đã làm quen với những nét cơ bản về APEC. Hãy xem lại thẻ hỏi đáp để ghi nhớ sâu hơn.';
  if (accuracyPercent >= 90) {
    tierTitle = 'Chuyên gia APEC xuất sắc';
    tierMessage = 'Bạn nắm vững lịch sử, kết nối thương mại, văn hóa và tầm nhìn hợp tác của 21 nền kinh tế thành viên APEC.';
  } else if (accuracyPercent >= 70) {
    tierTitle = 'Nhà khám phá am hiểu';
    tierMessage = 'Kết quả rất ấn tượng! Chỉ cần ôn thêm một vài chi tiết nhỏ là bạn sẽ đạt điểm tuyệt đối.';
  } else if (accuracyPercent >= 50) {
    tierTitle = 'Nền tảng vững vàng';
    tierMessage = 'Bạn đã nắm được hơn một nửa kiến thức trọng tâm. Thử luyện tập thêm theo từng chủ đề màu sắc nhé.';
  }

  const byTopic = new Map<TopicId, { total: number; correct: number }>();
  for (const record of records) {
    const entry = byTopic.get(record.topicId) ?? { total: 0, correct: 0 };
    entry.total += 1;
    if (record.isCorrect) {
      entry.correct += 1;
    }
    byTopic.set(record.topicId, entry);
  }

  const topicBreakdown: TopicBreakdown[] = Array.from(byTopic.entries()).map(([topicId, counts]) => ({
    topicId,
    total: counts.total,
    correct: counts.correct,
    accuracy: counts.total === 0 ? 0 : Math.round((counts.correct / counts.total) * 100),
  }));

  return {
    total,
    correct,
    accuracyPercent,
    maxStreak,
    tierTitle,
    tierMessage,
    topicBreakdown,
  };
}

export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function filterEconomies(region: RegionId, query: string): ApecEconomy[] {
  const normalizedQuery = normalizeVietnamese(query);
  return APEC_ECONOMIES.filter((economy) => {
    const matchesRegion = region === 'all' || economy.region === region;
    if (!matchesRegion) return false;
    if (!normalizedQuery) return true;

    const haystack = normalizeVietnamese(
      [
        economy.name,
        economy.englishName,
        economy.currency,
        economy.currencyCode,
        economy.regionLabel,
        economy.joinedYear.toString(),
        ...economy.keyIndustries,
      ].join(' ')
    );
    return haystack.includes(normalizedQuery);
  });
}

export function filterFlashcards(topicId: TopicId | 'all', query: string): ApecQuestion[] {
  const normalizedQuery = normalizeVietnamese(query);
  return APEC_QUESTIONS.filter((item) => {
    const matchesTopic = topicId === 'all' || item.topicId === topicId;
    if (!matchesTopic) return false;
    if (!normalizedQuery) return true;

    const haystack = normalizeVietnamese(
      `${item.question} ${item.options[item.correctIndex]} ${item.explanation} ${item.keyFact}`
    );
    return haystack.includes(normalizedQuery);
  });
}

export function mergeCompletedQuizProgress(
  current: SavedProgress,
  accuracyPercent: number,
  maxStreak: number
): SavedProgress {
  return {
    ...current,
    bestScorePercent: Math.max(current.bestScorePercent, accuracyPercent),
    totalQuizzesCompleted: current.totalQuizzesCompleted + 1,
    bestStreak: Math.max(current.bestStreak, maxStreak),
  };
}

export function toggleMasteredCard(current: SavedProgress, questionId: string): SavedProgress {
  const exists = current.masteredIds.includes(questionId);
  return {
    ...current,
    masteredIds: exists
      ? current.masteredIds.filter((id) => id !== questionId)
      : [...current.masteredIds, questionId],
  };
}

export function loadSavedProgress(): SavedProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      bestScorePercent: typeof parsed.bestScorePercent === 'number' ? parsed.bestScorePercent : 0,
      totalQuizzesCompleted:
        typeof parsed.totalQuizzesCompleted === 'number' ? parsed.totalQuizzesCompleted : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      masteredIds: Array.isArray(parsed.masteredIds)
        ? parsed.masteredIds.filter((v): v is string => typeof v === 'string')
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function persistProgress(progress: SavedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}
