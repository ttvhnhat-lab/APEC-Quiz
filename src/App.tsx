import { useCallback, useEffect, useState } from 'react';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { EconomyExplorer } from './components/EconomyExplorer';
import { FlashcardSection } from './components/FlashcardSection';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { QuizSection } from './components/QuizSection';
import type { SavedProgress, TopicId } from './types/apec';
import {
  loadSavedProgress,
  mergeCompletedQuizProgress,
  persistProgress,
  toggleMasteredCard,
} from './utils/quizEngine';

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadSavedProgress());
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [requestedTopic, setRequestedTopic] = useState<TopicId | 'all' | null>(null);
  const [requestTrigger, setRequestTrigger] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstIntensity, setBurstIntensity] = useState<'small' | 'celebration'>('small');

  const [autoStartQuiz] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });

  // Track active section smoothly while scrolling
  useEffect(() => {
    const sectionIds = ['overview', 'quiz', 'flashcards', 'economies'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  // Scroll straight to quiz if ?autostart=1 is provided
  useEffect(() => {
    if (autoStartQuiz) {
      const quizEl = document.getElementById('quiz');
      if (quizEl) {
        quizEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
  }, [autoStartQuiz]);

  const scrollToSection = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleStartQuiz = useCallback(
    (topicId: TopicId | 'all' = 'all') => {
      setRequestedTopic(topicId);
      setRequestTrigger((prev) => prev + 1);
      scrollToSection('quiz');
    },
    [scrollToSection]
  );

  const handleQuizComplete = useCallback((accuracyPercent: number, maxStreak: number) => {
    setProgress((prev) => {
      const updated = mergeCompletedQuizProgress(prev, accuracyPercent, maxStreak);
      persistProgress(updated);
      return updated;
    });
  }, []);

  const handleToggleMastered = useCallback((questionId: string) => {
    setProgress((prev) => {
      const updated = toggleMasteredCard(prev, questionId);
      persistProgress(updated);
      return updated;
    });
  }, []);

  const handleCelebrate = useCallback((intensity: 'small' | 'celebration') => {
    setBurstIntensity(intensity);
    setBurstKey((prev) => prev + 1);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] text-[#0F1D2C]">
      <ConfettiCanvas burstKey={burstKey} intensity={burstIntensity} />

      <Navbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        onStartQuickQuiz={() => handleStartQuiz('all')}
      />

      <main className="flex-1">
        <HeroSection
          progress={progress}
          onStartQuiz={handleStartQuiz}
          onNavigate={scrollToSection}
        />

        <QuizSection
          requestedTopic={requestedTopic}
          requestTrigger={requestTrigger}
          autoStart={autoStartQuiz}
          onQuizComplete={handleQuizComplete}
          onCelebrate={handleCelebrate}
        />

        <FlashcardSection
          masteredIds={progress.masteredIds}
          onToggleMastered={handleToggleMastered}
        />

        <EconomyExplorer />
      </main>

      <footer className="bg-[#0F2436] text-white">
        <div className="h-1.5 w-full apec-spectrum-flow" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-white/80">
          <div>
            <p className="font-display font-bold text-white text-base">Tìm hiểu về APEC</p>
            <p className="mt-1 text-xs text-white/75">
              Tài liệu tương tác tìm hiểu 21 nền kinh tế thành viên APEC — Diễn đàn Hợp tác Kinh tế
              châu Á-Thái Bình Dương (APEC).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => scrollToSection('quiz')}
              className="hover:text-[#FFCC00] transition-colors cursor-pointer"
            >
              Trắc nghiệm
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('flashcards')}
              className="hover:text-[#42AE85] transition-colors cursor-pointer"
            >
              Thẻ hỏi đáp 3D
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('economies')}
              className="hover:text-[#24A4D3] transition-colors cursor-pointer"
            >
              21 nền kinh tế thành viên APEC
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
