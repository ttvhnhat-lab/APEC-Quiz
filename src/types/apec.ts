export type TopicId =
  | 'history'
  | 'connectivity'
  | 'vietnam'
  | 'economy'
  | 'culture'
  | 'vision';

export type RegionId =
  | 'all'
  | 'southeast-asia'
  | 'east-asia'
  | 'americas'
  | 'oceania-pacific';

export interface ApecTopic {
  id: TopicId;
  title: string;
  shortTitle: string;
  description: string;
  colorHex: string;
  textHex: string;
  softBg: string;
  cardBg: string;
  borderHex: string;
}

export interface ApecQuestion {
  id: string;
  topicId: TopicId;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
  keyFact: string;
}

export interface ApecEconomy {
  id: string;
  code: string;
  name: string;
  englishName: string;
  region: Exclude<RegionId, 'all'>;
  regionLabel: string;
  joinedYear: number;
  currency: string;
  currencyCode: string;
  keyIndustries: string[];
  hostYears: string;
  highlight: string;
  accentHex: string;
  /** Schematic coordinates along the stylized Pacific Rim constellation SVG (viewBox 0 0 920 460) */
  mapX: number;
  mapY: number;
}

export interface QuizAnswerRecord {
  questionId: string;
  topicId: TopicId;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

export interface TopicBreakdown {
  topicId: TopicId;
  total: number;
  correct: number;
  accuracy: number;
}

export interface SavedProgress {
  bestScorePercent: number;
  totalQuizzesCompleted: number;
  bestStreak: number;
  masteredIds: string[];
}
