import { LanguageCode } from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';

interface HeaderProps {
  lang: LanguageCode;
  isOwner: boolean;
  onOpenAdmin: () => void;
  onOpenInstallStore: () => void;
}

export function Header({ lang, isOwner, onOpenAdmin, onOpenInstallStore }: HeaderProps) {
  const t = TRANSLATIONS[lang];

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#090D16]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          {t.brand}
        </a>

        {/* Zone 2: 4 clean single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#catalog"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navDiscover}
          </a>
          <a
            href="#devices"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navDevices}
          </a>
          <button
            type="button"
            onClick={onOpenInstallStore}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navInstall}
          </button>
          <a
            href="#compatibility"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navReviews}
          </a>
        </nav>

        {/* Zone 3: 1 primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-slate-900 dark:bg-[#2563EB] text-white hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {isOwner ? t.publishNewApp : t.adminStudioBtn}
          </button>
        </div>
      </div>
    </header>
  );
}
