import { useState } from 'react';
import { ArrowDownToLine, MonitorSmartphone, Moon, Sun } from 'lucide-react';
import { DeviceKey, LanguageCode } from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';
import { HERO_SHOWCASE_IMAGE } from '../data/starterApps';
import { getDeviceLabel } from '../lib/deviceDetect';
import { DeviceIcon } from './DeviceIcon';

interface HeroShowcaseProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  detectedDevice: DeviceKey;
  announcement: string;
  onOpenInstallStore: () => void;
}

export function HeroShowcase({
  lang,
  onChangeLang,
  isDark,
  onToggleTheme,
  detectedDevice,
  announcement,
  onOpenInstallStore,
}: HeroShowcaseProps) {
  const t = TRANSLATIONS[lang];
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-slate-200/80 dark:border-slate-800/80">
      {announcement.trim().length > 0 && (
        <div className="bg-slate-900 dark:bg-[#111827] text-slate-100 text-xs sm:text-sm py-2 px-4 text-center border-b border-slate-800">
          <p className="max-w-5xl mx-auto truncate">{announcement}</p>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-[#2563EB] dark:text-blue-400">
              {t.heroKicker}
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-slate-900 dark:text-white text-balance">
              {t.heroTitle}
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {t.heroSubtitle}
            </p>

            {/* Primary Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                <span>{t.heroPrimaryCta}</span>
              </a>
              <button
                type="button"
                onClick={onOpenInstallStore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MonitorSmartphone className="w-4 h-4" aria-hidden="true" />
                <span>{t.heroInstallStoreCta}</span>
              </button>
            </div>

            {/* Clean unboxed workspace controls below hero CTAs */}
            <div className="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <DeviceIcon device={detectedDevice} className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                <span>{t.detectedPrefix}:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {getDeviceLabel(detectedDevice, lang)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {/* Language Segmented Control */}
                <div
                  role="group"
                  aria-label="Language"
                  className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLang('bn')}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      lang === 'bn'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLang('en')}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      lang === 'en'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>

                {/* Theme Toggle */}
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[220px] sm:min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B0F17]">
              {!imgFailed ? (
                <img
                  src={HERO_SHOWCASE_IMAGE}
                  alt="Zyntrova universal storefront running across smartphone, tablet, laptop, and smart TV"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover aspect-video lg:aspect-auto"
                />
              ) : (
                <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center bg-gradient-to-br from-[#0B0F17] via-[#111827] to-[#1E293B] text-white p-8 text-center">
                  <MonitorSmartphone className="w-12 h-12 text-blue-400 mb-3" />
                  <span className="font-display text-xl font-semibold">Zyntrova</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                <span>Android · iPhone · iPad · MacBook · Windows · Smart TV</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
