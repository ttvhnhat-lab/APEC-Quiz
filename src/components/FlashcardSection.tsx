import { useMemo, useState } from 'react';
import { Check, RotateCw, Search } from 'lucide-react';
import { APEC_TOPICS } from '../data/apecData';
import type { TopicId } from '../types/apec';
import { filterFlashcards, getTopicById } from '../utils/quizEngine';

interface FlashcardSectionProps {
  masteredIds: string[];
  onToggleMastered: (questionId: string) => void;
}

export function FlashcardSection({ masteredIds, onToggleMastered }: FlashcardSectionProps) {
  const [activeTopic, setActiveTopic] = useState<TopicId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const visibleCards = useMemo(
    () => filterFlashcards(activeTopic, searchQuery),
    [activeTopic, searchQuery]
  );

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="flashcards"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#FAF3FD] via-[#FFFFFF] to-[#EFFBF6] border-b border-[#AB69CE]/18"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-sm font-semibold text-[#6A2E8C] mb-1.5">
              Học nhanh qua thẻ lật 3D
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1D2C] tracking-tight">
              Thư viện Hỏi - Đáp APEC
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#33495E] max-w-2xl">
              Nhấp vào từng thẻ để lật xem đáp án chi tiết và đánh dấu những kiến thức bạn đã ghi
              nhớ.
            </p>
          </div>

          {/* Search input */}
          <div className="w-full lg:w-72">
            <label htmlFor="flashcard-search" className="sr-only">
              Tìm kiếm câu hỏi APEC
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#475A6E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="flashcard-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm từ khóa (VD: 1989, ABTC, lụa...)"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F9FB] border border-[#0F1D2C]/12 rounded-xl text-[#0F1D2C] placeholder:text-[#475A6E]/75 focus:outline-none focus:border-[#24A4D3] focus:bg-white transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Topic filter tabs */}
        <div
          className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#0F1D2C]/8"
          role="tablist"
          aria-label="Lọc thẻ hỏi đáp theo chủ đề"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTopic === 'all'}
            onClick={() => setActiveTopic('all')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              activeTopic === 'all'
                ? 'bg-[#0F1D2C] text-white'
                : 'bg-[#F7F9FB] text-[#475A6E] hover:text-[#0F1D2C] hover:bg-[#EEF3F7]'
            }`}
          >
            Tất cả (24)
          </button>

          {APEC_TOPICS.map((topic) => {
            const isSelected = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTopic(topic.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer border ${
                  isSelected
                    ? 'text-[#0F1D2C] shadow-sm'
                    : 'bg-[#F7F9FB] border-transparent text-[#475A6E] hover:text-[#0F1D2C] hover:bg-[#EEF3F7]'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: topic.softBg,
                        borderColor: topic.colorHex,
                        color: topic.textHex,
                      }
                    : undefined
                }
              >
                {topic.shortTitle}
              </button>
            );
          })}

          <div className="ml-auto text-xs sm:text-sm text-[#475A6E] font-mono-num">
            Đã nhớ: <strong className="text-[#1F7A59]">{masteredIds.length}</strong>/24
          </div>
        </div>

        {/* Empty State */}
        {visibleCards.length === 0 ? (
          <div className="py-14 px-6 text-center bg-[#F7F9FB] border border-[#0F1D2C]/8 rounded-2xl">
            <p className="text-base font-semibold text-[#0F1D2C]">
              Không tìm thấy thẻ hỏi đáp phù hợp
            </p>
            <p className="mt-1 text-sm text-[#475A6E]">
              Hãy thử từ khóa khác hoặc đặt lại bộ lọc chủ đề.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTopic('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0F1D2C] rounded-lg hover:bg-[#193047] transition-colors cursor-pointer"
            >
              Hiển thị tất cả thẻ
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleCards.map((card, index) => {
              const topic = getTopicById(card.topicId);
              const isFlipped = Boolean(flippedIds[card.id]);
              const isMastered = masteredIds.includes(card.id);

              return (
                <article
                  key={card.id}
                  className="flashcard-scene h-[288px]"
                  aria-label={`Thẻ hỏi đáp ${index + 1}: ${card.question}`}
                >
                  <div className={`flashcard-inner ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* FRONT FACE */}
                    <div
                      aria-hidden={isFlipped}
                      style={{
                        background: topic.cardBg,
                        borderColor: topic.borderHex,
                      }}
                      className={`flashcard-face border rounded-2xl p-5 flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-[0_12px_28px_-12px_rgba(15,29,44,0.18)] ${
                        isFlipped ? 'pointer-events-none' : ''
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute top-0 left-0 right-0 h-1.5"
                        style={{ backgroundColor: topic.colorHex }}
                      />

                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#33495E] mb-3">
                          <span className="font-bold" style={{ color: topic.textHex }}>
                            {topic.shortTitle}
                          </span>
                          <span className="font-mono-num font-semibold">
                            {isMastered ? 'Đã nhớ' : `Thẻ #${String(index + 1).padStart(2, '0')}`}
                          </span>
                        </div>

                        <h3 className="font-display text-base sm:text-[17px] font-bold text-[#0F1D2C] leading-snug">
                          {card.question}
                        </h3>
                      </div>

                      <div
                        className="pt-4 border-t flex items-center justify-between gap-2"
                        style={{ borderColor: topic.borderHex }}
                      >
                        <button
                          type="button"
                          tabIndex={isFlipped ? -1 : 0}
                          onClick={() => toggleFlip(card.id)}
                          style={{ color: topic.textHex }}
                          className="inline-flex items-center gap-1.5 text-sm font-bold hover:opacity-80 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] rounded-sm"
                        >
                          <RotateCw className="w-4 h-4" />
                          <span>Lật xem đáp án</span>
                        </button>

                        <button
                          type="button"
                          tabIndex={isFlipped ? -1 : 0}
                          onClick={() => onToggleMastered(card.id)}
                          aria-pressed={isMastered}
                          aria-label={
                            isMastered
                              ? `Bỏ đánh dấu đã nhớ cho câu: ${card.question}`
                              : `Đánh dấu đã nhớ cho câu: ${card.question}`
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            isMastered
                              ? 'bg-[#42AE85] border-[#42AE85] text-white'
                              : 'bg-white/90 border-[#0F1D2C]/14 text-[#33495E] hover:text-[#0F1D2C]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isMastered ? 'Đã nhớ' : 'Đánh dấu'}</span>
                        </button>
                      </div>
                    </div>

                    {/* BACK FACE */}
                    <div
                      aria-hidden={!isFlipped}
                      className={`flashcard-face flashcard-back bg-white border-2 rounded-2xl p-5 flex flex-col justify-between overflow-hidden shadow-[0_14px_32px_-10px_rgba(15,29,44,0.16)] ${
                        !isFlipped ? 'pointer-events-none' : ''
                      }`}
                      style={{ borderColor: topic.colorHex }}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute top-0 left-0 right-0 h-2"
                        style={{ backgroundColor: topic.colorHex }}
                      />

                      <div className="overflow-y-auto pr-1">
                        <div className="text-xs font-bold mb-1.5" style={{ color: topic.textHex }}>
                          Đáp án chính xác
                        </div>
                        <p className="text-sm font-bold text-[#0F1D2C] leading-snug">
                          {card.options[card.correctIndex]}
                        </p>
                        <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-[#33495E]">
                          {card.explanation}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#0F1D2C]/8 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          tabIndex={!isFlipped ? -1 : 0}
                          onClick={() => toggleFlip(card.id)}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#475A6E] hover:text-[#0F1D2C] transition-colors cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Quay lại câu hỏi</span>
                        </button>

                        <button
                          type="button"
                          tabIndex={!isFlipped ? -1 : 0}
                          onClick={() => onToggleMastered(card.id)}
                          aria-pressed={isMastered}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            isMastered
                              ? 'bg-[#42AE85]/14 border-[#42AE85] text-[#1F7A59]'
                              : 'bg-[#F7F9FB] border-[#0F1D2C]/12 text-[#0F1D2C] hover:bg-[#EEF3F7]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isMastered ? 'Đã nhớ' : 'Đánh dấu đã nhớ'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
