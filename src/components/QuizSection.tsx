import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { APEC_TOPICS } from '../data/apecData';
import type { ApecQuestion, QuizAnswerRecord, TopicId } from '../types/apec';
import {
  buildQuizDeck,
  calculateQuizSummary,
  evaluateAnswer,
  getTopicById,
} from '../utils/quizEngine';

interface QuizSectionProps {
  requestedTopic: TopicId | 'all' | null;
  requestTrigger: number;
  autoStart?: boolean;
  onQuizComplete: (accuracyPercent: number, maxStreak: number) => void;
  onCelebrate: (intensity: 'small' | 'celebration') => void;
}

type QuizPhase = 'setup' | 'playing' | 'results';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizSection({
  requestedTopic,
  requestTrigger,
  autoStart = false,
  onQuizComplete,
  onCelebrate,
}: QuizSectionProps) {
  const [phase, setPhase] = useState<QuizPhase>(() => (autoStart ? 'playing' : 'setup'));
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [deck, setDeck] = useState<ApecQuestion[]>(() =>
    autoStart ? buildQuizDeck({ topicId: 'all', limit: 10, shuffle: false }) : []
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [records, setRecords] = useState<QuizAnswerRecord[]>([]);
  const [streak, setStreak] = useState(0);
  const [shakeOption, setShakeOption] = useState<number | null>(null);

  const startSession = useCallback(
    (topic: TopicId | 'all', count: number, shouldShuffle = true) => {
      const nextDeck = buildQuizDeck({
        topicId: topic,
        limit: topic === 'all' ? count : undefined,
        shuffle: shouldShuffle,
      });
      setSelectedTopic(topic);
      setDeck(nextDeck);
      setCurrentIndex(0);
      setSelectedOption(null);
      setShowHint(false);
      setRecords([]);
      setStreak(0);
      setShakeOption(null);
      setPhase('playing');
    },
    []
  );

  // React to topic launch requests from Hero or Navbar
  useEffect(() => {
    if (requestTrigger > 0 && requestedTopic !== null) {
      startSession(requestedTopic, requestedTopic === 'all' ? questionCount : 4, true);
    }
  }, [requestTrigger, requestedTopic, questionCount, startSession]);

  const currentQuestion = deck[currentIndex] ?? null;
  const currentTopic = currentQuestion ? getTopicById(currentQuestion.topicId) : APEC_TOPICS[0];
  const isAnswered = selectedOption !== null;

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion || isAnswered) return;

      const record = evaluateAnswer(currentQuestion, optionIndex);
      setSelectedOption(optionIndex);
      setRecords((prev) => [...prev, record]);

      if (record.isCorrect) {
        setStreak((prev) => {
          const next = prev + 1;
          if (next >= 2) {
            onCelebrate('small');
          }
          return next;
        });
      } else {
        setStreak(0);
        setShakeOption(optionIndex);
      }
    },
    [currentQuestion, isAnswered, onCelebrate]
  );

  const handleNext = useCallback(() => {
    if (!isAnswered) return;

    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setShowHint(false);
      setShakeOption(null);
    } else {
      const summary = calculateQuizSummary(records);
      onQuizComplete(summary.accuracyPercent, summary.maxStreak);
      if (summary.accuracyPercent >= 60) {
        onCelebrate('celebration');
      }
      setPhase('results');
    }
  }, [isAnswered, currentIndex, deck.length, records, onQuizComplete, onCelebrate]);

  // Keyboard shortcuts while playing (1-4 to pick answer, Enter for next)
  useEffect(() => {
    if (phase !== 'playing') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (!isAnswered && ['1', '2', '3', '4'].includes(event.key)) {
        const idx = Number(event.key) - 1;
        handleSelectOption(idx);
      } else if (isAnswered && event.key === 'Enter') {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isAnswered, handleSelectOption, handleNext]);

  const summary = useMemo(() => calculateQuizSummary(records), [records]);

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - summary.accuracyPercent / 100);

  return (
    <section
      id="quiz"
      className="py-16 sm:py-20 border-b border-[#24A4D3]/15 bg-gradient-to-b from-[#F1FAFD] via-[#F7FCF8] to-[#FFFDF4]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-semibold text-[#0B6387] mb-1.5">
              Bộ câu hỏi trắc nghiệm tương tác
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1D2C] tracking-tight">
              Kiểm tra kiến thức về APEC
            </h2>
          </div>

          {phase !== 'setup' && (
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0B6387] hover:text-[#0F1D2C] bg-white border border-[#24A4D3]/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Đổi chủ đề</span>
            </button>
          )}
        </div>

        {/* PHASE 1: SETUP / TOPIC SELECTION */}
        {phase === 'setup' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Quick Mode Card — Vibrant Pacific Deep Teal/Navy */}
            <div className="lg:col-span-5 bg-gradient-to-br from-[#0F2A3F] via-[#133C55] to-[#16575C] text-white rounded-2xl p-6 sm:p-7 relative overflow-hidden shadow-[0_18px_40px_-14px_rgba(15,42,63,0.45)]">
              <div className="absolute top-0 left-0 right-0 h-1.5 apec-spectrum-flow" aria-hidden="true" />
              <h3 className="font-display text-2xl font-bold text-white">
                Thử thách tổng hợp
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                Trộn ngẫu nhiên câu hỏi từ cả 6 lĩnh vực APEC kèm gợi ý nhanh, giải thích chi tiết
                và tổng kết theo từng chủ đề.
              </p>

              <div className="mt-6">
                <span className="block text-xs font-semibold text-[#FFCC00] mb-2">
                  Số lượng câu hỏi
                </span>
                <div
                  className="grid grid-cols-3 gap-2 p-1 bg-white/12 rounded-xl"
                  role="group"
                  aria-label="Chọn số lượng câu hỏi"
                >
                  {[6, 10, 24].map((count) => {
                    const active = questionCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setQuestionCount(count)}
                        className={`py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#FFCC00] text-[#0F1D2C] shadow-sm'
                            : 'text-white/85 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="font-mono-num">{count}</span> câu
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => startSession('all', questionCount, true)}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm sm:text-base font-bold text-[#0F1D2C] bg-[#FFCC00] hover:bg-[#F5C000] rounded-xl interactive-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
              >
                <span>Bắt đầu bài trắc nghiệm ({questionCount} câu)</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="mt-4 text-xs text-white/75">
                Mẹo thao tác nhanh: Dùng phím số <span className="font-mono-num font-semibold text-white">1–4</span> để
                chọn đáp án và <span className="font-mono-num font-semibold text-white">Enter</span> để sang câu tiếp theo.
              </p>
            </div>

            {/* 6 Topic Focus Grid — Richly Color-Coded */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {APEC_TOPICS.map((topic, idx) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => startSession(topic.id, 4, true)}
                  style={{
                    background: topic.cardBg,
                    borderColor: topic.borderHex,
                  }}
                  className="group text-left border rounded-2xl p-5 relative overflow-hidden interactive-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] cursor-pointer flex flex-col justify-between shadow-[0_6px_22px_-12px_rgba(15,29,44,0.16)]"
                >
                  <div
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-1.5"
                    style={{ backgroundColor: topic.colorHex }}
                  />
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold" style={{ color: topic.textHex }}>
                        Chủ đề 0{idx + 1}
                      </span>
                      <span className="font-mono-num font-semibold text-[#33495E]">4 câu hỏi</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F1D2C]">
                      {topic.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#33495E]">
                      {topic.description}
                    </p>
                  </div>

                  <div
                    className="mt-4 pt-3 border-t flex items-center justify-between text-xs font-bold"
                    style={{ borderColor: topic.borderHex, color: topic.textHex }}
                  >
                    <span>Luyện chủ đề này</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PHASE 2: ACTIVE QUIZ QUESTION */}
        {phase === 'playing' && currentQuestion && (
          <div className="max-w-4xl mx-auto">
            {/* Multi-segment color progress header */}
            <div className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm mb-3">
                <div className="flex items-center gap-2 text-[#475A6E]">
                  <span className="font-semibold" style={{ color: currentTopic.textHex }}>
                    {currentTopic.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#0F1D2C] font-semibold">
                    Câu {currentIndex + 1}/{deck.length}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs sm:text-sm text-[#475A6E]">
                  <span>
                    Đúng:{' '}
                    <strong className="font-mono-num text-[#1F7A59]">
                      {records.filter((r) => r.isCorrect).length}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Chuỗi đúng:{' '}
                    <strong className="font-mono-num text-[#0F1D2C]">{streak}</strong>
                  </span>
                </div>
              </div>

              {/* Segmented progress track */}
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${deck.length}, minmax(0, 1fr))` }}
                aria-label={`Tiến độ ${currentIndex + 1} trên ${deck.length} câu hỏi`}
              >
                {deck.map((q, idx) => {
                  const answered = records[idx];
                  const qTopic = getTopicById(q.topicId);
                  let barColor = 'rgba(15, 29, 44, 0.1)';
                  if (answered) {
                    barColor = answered.isCorrect ? '#42AE85' : '#E1674C';
                  } else if (idx === currentIndex) {
                    barColor = qTopic.colorHex;
                  }
                  return (
                    <div
                      key={q.id}
                      className="h-2 rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: barColor,
                        transform: idx === currentIndex ? 'scaleY(1.25)' : 'scaleY(1)',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Active Question Card */}
            <div
              key={currentQuestion.id}
              data-testid="active-question-card"
              style={{ borderColor: currentTopic.borderHex }}
              className="bg-white border-2 rounded-2xl p-6 sm:p-8 relative overflow-hidden animate-question-in shadow-[0_14px_38px_-12px_rgba(15,29,44,0.12)]"
            >
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-2"
                style={{ backgroundColor: currentTopic.colorHex }}
              />

              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F1D2C] leading-snug">
                  {currentQuestion.question}
                </h3>

                {!isAnswered && (
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    aria-expanded={showHint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#475A6E] hover:text-[#0F1D2C] bg-[#F7F9FB] hover:bg-[#EEF3F7] border border-[#0F1D2C]/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
                  </button>
                )}
              </div>

              {showHint && !isAnswered && (
                <div className="mt-4 px-4 py-3 rounded-xl bg-[#FFCC00]/12 border border-[#FFCC00]/45 text-sm text-[#0F1D2C] animate-panel-reveal">
                  <span className="font-semibold text-[#826300]">Gợi ý: </span>
                  {currentQuestion.hint}
                </div>
              )}

              {/* Answer Options */}
              <div className="mt-6 grid grid-cols-1 gap-3" role="group" aria-label="Các lựa chọn trả lời">
                {currentQuestion.options.map((optionText, idx) => {
                  const isCorrectOption = idx === currentQuestion.correctIndex;
                  const isChosen = idx === selectedOption;

                  let cardClasses =
                    'bg-[#F7F9FB] border-[#0F1D2C]/10 text-[#0F1D2C] hover:bg-white hover:border-[#24A4D3]';
                  let badgeClasses = 'bg-white border-[#0F1D2C]/15 text-[#0F1D2C]';
                  let statusLabel: string | null = null;

                  if (isAnswered) {
                    if (isCorrectOption) {
                      cardClasses =
                        'bg-[#42AE85]/12 border-[#42AE85] text-[#0F1D2C] animate-correct-pop';
                      badgeClasses = 'bg-[#42AE85] border-[#42AE85] text-white';
                      statusLabel = 'Đáp án đúng';
                    } else if (isChosen) {
                      cardClasses = `bg-[#E1674C]/12 border-[#E1674C] text-[#0F1D2C] ${
                        shakeOption === idx ? 'animate-soft-shake' : ''
                      }`;
                      badgeClasses = 'bg-[#E1674C] border-[#E1674C] text-white';
                      statusLabel = 'Bạn đã chọn';
                    } else {
                      cardClasses = 'bg-[#F7F9FB]/60 border-[#0F1D2C]/8 text-[#475A6E] opacity-75';
                      badgeClasses = 'bg-white border-[#0F1D2C]/10 text-[#475A6E]';
                    }
                  }

                  return (
                    <button
                      key={optionText}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 rounded-xl border transition-all duration-150 flex items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer interactive-lift'
                      } ${cardClasses}`}
                    >
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg border font-mono-num text-sm font-semibold flex items-center justify-center shrink-0 transition-colors ${badgeClasses}`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className="text-sm sm:text-base font-medium leading-snug">
                          {optionText}
                        </span>
                      </div>

                      {statusLabel && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0">
                          {isCorrectOption ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-[#1F7A59]" />
                              <span className="text-[#1F7A59]">{statusLabel}</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-[#B23E25]" />
                              <span className="text-[#B23E25]">{statusLabel}</span>
                            </>
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dual-coded explanation feedback panel */}
              {isAnswered && (
                <div
                  data-testid="answer-feedback"
                  className="mt-6 pt-6 border-t border-[#0F1D2C]/10 animate-panel-reveal"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex items-center gap-2 text-sm font-bold">
                        {selectedOption === currentQuestion.correctIndex ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-[#1F7A59]" />
                            <span className="text-[#1F7A59]">Chính xác!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-[#B23E25]" />
                            <span className="text-[#B23E25]">Chưa đúng — cùng xem giải thích nhé</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#475A6E]">
                        {currentQuestion.explanation}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F1D2C] hover:bg-[#193047] rounded-xl interactive-lift whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] cursor-pointer"
                    >
                      <span>
                        {currentIndex + 1 < deck.length ? 'Câu tiếp theo' : 'Xem kết quả'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHASE 3: RESULTS SUMMARY */}
        {phase === 'results' && (
          <div
            data-testid="quiz-results"
            className="max-w-4xl mx-auto bg-white border border-[#0F1D2C]/10 rounded-2xl p-6 sm:p-9 relative overflow-hidden animate-question-in"
          >
            <div className="absolute top-0 left-0 right-0 h-[4px] apec-spectrum-bar" aria-hidden="true" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Animated SVG Score Ring */}
              <div className="md:col-span-4 flex flex-col items-center justify-center">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke="#EEF3F7"
                      strokeWidth="10"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke={summary.accuracyPercent >= 70 ? '#42AE85' : '#24A4D3'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="score-ring-circle"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono-num text-3xl font-bold text-[#0F1D2C]">
                      {summary.accuracyPercent}%
                    </span>
                    <span className="text-xs font-mono-num text-[#475A6E]">
                      {summary.correct}/{summary.total} câu đúng
                    </span>
                  </div>
                </div>
              </div>

              {/* Result Narrative */}
              <div className="md:col-span-8">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F7A59]">
                  <Trophy className="w-4 h-4" />
                  <span>Hoàn thành bài trắc nghiệm</span>
                </div>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0F1D2C]">
                  {summary.tierTitle}
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#475A6E]">
                  {summary.tierMessage}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#475A6E]">
                  <span>
                    Chuỗi đúng liên tiếp:{' '}
                    <strong className="font-mono-num text-[#0F1D2C]">{summary.maxStreak}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Số câu đã trả lời:{' '}
                    <strong className="font-mono-num text-[#0F1D2C]">{summary.total}</strong>
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      startSession(
                        selectedTopic,
                        selectedTopic === 'all' ? questionCount : 4,
                        true
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F1D2C] hover:bg-[#193047] rounded-xl interactive-lift whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Làm lại bài</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPhase('setup')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F1D2C] bg-[#F7F9FB] hover:bg-[#EEF3F7] border border-[#0F1D2C]/12 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#AB69CE]" />
                    <span>Chọn chủ đề khác</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Topic Accuracy Breakdown */}
            {summary.topicBreakdown.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#0F1D2C]/8">
                <h4 className="font-display text-base font-bold text-[#0F1D2C] mb-4">
                  Kết quả theo từng chủ đề
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {summary.topicBreakdown.map((item) => {
                    const topic = getTopicById(item.topicId);
                    return (
                      <div
                        key={item.topicId}
                        className="p-4 rounded-xl bg-[#F7F9FB] border border-[#0F1D2C]/8"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold mb-2">
                          <span style={{ color: topic.textHex }}>{topic.shortTitle}</span>
                          <span className="font-mono-num text-[#0F1D2C]">
                            {item.correct}/{item.total} ({item.accuracy}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${item.accuracy}%`,
                              backgroundColor: topic.colorHex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
