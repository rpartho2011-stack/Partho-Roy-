import { CheckCircle2, MonitorSmartphone, X } from 'lucide-react';
import { ALL_DEVICES, DeviceKey, LanguageCode } from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';
import { DEVICE_META, getDeviceLabel } from '../lib/deviceDetect';
import { DeviceIcon } from './DeviceIcon';

interface InstallStoreModalProps {
  isOpen: boolean;
  lang: LanguageCode;
  detectedDevice: DeviceKey;
  canPromptInstall: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallStoreModal({
  isOpen,
  lang,
  detectedDevice,
  canPromptInstall,
  onTriggerNativeInstall,
  onClose,
}: InstallStoreModalProps) {
  const t = TRANSLATIONS[lang];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-store-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <MonitorSmartphone className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
            <h2
              id="install-store-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t.installStoreModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.installStoreModalDesc}
          </p>

          {canPromptInstall && (
            <button
              type="button"
              onClick={async () => {
                const accepted = await onTriggerNativeInstall();
                if (accepted) onClose();
              }}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.installPromptBtn}</span>
            </button>
          )}

          <div className="space-y-3">
            {ALL_DEVICES.map((dev) => {
              const isCurrent = dev === detectedDevice;
              const info = DEVICE_META[dev];
              return (
                <div
                  key={dev}
                  className={`rounded-xl border p-4 ${
                    isCurrent
                      ? 'border-[#2563EB] bg-blue-50/40 dark:bg-blue-950/25'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                      <DeviceIcon device={dev} className="w-4 h-4 text-[#2563EB]" />
                      <span>{getDeviceLabel(dev, lang)}</span>
                    </div>
                    {isCurrent && (
                      <span className="text-xs font-medium text-[#2563EB] dark:text-blue-400">
                        {t.detectedPrefix}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'bn' ? info.installGuideBn : info.installGuideEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
