import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onStartQuickQuiz: () => void;
}

const NAV_LINKS = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'quiz', label: 'Trắc nghiệm' },
  { id: 'flashcards', label: 'Thẻ hỏi đáp' },
  { id: 'economies', label: '21 nền kinh tế thành viên APEC' },
];

export function Navbar({ activeSection, onNavigate, onStartQuickQuiz }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigate(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/94 backdrop-blur-md border-b border-[#24A4D3]/15">
      <div className="h-1.5 w-full apec-spectrum-flow" aria-hidden="true" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('overview');
          }}
          className="font-display text-lg font-extrabold tracking-tight apec-gradient-text whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24A4D3] rounded-sm"
        >
          Tìm hiểu về APEC
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-5 lg:gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.id);
                }}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24A4D3] rounded-sm ${
                  isActive ? 'text-[#0F1D2C]' : 'text-[#475A6E] hover:text-[#0B6387]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-1 h-[3px] rounded-full transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100 apec-spectrum-bar' : 'scale-x-0 bg-[#24A4D3]/40'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onStartQuickQuiz();
            }}
            className="px-4 py-2 text-sm font-semibold text-white apec-cta-gradient rounded-lg transition-all duration-150 interactive-lift whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24A4D3] cursor-pointer"
          >
            Bắt đầu ngay
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#0F1D2C]/12 text-[#0F1D2C] hover:bg-[#EEF3F7] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="md:hidden border-t border-[#0F1D2C]/8 bg-white px-4 py-3 flex flex-col gap-1 animate-panel-reveal"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.id);
                }}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EEF3F7] text-[#0F1D2C] font-semibold'
                    : 'text-[#475A6E] hover:bg-[#F7F9FB] hover:text-[#0F1D2C]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
