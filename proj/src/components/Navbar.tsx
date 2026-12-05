import { ArrowLeftRight, BookOpen, Menu, User, X } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { NavSection } from '../types/space';
import { CodedStrongLogo } from './CodedStrongLogo';
import { LanguageSwitch } from './LanguageSwitch';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  selectedSiteName: string;
  explorerName?: string;
  onOpenProfileHub?: () => void;
  onOpenGlossary?: () => void;
  onReturnToSelector: () => void;
  onSwitchToGameMode: () => void;
}

export function Navbar({
  activeSection,
  onNavigate,
  selectedSiteName,
  explorerName,
  onOpenProfileHub,
  onOpenGlossary,
  onReturnToSelector,
  onSwitchToGameMode,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t, language } = useI18n();

  const navItems: { id: NavSection; label: string }[] = [
    { id: 'inicio', label: t.nav.inicio },
    { id: 'globo', label: t.nav.globo },
    { id: 'sitios', label: t.nav.sitios },
    { id: 'explorar', label: t.nav.explorar },
    { id: 'marte', label: t.common.mars },
    { id: 'luna', label: t.common.moon },
    { id: 'comparacion', label: t.nav.comparacion },
    { id: 'simulador', label: t.nav.simulador },
    { id: 'docente', label: t.nav.docente },
    { id: 'informes', label: t.nav.informes },
  ];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/90 bg-[#06070B]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-8">
        {/* Zone 1: Brand mark with logo left of CODEDSTRONG title */}
        <button
          type="button"
          onClick={() => handleSelect('inicio')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-md py-1"
        >
          <CodedStrongLogo size={32} />
          <span className="font-display text-sm font-bold tracking-wider text-slate-100">
            CODEDSTRONG
          </span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label={language === 'en' ? 'Primary navigation' : 'Navegación principal'}
          className="hidden xl:flex items-center gap-3.5"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-link-${item.id}`}
                onClick={() => handleSelect(item.id)}
                className={`relative py-1.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded ${
                  isActive ? 'text-[#38BDF8]' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#38BDF8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language, Glossary, Active site, Profile & Mode switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <LanguageSwitch compact />
          </div>

          <PWAInstallButton className="hidden lg:inline-flex" />

          {onOpenGlossary && (
            <button
              type="button"
              data-testid="open-glossary-btn"
              onClick={onOpenGlossary}
              title={t.nav.glossary}
              className="hidden md:inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0D1119] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span className="hidden 2xl:inline">{t.nav.glossary}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSelect('explorar')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-[#38BDF8]/20 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            title={selectedSiteName}
          >
            <span className="max-w-[120px] truncate">{selectedSiteName}</span>
          </button>

          {onOpenProfileHub && explorerName && (
            <button
              type="button"
              onClick={onOpenProfileHub}
              title={t.nav.profileTooltip}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-2.5 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8] whitespace-nowrap shrink-0"
            >
              <User className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span className="max-w-[96px] truncate">{explorerName}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="info-return-selector"
            onClick={onReturnToSelector}
            title={t.common.backToModes}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-[#E11D2E]/70 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span>{t.common.modesBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.common.close : 'Menu'}
            aria-expanded={mobileOpen}
            className="inline-flex xl:hidden items-center justify-center rounded-md border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile / tablet drawer */}
      {mobileOpen && (
        <nav
          aria-label={language === 'en' ? 'Mobile navigation' : 'Navegación móvil'}
          className="xl:hidden border-t border-slate-800 bg-[#0D1119] px-4 py-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-1">
            <LanguageSwitch />
            {onOpenGlossary && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenGlossary();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#06070B] px-3 py-1.5 text-xs font-medium text-sky-300"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {t.nav.glossary}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium text-center transition-colors ${
                    isActive
                      ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-sky-300'
                      : 'border-slate-800 bg-[#06070B] text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onReturnToSelector();
              }}
              className="flex-1 rounded border border-slate-700 bg-[#06070B] py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              {t.nav.modeSelect}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSwitchToGameMode();
              }}
              className="flex-1 rounded border border-[#E11D2E]/60 bg-[#E11D2E]/15 py-2 text-xs font-medium text-rose-200 hover:bg-[#E11D2E]/25"
            >
              {t.nav.gameMode}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
