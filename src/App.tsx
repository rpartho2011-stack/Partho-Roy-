import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  ALL_DEVICES,
  APP_CATEGORIES,
  AppCategory,
  DeviceKey,
  LanguageCode,
  PublishedApp,
} from './types/app';
import { TRANSLATIONS } from './i18n/translations';
import { detectCurrentDevice, getDeviceLabel } from './lib/deviceDetect';
import { STARTER_SHOWCASE_APPS, triggerAppPackageDownload } from './data/starterApps';
import {
  auth,
  db,
  handleFirestoreError,
  isOwnerAccount,
  OperationType,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { AppCard } from './components/AppCard';
import { AppDetailModal } from './components/AppDetailModal';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { InstallStoreModal } from './components/InstallStoreModal';
import { DeviceIcon } from './components/DeviceIcon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function ZyntrovaStore() {
  const [lang, setLang] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('zyntrova_lang');
    return saved === 'en' ? 'en' : 'bn';
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('zyntrova_theme');
    return saved ? saved === 'dark' : true;
  });

  const [detectedDevice] = useState<DeviceKey>(() => detectCurrentDevice());
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState<DeviceKey | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudApps, setCloudApps] = useState<PublishedApp[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [announcement, setAnnouncement] = useState('');

  const [selectedApp, setSelectedApp] = useState<PublishedApp | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const isOwner = isOwnerAccount(user);
  const t = TRANSLATIONS[lang];

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('zyntrova_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('zyntrova_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('zyntrova_lang', lang);
  }, [lang]);

  // Capture browser PWA install prompt
  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load apps and storefront settings (bounded reads, no polling)
  const loadStoreData = useCallback(async () => {
    if (!authReady) return;
    setLoadingApps(true);
    const appsPath = 'apps';
    try {
      const q = isOwner
        ? query(collection(db, 'apps'), orderBy('updatedAt', 'desc'), limit(60))
        : query(
            collection(db, 'apps'),
            where('status', '==', 'published'),
            limit(60),
          );
      const snap = await getDocs(q);
      const loaded: PublishedApp[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            tagline: String(data.tagline || ''),
            description: String(data.description || ''),
            category: (data.category as AppCategory) || 'Utilities',
            version: String(data.version || '1.0.0'),
            sizeLabel: String(data.sizeLabel || '10 MB'),
            developer: String(data.developer || 'Zyntrova Studio'),
            iconUrl: String(data.iconUrl || ''),
            accentColor: String(data.accentColor || '#2563EB'),
            status: (data.status as 'published' | 'draft') || 'published',
            featured: Boolean(data.featured),
            supportedDevices: Array.isArray(data.supportedDevices)
              ? (data.supportedDevices as DeviceKey[])
              : (['web'] as DeviceKey[]),
            primaryDownloadUrl: String(data.primaryDownloadUrl || ''),
            androidUrl: String(data.androidUrl || ''),
            iosUrl: String(data.iosUrl || ''),
            macosUrl: String(data.macosUrl || ''),
            windowsUrl: String(data.windowsUrl || ''),
            tvUrl: String(data.tvUrl || ''),
            webUrl: String(data.webUrl || ''),
            releaseNotes: String(data.releaseNotes || ''),
            ownerId: String(data.ownerId || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        })
        .sort((a, b) => {
          const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
      setCloudApps(loaded);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, appsPath);
      } catch {
        // Gracefully degrade to starter showcase if offline or index pending
        setCloudApps([]);
      }
    } finally {
      setLoadingApps(false);
    }

    try {
      const settingsSnap = await getDoc(doc(db, 'site_settings', 'storefront'));
      if (settingsSnap.exists()) {
        setAnnouncement(String(settingsSnap.data().announcement || ''));
      }
    } catch {
      // Optional announcement doc may not exist yet
    }
  }, [authReady, isOwner]);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  // Show published cloud apps if available; otherwise show curated showcase apps so visitors never see an empty storefront
  const visibleApps = useMemo(() => {
    const publishedCloud = cloudApps.filter((a) => a.status === 'published');
    if (publishedCloud.length > 0) return publishedCloud;
    return STARTER_SHOWCASE_APPS;
  }, [cloudApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleApps.filter((app) => {
      const matchesDevice =
        selectedDeviceFilter === 'all' ||
        app.supportedDevices.includes(selectedDeviceFilter);
      const matchesCategory =
        selectedCategory === 'all' || app.category === selectedCategory;
      const matchesSearch =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.tagline.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q);
      return matchesDevice && matchesCategory && matchesSearch;
    });
  }, [visibleApps, selectedDeviceFilter, selectedCategory, searchQuery]);

  function handleQuickDownload(app: PublishedApp) {
    const targetDevice =
      selectedDeviceFilter !== 'all'
        ? selectedDeviceFilter
        : app.supportedDevices.includes(detectedDevice)
        ? detectedDevice
        : app.supportedDevices[0] || 'web';
    const res = triggerAppPackageDownload(app, targetDevice);
    setToastMsg(
      res.mode === 'external'
        ? lang === 'bn'
          ? `${app.name} (${getDeviceLabel(targetDevice, lang)}) চালু হয়েছে`
          : `Opened ${app.name} for ${getDeviceLabel(targetDevice, lang)}`
        : lang === 'bn'
        ? `${app.name} (${getDeviceLabel(targetDevice, lang)}) ডাউনলোড শুরু হয়েছে`
        : `Downloading ${app.name} for ${getDeviceLabel(targetDevice, lang)}`,
    );
    setTimeout(() => setToastMsg(''), 3500);
  }

  async function handleNativeInstall(): Promise<boolean> {
    if (!deferredInstallPrompt) return false;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
    return choice.outcome === 'accepted';
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <Header
        lang={lang}
        isOwner={isOwner}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenInstallStore={() => setInstallModalOpen(true)}
      />

      <main className="flex-1">
        <HeroShowcase
          lang={lang}
          onChangeLang={setLang}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          detectedDevice={detectedDevice}
          announcement={announcement}
          onOpenInstallStore={() => setInstallModalOpen(true)}
        />

        {/* Section 2: Interactive Multi-Device Filter & Catalog */}
        <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.catalogHeading}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {filteredApps.length}{' '}
                {lang === 'bn' ? 'টি অ্যাপ ইনস্টলের জন্য প্রস্তুত' : 'applications ready across platforms'}
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-2 focus:outline-[#2563EB]"
              />
            </div>
          </div>

          {/* Device Filter Tabs */}
          <div
            id="devices"
            className="mt-6 flex items-center gap-2 overflow-x-auto pb-2"
            role="tablist"
            aria-label="Device Filter"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedDeviceFilter === 'all'}
              onClick={() => setSelectedDeviceFilter('all')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedDeviceFilter === 'all'
                  ? 'bg-slate-900 dark:bg-[#2563EB] text-white'
                  : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t.allDevices}
            </button>
            {ALL_DEVICES.map((dev) => {
              const active = selectedDeviceFilter === dev;
              return (
                <button
                  key={dev}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDeviceFilter(dev)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-[#2563EB] text-white'
                      : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <DeviceIcon device={dev} className="w-3.5 h-3.5" />
                  <span>{getDeviceLabel(dev, lang)}</span>
                </button>
              );
            })}
          </div>

          {/* Category Filter Bar */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.allCategories}
            </button>
            {APP_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.categories[cat]}
              </button>
            ))}
          </div>

          {/* Apps Grid */}
          {loadingApps && cloudApps.length === 0 ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-52 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse"
                />
              ))}
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {t.noAppsTitle}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                {t.noAppsDesc}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedDeviceFilter('all');
                }}
                className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
              >
                {t.allDevices}
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredApps.map((app) => (
                <AppCard
                  key={app.id}
                  app={app}
                  lang={lang}
                  activeDevice={
                    selectedDeviceFilter === 'all' ? detectedDevice : selectedDeviceFilter
                  }
                  onSelect={(item) => setSelectedApp(item)}
                  onQuickDownload={handleQuickDownload}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Cross-Screen Architecture & Compatibility Proof */}
        <section
          id="compatibility"
          className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-[#0B0F17]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white text-balance">
                {lang === 'bn'
                  ? 'মোবাইল থেকে স্মার্ট টিভি — প্রতিটি স্ক্রিনে একই গতি'
                  : 'Engineered for Phones, Tablets, Laptops, and Smart TVs'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'bn'
                  ? 'Zyntrova স্বয়ংক্রিয়ভাবে ভিজিটরের ডিভাইস শনাক্ত করে এবং অ্যান্ড্রয়েড, আইফোন, আইপ্যাড, ম্যাকবুক, উইন্ডোজ বা টিভির জন্য সঠিক প্যাকেজ ও ইনস্টলেশন গাইড দেখায়।'
                  : 'Zyntrova automatically detects your device and serves the matching package format, responsive layout, and step-by-step installation guide.'}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {ALL_DEVICES.map((dev) => (
                <button
                  key={dev}
                  type="button"
                  onClick={() => {
                    setSelectedDeviceFilter(dev);
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 hover:border-[#2563EB] dark:hover:border-blue-500 transition-colors cursor-pointer"
                >
                  <DeviceIcon device={dev} className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
                  <div className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {getDeviceLabel(dev, lang)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'অ্যাপস দেখুন' : 'View builds'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D16] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">
              Zyntrova
            </span>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.footerTagline}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {t.navInstall}
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {t.adminStudioBtn}
            </button>
            <span>© {new Date().getFullYear()} Zyntrova</span>
          </div>
        </div>
      </footer>

      {/* Non-blocking brief download confirmation toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 dark:bg-[#2563EB] text-white px-4 py-3 text-xs sm:text-sm font-medium shadow-lg"
        >
          {toastMsg}
        </div>
      )}

      {/* Modals */}
      <AppDetailModal
        app={selectedApp}
        lang={lang}
        detectedDevice={detectedDevice}
        user={user}
        onClose={() => setSelectedApp(null)}
      />

      <AdminConsoleModal
        isOpen={adminOpen}
        lang={lang}
        user={user}
        cloudApps={cloudApps}
        currentAnnouncement={announcement}
        onClose={() => setAdminOpen(false)}
        onRefreshApps={loadStoreData}
        onUpdateAnnouncement={setAnnouncement}
      />

      <InstallStoreModal
        isOpen={installModalOpen}
        lang={lang}
        detectedDevice={detectedDevice}
        canPromptInstall={Boolean(deferredInstallPrompt)}
        onTriggerNativeInstall={handleNativeInstall}
        onClose={() => setInstallModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ZyntrovaStore />
    </ErrorBoundary>
  );
}
