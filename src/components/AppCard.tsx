import { useState } from 'react';
import { Download } from 'lucide-react';
import { DeviceKey, LanguageCode, PublishedApp } from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';
import { getDeviceLabel } from '../lib/deviceDetect';
import { DeviceIcon } from './DeviceIcon';

interface AppCardProps {
  app: PublishedApp;
  lang: LanguageCode;
  activeDevice: DeviceKey;
  onSelect: (app: PublishedApp) => void;
  onQuickDownload: (app: PublishedApp) => void;
}

export function AppCard({
  app,
  lang,
  activeDevice,
  onSelect,
  onQuickDownload,
}: AppCardProps) {
  const t = TRANSLATIONS[lang];
  const [iconFailed, setIconFailed] = useState(false);

  const compatibleWithCurrent =
    app.supportedDevices.includes(activeDevice) || app.supportedDevices.includes('web');
  const displayDevice = compatibleWithCurrent
    ? activeDevice
    : app.supportedDevices[0] || 'web';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-black/30">
      <div>
        {/* Top Row: Square Icon + Title & Unboxed Metadata */}
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => onSelect(app)}
            className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700/70 bg-slate-100 dark:bg-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            {!iconFailed && app.iconUrl ? (
              <img
                src={app.iconUrl}
                alt={`${app.name} icon`}
                referrerPolicy="no-referrer"
                onError={() => setIconFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center text-white font-display text-2xl font-bold"
                style={{ backgroundColor: app.accentColor || '#2563EB' }}
              >
                {app.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{t.categories[app.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">v{app.version}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{app.sizeLabel}</span>
            </div>

            <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white truncate">
              <button
                type="button"
                onClick={() => onSelect(app)}
                className="text-left hover:underline underline-offset-4 cursor-pointer"
              >
                {app.name}
              </button>
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {app.developer}
            </p>
          </div>
        </div>

        {/* Tagline */}
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 min-h-[44px]">
          {app.tagline}
        </p>
      </div>

      {/* Bottom Row: Supported Devices + Actions */}
      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 text-slate-500 dark:text-slate-400"
          title={app.supportedDevices.map((d) => getDeviceLabel(d, lang)).join(', ')}
        >
          {app.supportedDevices.slice(0, 5).map((dev) => (
            <DeviceIcon key={dev} device={dev} className="w-4 h-4" />
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelect(app)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.detailsBtn}
          </button>
          <button
            type="button"
            onClick={() => onQuickDownload(app)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            aria-label={`${t.downloadBtn} ${app.name} (${getDeviceLabel(displayDevice, lang)})`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.downloadBtn}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
