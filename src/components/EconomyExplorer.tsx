import { useEffect, useState } from 'react';
import { Globe2, Maximize2, Minimize2, RotateCcw } from 'lucide-react';

const MAP_ASSET_PATH = '/assets/aistudio/index_757270b5.html';

export function EconomyExplorer() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [frameKey, setFrameKey] = useState(0);

  useEffect(() => {
    if (!isExpanded) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExpanded(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExpanded]);

  const handleResetMap = () => {
    setFrameKey((prev) => prev + 1);
  };

  return (
    <section
      id="economies"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#EDF9FD] via-[#F2FBF8] to-[#F7F3FC]"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-sm font-semibold text-[#156A4B] mb-1.5">
              Bản đồ địa lý vành đai Thái Bình Dương
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1D2C] tracking-tight">
              Khám phá 21 nền kinh tế thành viên APEC
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#33495E] max-w-3xl">
              Tương tác trực tiếp trên bản đồ 21 nền kinh tế thành viên APEC: phóng to, kéo di
              chuyển, tìm kiếm thành viên, đổi màu theo chỉ số, xem khu vực Biển Đông cùng quần đảo
              Hoàng Sa và Trường Sa, hoặc theo dõi dòng thời gian các kỳ hội nghị 1989–2027.
            </p>
          </div>
        </div>

        {/* Map Frame Container (inline or in-page fullscreen overlay) */}
        <div
          className={
            isExpanded
              ? 'fixed inset-0 z-50 bg-[#0F2436]/85 backdrop-blur-sm p-2 sm:p-4 flex flex-col'
              : 'relative'
          }
          role={isExpanded ? 'dialog' : undefined}
          aria-modal={isExpanded ? true : undefined}
          aria-label={isExpanded ? 'Bản đồ 21 nền kinh tế thành viên APEC ở chế độ toàn màn hình' : undefined}
        >
          <div
            className={`scheme-light bg-white border-2 border-[#24A4D3]/30 rounded-2xl overflow-hidden shadow-[0_18px_42px_-16px_rgba(11,99,135,0.28)] flex flex-col ${
              isExpanded ? 'flex-1 min-h-0 w-full max-w-[1600px] mx-auto' : 'w-full'
            }`}
          >
            {/* 6-color APEC spectrum top accent bar */}
            <div className="h-1.5 w-full apec-spectrum-flow shrink-0" aria-hidden="true" />

            {/* Frame Control Bar */}
            <div className="px-4 sm:px-5 py-3 bg-[#F4FBFE] border-b border-[#24A4D3]/20 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#24A4D3]/15 text-[#0B6387] shrink-0">
                  <Globe2 className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#0F1D2C] truncate">
                    Bản đồ tương tác 21 nền kinh tế thành viên APEC
                  </p>
                  <p className="hidden md:block text-xs text-[#475A6E] truncate">
                    Kéo để di chuyển · Cuộn chuột để phóng to/thu nhỏ · Bấm thành viên hoặc mốc năm 1989–2027
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetMap}
                  aria-label="Đặt lại bản đồ về góc nhìn ban đầu"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border border-[#24A4D3]/30 bg-white hover:bg-[#E7F6FC] text-[#0B6387] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đặt lại bản đồ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-expanded={isExpanded}
                  aria-label={isExpanded ? 'Thu gọn bản đồ' : 'Mở rộng bản đồ toàn màn hình'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#0F2436] hover:bg-[#193852] text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isExpanded ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Toàn màn hình</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Embedded User-Provided Interactive HTML APEC Atlas */}
            <iframe
              key={frameKey}
              src={MAP_ASSET_PATH}
              title="Bản đồ tương tác 21 nền kinh tế thành viên APEC"
              data-testid="apec-html-map-frame"
              loading="eager"
              className={`w-full block border-0 bg-white ${
                isExpanded ? 'flex-1 min-h-0' : 'h-[640px] sm:h-[680px] lg:h-[710px]'
              }`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
