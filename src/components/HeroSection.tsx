import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass } from 'lucide-react';
import { APEC_PALETTE, APEC_STATS, APEC_TOPICS } from '../data/apecData';
import type { SavedProgress, TopicId } from '../types/apec';

interface HeroSectionProps {
  progress: SavedProgress;
  onStartQuiz: (topicId?: TopicId | 'all') => void;
  onNavigate: (sectionId: string) => void;
}

const WAVE_COLORS = [
  APEC_PALETTE.turq,
  APEC_PALETTE.sky,
  APEC_PALETTE.lime,
  APEC_PALETTE.yellow,
  APEC_PALETTE.orange,
  APEC_PALETTE.purple,
];

function AnimatedCounter({ target }: { target: number }) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const startTime = performance.now();
    const startVal = target > 100 ? target - 45 : 0;

    const tick = (now: number) => {
      const elapsed = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target]);

  return <span className="font-mono-num">{display}</span>;
}

export function HeroSection({ progress, onStartQuiz, onNavigate }: HeroSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      bx: ((i * 17 + 9) % 94) / 100,
      by: ((i * 29 + 11) % 86) / 100,
      radius: 3 + (i % 4),
      speed: 0.00045 + (i % 5) * 0.00012,
      phase: i * 0.9,
      color: WAVE_COLORS[i % WAVE_COLORS.length],
    }));

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      const px = (pointerRef.current.x - 0.5) * 24;
      const py = (pointerRef.current.y - 0.5) * 16;

      // Vibrant undulating Pacific ribbon curves in all 6 APEC colors
      for (let w = 0; w < 6; w += 1) {
        ctx.beginPath();
        const baseY = height * (0.16 + w * 0.14) + py * (0.2 + w * 0.08);
        ctx.strokeStyle = WAVE_COLORS[w % WAVE_COLORS.length];
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 2.2;

        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * 0.0055 + time * 0.0008 + w * 1.35) * 18 +
            Math.cos(x * 0.0028 - time * 0.00048 + w) * 11;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Compute node positions
      const coords = nodes.map((n) => ({
        x: n.bx * width + Math.sin(time * n.speed + n.phase) * 18 + px * 0.45,
        y: n.by * height + Math.cos(time * n.speed * 1.1 + n.phase) * 16 + py * 0.45,
        r: n.radius + 1,
        color: n.color,
      }));

      // Connect nearby orbital nodes
      ctx.lineWidth = 1.2;
      for (let i = 0; i < coords.length; i += 1) {
        for (let j = i + 1; j < coords.length; j += 1) {
          const dx = coords[i].x - coords[j].x;
          const dy = coords[i].y - coords[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 185) {
            ctx.beginPath();
            ctx.strokeStyle = coords[i].color;
            ctx.globalAlpha = (1 - dist / 185) * 0.2;
            ctx.moveTo(coords[i].x, coords[i].y);
            ctx.lineTo(coords[j].x, coords[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw crisp glowing nodes
      for (const c of coords) {
        ctx.beginPath();
        ctx.globalAlpha = 0.56;
        ctx.fillStyle = c.color;
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    };

    let isInView = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    if (reducedMotion) {
      drawFrame(0);
    } else {
      let lastDraw = 0;
      const loop = (t: number) => {
        if (isInView && t - lastDraw >= 33) {
          lastDraw = t;
          drawFrame(t);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="overview"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      className="relative overflow-hidden border-b border-[#24A4D3]/15 apec-hero-canvas"
    >
      {/* Interactive JS Canvas Pacific waves & 6-color node field */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left editorial column */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-sm font-semibold text-[#156A4B] mb-4 flex flex-wrap items-center gap-2">
                <span>Diễn đàn Hợp tác Kinh tế châu Á-Thái Bình Dương (APEC)</span>
                <span aria-hidden="true" className="text-[#24A4D3]">·</span>
                <span className="font-mono-num text-[#0B6387]">1989 – Hiện tại</span>
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.45rem] font-extrabold leading-[1.08] tracking-tight text-[#0F1D2C] max-w-2xl">
                Tìm hiểu về các nền kinh tế thành viên{' '}
                <span className="relative inline-block apec-gradient-text">
                  APEC
                  <span
                    aria-hidden="true"
                    className="block h-[6px] w-full rounded-full apec-spectrum-flow mt-1"
                  />
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#33495E] max-w-xl">
                Khám phá lịch sử hình thành, kết nối thương mại xuyên Thái Bình Dương, dấu ấn Việt
                Nam và thế mạnh nổi bật của 21 nền kinh tế thành viên APEC qua bộ câu hỏi trắc
                nghiệm, thẻ lật 3D và bản đồ tương tác sống động.
              </p>
            </div>

            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartQuiz('all')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-white apec-cta-gradient rounded-xl interactive-lift whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] cursor-pointer"
                >
                  <span>Thử sức bộ câu hỏi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('flashcards')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-[#6A2E8C] bg-white/95 hover:bg-[#F5EBFA] border border-[#AB69CE]/45 rounded-xl interactive-lift whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AB69CE] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#AB69CE]" />
                  <span>Xem thẻ hỏi đáp 3D</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('economies')}
                  className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-[#156A4B] hover:text-[#0F1D2C] rounded-xl transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#42AE85] cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#42AE85]" />
                  <span>Bản đồ 21 nền kinh tế thành viên APEC</span>
                </button>
              </div>

              {/* Clean unboxed personal progress line */}
              <div className="mt-6 pt-5 border-t border-[#0F1D2C]/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#33495E]">
                <span>
                  Điểm cao nhất:{' '}
                  <strong className="font-mono-num text-[#156A4B]">
                    {progress.bestScorePercent}%
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Thẻ đã nắm vững:{' '}
                  <strong className="font-mono-num text-[#0B6387]">
                    {progress.masteredIds.length}/24
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Chuỗi đúng dài nhất:{' '}
                  <strong className="font-mono-num text-[#A6361D]">{progress.bestStreak}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right interactive 6-pillar topic launcher card */}
          <div className="lg:col-span-5 flex">
            <div className="w-full bg-white/88 backdrop-blur-md border border-[#24A4D3]/22 rounded-2xl p-6 shadow-[0_14px_38px_-14px_rgba(36,164,211,0.22)] flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 apec-spectrum-bar" aria-hidden="true" />
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg font-bold text-[#0F1D2C]">
                    6 chủ đề học tương tác
                  </h2>
                  <span className="text-xs font-mono-num font-semibold text-[#0B6387]">
                    24 câu hỏi
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {APEC_TOPICS.map((topic, index) => {
                    const useDarkInk =
                      topic.colorHex === '#FFCC00' || topic.colorHex === '#98C44C';
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onStartQuiz(topic.id)}
                        style={{
                          background: topic.cardBg,
                          borderColor: topic.borderHex,
                        }}
                        className="group w-full text-left px-4 py-3 border rounded-xl flex items-center justify-between gap-3 interactive-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            aria-hidden="true"
                            className="w-8 h-8 rounded-full font-mono-num text-xs font-bold flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-110"
                            style={{
                              backgroundColor: topic.colorHex,
                              color: useDarkInk ? '#0F1D2C' : '#FFFFFF',
                            }}
                          >
                            0{index + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F1D2C] truncate">
                              {topic.title}
                            </div>
                            <div
                              className="text-xs font-medium truncate"
                              style={{ color: topic.textHex }}
                            >
                              4 câu hỏi trắc nghiệm
                            </div>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 group-hover:translate-x-0.5 transition-all shrink-0"
                          style={{ color: topic.textHex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column animated milestone strip below hero split */}
        <div className="mt-10 pt-8 border-t border-[#0F1D2C]/10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {APEC_STATS.map((stat, idx) => {
            const bgGradients = [
              'linear-gradient(145deg, #FFFFFF 0%, #E6F8F0 100%)',
              'linear-gradient(145deg, #FFFFFF 0%, #E3F5FD 100%)',
              'linear-gradient(145deg, #FFFFFF 0%, #FDECE8 100%)',
              'linear-gradient(145deg, #FFFFFF 0%, #F5EAFA 100%)',
            ];
            const numberColors = ['#156A4B', '#0B6387', '#A6361D', '#6A2E8C'];
            return (
              <div
                key={stat.label}
                style={{
                  background: bgGradients[idx % bgGradients.length],
                  borderColor: `${stat.colorHex}55`,
                }}
                className="border rounded-xl p-4 sm:p-5 overflow-hidden relative interactive-lift shadow-[0_6px_20px_-10px_rgba(15,29,44,0.12)]"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: stat.colorHex }}
                />
                <div
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: numberColors[idx % numberColors.length] }}
                >
                  <AnimatedCounter target={stat.value} />
                  {stat.suffix}
                </div>
                <div className="mt-1 text-xs sm:text-sm font-medium text-[#33495E]">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
