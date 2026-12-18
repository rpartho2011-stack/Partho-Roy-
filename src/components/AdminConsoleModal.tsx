import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ALL_DEVICES,
  APP_CATEGORIES,
  AppCategory,
  AppStatus,
  BLUEPRINT_LIMITS,
  DeviceKey,
  LanguageCode,
  PublishedApp,
} from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';
import { getDeviceLabel } from '../lib/deviceDetect';
import { BUILTIN_ICON_OPTIONS, STARTER_SHOWCASE_APPS } from '../data/starterApps';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isOwnerAccount,
  OperationType,
  OWNER_ADMIN_EMAIL,
} from '../lib/firebase';
import { DeviceIcon } from './DeviceIcon';

interface AdminConsoleModalProps {
  isOpen: boolean;
  lang: LanguageCode;
  user: User | null;
  cloudApps: PublishedApp[];
  currentAnnouncement: string;
  onClose: () => void;
  onRefreshApps: () => Promise<void>;
  onUpdateAnnouncement: (text: string) => void;
}

interface AppFormState {
  id: string | null;
  name: string;
  tagline: string;
  description: string;
  category: AppCategory;
  version: string;
  sizeLabel: string;
  developer: string;
  iconUrl: string;
  accentColor: string;
  status: AppStatus;
  featured: boolean;
  supportedDevices: DeviceKey[];
  primaryDownloadUrl: string;
  androidUrl: string;
  iosUrl: string;
  macosUrl: string;
  windowsUrl: string;
  tvUrl: string;
  webUrl: string;
  releaseNotes: string;
}

function createEmptyForm(): AppFormState {
  return {
    id: null,
    name: '',
    tagline: '',
    description: '',
    category: 'Utilities',
    version: '1.0.0',
    sizeLabel: '12 MB',
    developer: 'Zyntrova Studio',
    iconUrl: BUILTIN_ICON_OPTIONS[0].url,
    accentColor: '#2563EB',
    status: 'published',
    featured: true,
    supportedDevices: ['android', 'ios', 'macos', 'windows', 'tv', 'web'],
    primaryDownloadUrl: '',
    androidUrl: '',
    iosUrl: '',
    macosUrl: '',
    windowsUrl: '',
    tvUrl: '',
    webUrl: '',
    releaseNotes: '',
  };
}

export function AdminConsoleModal({
  isOpen,
  lang,
  user,
  cloudApps,
  currentAnnouncement,
  onClose,
  onRefreshApps,
  onUpdateAnnouncement,
}: AdminConsoleModalProps) {
  const t = TRANSLATIONS[lang];
  const isOwner = isOwnerAccount(user);

  const [activeTab, setActiveTab] = useState<'publish' | 'manage' | 'settings'>('publish');
  const [form, setForm] = useState<AppFormState>(createEmptyForm);
  const [announcementDraft, setAnnouncementDraft] = useState(currentAnnouncement);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    setAnnouncementDraft(currentAnnouncement);
  }, [currentAnnouncement]);

  if (!isOpen) return null;

  async function handleGoogleLogin() {
    setAuthLoading(true);
    setFeedback(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setFeedback({
        type: 'err',
        msg: error instanceof Error ? error.message : 'Google Sign-In failed.',
      });
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setFeedback(null);
  }

  async function compressGalleryImage(file: File): Promise<string> {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not read selected image.'));
        el.src = objectUrl;
      });

      const size = 192;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported.');

      // Center-crop to square
      const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
      const sx = ((img.naturalWidth || img.width) - minSide) / 2;
      const sy = ((img.naturalHeight || img.height) - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      const candidates = [
        canvas.toDataURL('image/webp', 0.82),
        canvas.toDataURL('image/webp', 0.65),
        canvas.toDataURL('image/jpeg', 0.78),
        canvas.toDataURL('image/jpeg', 0.58),
      ];
      const valid = candidates.find((c) => c.length <= 38000);
      if (!valid) {
        throw new Error('Selected image is too complex; try a simpler icon image.');
      }
      return valid;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function handleGalleryFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await compressGalleryImage(file);
      setForm((prev) => ({ ...prev, iconUrl: dataUrl }));
      setFeedback({
        type: 'ok',
        msg:
          lang === 'bn'
            ? 'গ্যালারি থেকে ছবি সফলভাবে যুক্ত হয়েছে!'
            : 'Gallery image cropped and attached as app icon!',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Image upload failed.',
      });
    }
  }

  function toggleDevice(dev: DeviceKey) {
    setForm((prev) => {
      const exists = prev.supportedDevices.includes(dev);
      if (exists && prev.supportedDevices.length === 1) return prev;
      const next = exists
        ? prev.supportedDevices.filter((d) => d !== dev)
        : [...prev.supportedDevices, dev].slice(0, BLUEPRINT_LIMITS.MAX_DEVICES);
      return { ...prev, supportedDevices: next };
    });
  }

  function loadAppForEdit(app: PublishedApp) {
    setForm({
      id: app.id,
      name: app.name,
      tagline: app.tagline,
      description: app.description,
      category: app.category,
      version: app.version,
      sizeLabel: app.sizeLabel,
      developer: app.developer,
      iconUrl: app.iconUrl,
      accentColor: app.accentColor,
      status: app.status,
      featured: app.featured,
      supportedDevices: app.supportedDevices.length ? app.supportedDevices : ['web'],
      primaryDownloadUrl: app.primaryDownloadUrl,
      androidUrl: app.androidUrl,
      iosUrl: app.iosUrl,
      macosUrl: app.macosUrl,
      windowsUrl: app.windowsUrl,
      tvUrl: app.tvUrl,
      webUrl: app.webUrl,
      releaseNotes: app.releaseNotes,
    });
    setActiveTab('publish');
    setFeedback(null);
  }

  async function handleSaveApp(e: FormEvent) {
    e.preventDefault();
    if (!user || !isOwner) return;

    const cleanVersion = (form.version.trim().replace(/[^a-zA-Z0-9._-]/g, '') || '1.0.0').slice(
      0,
      BLUEPRINT_LIMITS.VERSION_MAX,
    );
    const cleanAccent = BLUEPRINT_LIMITS.ACCENT_PATTERN.test(form.accentColor.trim())
      ? form.accentColor.trim()
      : '#2563EB';
    const cleanDevices = form.supportedDevices.slice(0, BLUEPRINT_LIMITS.MAX_DEVICES);
    const cleanIcon =
      form.iconUrl.trim().slice(0, BLUEPRINT_LIMITS.ICON_URL_MAX) ||
      BUILTIN_ICON_OPTIONS[0].url;

    const payloadFields = {
      name: form.name.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX),
      tagline: form.tagline.trim().slice(0, BLUEPRINT_LIMITS.TAGLINE_MAX),
      description: form.description.trim().slice(0, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      category: form.category,
      version: cleanVersion,
      sizeLabel: (form.sizeLabel.trim() || '10 MB').slice(0, BLUEPRINT_LIMITS.SIZE_MAX),
      developer: (form.developer.trim() || 'Zyntrova Studio').slice(
        0,
        BLUEPRINT_LIMITS.DEVELOPER_MAX,
      ),
      iconUrl: cleanIcon,
      accentColor: cleanAccent,
      status: form.status,
      featured: form.featured,
      supportedDevices: cleanDevices.length ? cleanDevices : (['web'] as DeviceKey[]),
      primaryDownloadUrl: form.primaryDownloadUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      androidUrl: form.androidUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      iosUrl: form.iosUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      macosUrl: form.macosUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      windowsUrl: form.windowsUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      tvUrl: form.tvUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      webUrl: form.webUrl.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      releaseNotes: form.releaseNotes.trim().slice(0, BLUEPRINT_LIMITS.RELEASE_NOTES_MAX),
    };

    if (!payloadFields.name || !payloadFields.tagline || !payloadFields.description) {
      setFeedback({
        type: 'err',
        msg:
          lang === 'bn'
            ? 'অ্যাপের নাম, সংক্ষিপ্ত বিবরণ এবং বিস্তারিত তথ্য পূরণ করুন।'
            : 'Please fill in app name, tagline, and description.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      if (form.id) {
        const path = `apps/${form.id}`;
        try {
          await updateDoc(doc(db, 'apps', form.id), {
            ...payloadFields,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const newId = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const path = `apps/${newId}`;
        try {
          await setDoc(doc(db, 'apps', newId), {
            ...payloadFields,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }

      await onRefreshApps();
      setForm(createEmptyForm());
      setFeedback({
        type: 'ok',
        msg:
          lang === 'bn'
            ? 'অ্যাপটি সফলভাবে ক্লাউডে পাবলিশ ও সেভ হয়েছে!'
            : 'Application published and saved to cloud storefront!',
      });
    } catch (error) {
      setFeedback({
        type: 'err',
        msg: error instanceof Error ? error.message : 'Failed to save app.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteApp(appId: string) {
    if (!isOwner) return;
    setSaving(true);
    const path = `apps/${appId}`;
    try {
      await deleteDoc(doc(db, 'apps', appId));
      setConfirmDeleteId(null);
      await onRefreshApps();
      setFeedback({
        type: 'ok',
        msg: lang === 'bn' ? 'অ্যাপটি মুছে ফেলা হয়েছে।' : 'Application deleted.',
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (wrapped) {
        setFeedback({
          type: 'err',
          msg: wrapped instanceof Error ? wrapped.message : 'Delete failed.',
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncStarterApps() {
    if (!user || !isOwner) return;
    setSaving(true);
    setFeedback(null);
    const path = 'apps/batch-starter-sync';
    try {
      const batch = writeBatch(db);
      for (const starter of STARTER_SHOWCASE_APPS) {
        const ref = doc(db, 'apps', starter.id);
        batch.set(ref, {
          name: starter.name,
          tagline: starter.tagline,
          description: starter.description,
          category: starter.category,
          version: starter.version,
          sizeLabel: starter.sizeLabel,
          developer: starter.developer,
          iconUrl: starter.iconUrl,
          accentColor: starter.accentColor,
          status: starter.status,
          featured: starter.featured,
          supportedDevices: starter.supportedDevices,
          primaryDownloadUrl: starter.primaryDownloadUrl,
          androidUrl: starter.androidUrl,
          iosUrl: starter.iosUrl,
          macosUrl: starter.macosUrl,
          windowsUrl: starter.windowsUrl,
          tvUrl: starter.tvUrl,
          webUrl: starter.webUrl,
          releaseNotes: starter.releaseNotes,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await onRefreshApps();
      setFeedback({
        type: 'ok',
        msg:
          lang === 'bn'
            ? '৪টি ডেমো অ্যাপ আপনার ক্লাউড স্টোরে যুক্ত হয়েছে!'
            : 'Synced 4 starter apps to your cloud catalog!',
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch (wrapped) {
        setFeedback({
          type: 'err',
          msg: wrapped instanceof Error ? wrapped.message : 'Sync failed.',
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAnnouncement(e: FormEvent) {
    e.preventDefault();
    if (!user || !isOwner) return;
    setSaving(true);
    setFeedback(null);
    const cleanText = announcementDraft.trim().slice(0, BLUEPRINT_LIMITS.ANNOUNCEMENT_MAX);
    const path = 'site_settings/storefront';
    try {
      await setDoc(doc(db, 'site_settings', 'storefront'), {
        announcement: cleanText,
        ownerId: user.uid,
        updatedAt: serverTimestamp(),
      });
      onUpdateAnnouncement(cleanText);
      setFeedback({
        type: 'ok',
        msg:
          lang === 'bn'
            ? 'স্টোরফ্রন্ট ঘোষণা আপডেট হয়েছে।'
            : 'Storefront announcement updated.',
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch (wrapped) {
        setFeedback({
          type: 'err',
          msg: wrapped instanceof Error ? wrapped.message : 'Update failed.',
        });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-4xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <h2
              id="admin-studio-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t.adminStudioBtn}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeBtn}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7">
          {!user ? (
            <div className="max-w-md mx-auto py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                {t.ownerLoginTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.ownerLoginDesc}
              </p>
              <p className="mt-2 text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                Verified Owner: {OWNER_ADMIN_EMAIL}
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleLogin}
                className="mt-6 min-h-[48px] w-full sm:w-auto px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {authLoading ? '...' : t.signInGoogle}
              </button>
              {feedback?.type === 'err' && (
                <p className="mt-3 text-xs text-red-600 dark:text-red-400">
                  {feedback.msg}
                </p>
              )}

              {typeof window !== 'undefined' &&
                (window.location.hostname.includes('run.app') ||
                  window.location.hostname === 'localhost') && (
                  <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 text-left rounded-xl">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {lang === 'bn'
                        ? 'ফ্রি ড্র্যাগ-অ্যান্ড-ড্রপ পাবলিশ (Netlify Drop)'
                        : 'Free Drag-and-Drop Export (Netlify Drop)'}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {lang === 'bn'
                        ? 'নিচের ZIP ফাইলটি ডাউনলোড করে app.netlify.com/drop-এ ড্র্যাগ-অ্যান্ড-ড্রপ করলেই ফ্রিতে ওয়েবসাইট লাইভ হয়ে যাবে।'
                        : 'Download this compiled ZIP and drag-and-drop it onto app.netlify.com/drop to host free.'}
                    </p>
                    <a
                      href="/zyntrova-ready-deploy.zip"
                      download="zyntrova-ready-deploy.zip"
                      className="mt-3 min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#111827] text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Download className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'ড্র্যাগ-অ্যান্ড-ড্রপ ZIP ডাউনলোড করুন'
                          : 'Download Ready-to-Drop ZIP'}
                      </span>
                    </a>
                  </div>
                )}
            </div>
          ) : !isOwner ? (
            <div className="max-w-md mx-auto py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                {t.accessDeniedTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.accessDeniedDesc}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Signed in as: {user.email}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.signOut}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Admin Segmented Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('publish');
                      setFeedback(null);
                    }}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === 'publish'
                        ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {form.id ? t.editApp : t.publishNewApp}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('manage');
                      setFeedback(null);
                    }}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === 'manage'
                        ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.manageApps} ({cloudApps.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setFeedback(null);
                    }}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === 'settings'
                        ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.storeSettings}
                  </button>
                </div>

                {form.id && activeTab === 'publish' && (
                  <button
                    type="button"
                    onClick={() => setForm(createEmptyForm())}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                  >
                    + {t.publishNewApp}
                  </button>
                )}
              </div>

              {feedback && (
                <div
                  className={`rounded-xl p-3.5 text-xs sm:text-sm font-medium ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                  }`}
                >
                  {feedback.msg}
                </div>
              )}

              {/* Tab 1: Publish / Edit App */}
              {activeTab === 'publish' && (
                <form onSubmit={handleSaveApp} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {lang === 'bn' ? 'অ্যাপের নাম *' : 'App Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Zyntrova Player"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value as AppCategory })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                      >
                        {APP_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {t.categories[cat]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'bn' ? 'সংক্ষিপ্ত পরিচিতি (Tagline) *' : 'Short Tagline *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.TAGLINE_MAX}
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      placeholder={
                        lang === 'bn'
                          ? 'এক লাইনে অ্যাপটির মূল কাজ লিখুন'
                          : 'Concise one-line description'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'bn' ? 'বিস্তারিত বিবরণ *' : 'Full Description *'}
                    </label>
                    <textarea
                      required
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.DESCRIPTION_MAX}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.versionLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.VERSION_MAX}
                        value={form.version}
                        onChange={(e) => setForm({ ...form, version: e.target.value })}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm font-mono-nums text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.sizeLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.SIZE_MAX}
                        value={form.sizeLabel}
                        onChange={(e) => setForm({ ...form, sizeLabel: e.target.value })}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm font-mono-nums text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {t.developerLabel}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.DEVELOPER_MAX}
                        value={form.developer}
                        onChange={(e) => setForm({ ...form, developer: e.target.value })}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Icon Picker + Phone Gallery Upload + URL */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {lang === 'bn'
                        ? 'অ্যাপ আইকন (ফোনের গ্যালারি থেকে ছবি দিন অথবা পছন্দ করুন)'
                        : 'App Icon (Upload from Phone Gallery, Preset, or URL)'}
                    </label>
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#2563EB] bg-slate-100 dark:bg-slate-800 shrink-0">
                        <img
                          src={form.iconUrl || BUILTIN_ICON_OPTIONS[0].url}
                          alt="Selected app icon preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <label className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors cursor-pointer">
                        <ImagePlus className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {lang === 'bn' ? 'গ্যালারি থেকে ছবি দিন' : 'Pick from Gallery'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleGalleryFileChange}
                          className="sr-only"
                        />
                      </label>

                      <div className="flex items-center gap-2">
                        {BUILTIN_ICON_OPTIONS.map((opt) => (
                          <button
                            key={opt.url}
                            type="button"
                            onClick={() => setForm({ ...form, iconUrl: opt.url })}
                            className={`relative w-11 h-11 rounded-xl overflow-hidden border-2 transition-transform cursor-pointer ${
                              form.iconUrl === opt.url
                                ? 'border-[#2563EB] scale-105'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                            title={opt.label}
                          >
                            <img
                              src={opt.url}
                              alt={opt.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.ICON_URL_MAX}
                      value={form.iconUrl.startsWith('data:image/') ? '' : form.iconUrl}
                      onChange={(e) => setForm({ ...form, iconUrl: e.target.value })}
                      placeholder={
                        form.iconUrl.startsWith('data:image/')
                          ? lang === 'bn'
                            ? 'গ্যালারির ছবি যুক্ত হয়েছে (বদলাতে চাইলে নতুন ছবি দিন বা URL লিখুন)'
                            : 'Gallery image attached (upload another or paste URL to replace)'
                          : 'https://... or /src/assets/...'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-mono-nums text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Supported Devices Multi-Toggle */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {t.supportedOn}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ALL_DEVICES.map((dev) => {
                        const selected = form.supportedDevices.includes(dev);
                        return (
                          <button
                            key={dev}
                            type="button"
                            onClick={() => toggleDevice(dev)}
                            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <DeviceIcon device={dev} className="w-4 h-4" />
                            <span>{getDeviceLabel(dev, lang)}</span>
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Download Links */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-[#111827]">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {lang === 'bn'
                        ? 'ডাউনলোড / ইনস্টল লিংক (যেসব ডিভাইসের লিংক নেই সেগুলোতে অটো-ইউনিভার্সাল প্যাকেজ তৈরি হবে)'
                        : 'Package & Download URLs (blank platforms fall back to Primary URL or Universal Installer)'}
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'bn' ? 'প্রাইমারি / ইউনিভার্সাল লিংক' : 'Primary / Universal Download URL'}
                      </label>
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.primaryDownloadUrl}
                        onChange={(e) =>
                          setForm({ ...form, primaryDownloadUrl: e.target.value })
                        }
                        placeholder="https://example.com/my-app"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.androidUrl}
                        onChange={(e) => setForm({ ...form, androidUrl: e.target.value })}
                        placeholder="Android APK URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.iosUrl}
                        onChange={(e) => setForm({ ...form, iosUrl: e.target.value })}
                        placeholder="iPhone / iPad URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.macosUrl}
                        onChange={(e) => setForm({ ...form, macosUrl: e.target.value })}
                        placeholder="MacBook / macOS DMG URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.windowsUrl}
                        onChange={(e) => setForm({ ...form, windowsUrl: e.target.value })}
                        placeholder="Windows EXE URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.tvUrl}
                        onChange={(e) => setForm({ ...form, tvUrl: e.target.value })}
                        placeholder="Smart TV APK / URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        maxLength={BLUEPRINT_LIMITS.URL_MAX}
                        value={form.webUrl}
                        onChange={(e) => setForm({ ...form, webUrl: e.target.value })}
                        placeholder="Web App / PWA URL"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.releaseNotes}
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.RELEASE_NOTES_MAX}
                      value={form.releaseNotes}
                      onChange={(e) => setForm({ ...form, releaseNotes: e.target.value })}
                      placeholder="What's new in this release..."
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Status + Featured */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-4">
                      <select
                        value={form.status}
                        onChange={(e) =>
                          setForm({ ...form, status: e.target.value as AppStatus })
                        }
                        className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium text-slate-900 dark:text-white"
                      >
                        <option value="published">{t.publishStatus}</option>
                        <option value="draft">{t.draftStatus}</option>
                      </select>

                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                          className="w-4 h-4 accent-[#2563EB]"
                        />
                        <span>{t.featuredToggle}</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[48px] w-full sm:w-auto px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{saving ? t.publishing : t.saveAppBtn}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Tab 2: Manage Cloud Apps */}
              {activeTab === 'manage' && (
                <div className="space-y-4">
                  {cloudApps.length === 0 && (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {lang === 'bn'
                          ? 'আপনার ক্লাউড ডাটাবেসে এখনো কোনো অ্যাপ যুক্ত করা হয়নি। নিচের বাটনে ক্লিক করে ৪টি রেডি অ্যাপ যুক্ত করতে পারেন অথবা নিজে নতুন অ্যাপ তৈরি করুন।'
                          : 'No cloud apps yet. You can import the 4 showcase apps or publish your own.'}
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSyncStarterApps}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-blue-700 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>{t.syncStarterBtn}</span>
                      </button>
                    </div>
                  )}

                  {cloudApps.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.iconUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {item.status === 'published' ? t.publishStatus : t.draftStatus} · v
                            {item.version} · {item.sizeLabel}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadAppForEdit(item)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDeleteApp(item.id)}
                              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              {t.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              {t.cancelBtn}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.deleteBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 3: Storefront Settings */}
              {activeTab === 'settings' && (
                <form onSubmit={handleSaveAnnouncement} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'bn'
                        ? 'হোমপেজ ঘোষণা ব্যানার (ফাঁকা রাখলে ব্যানার লুকানো থাকবে)'
                        : 'Storefront Top Announcement (leave blank to hide)'}
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.ANNOUNCEMENT_MAX}
                      value={announcementDraft}
                      onChange={(e) => setAnnouncementDraft(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'যেমন: নতুন অ্যাপস এখন Android, iOS ও Smart TV-তে উপলব্ধ!'
                          : 'e.g. New universal builds now live across all platforms.'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                  >
                    {saving ? t.publishing : lang === 'bn' ? 'সেটিংস সেভ করুন' : 'Save Settings'}
                  </button>

                  {typeof window !== 'undefined' &&
                    (window.location.hostname.includes('run.app') ||
                      window.location.hostname === 'localhost') && (
                      <div className="pt-5 mt-5 border-t border-slate-200 dark:border-slate-800">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {lang === 'bn'
                            ? 'ফ্রি ড্র্যাগ-অ্যান্ড-ড্রপ পাবলিশ (Netlify Drop)'
                            : 'Free Drag-and-Drop Export (Netlify Drop)'}
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {lang === 'bn'
                            ? 'নিচের ZIP ফাইলটি ডাউনলোড করে app.netlify.com/drop-এ দিলে সম্পূর্ণ ফ্রিতে লাইভ হয়ে যাবে।'
                            : 'Download this compiled ZIP and drop it on app.netlify.com/drop for instant free hosting.'}
                        </p>
                        <a
                          href="/zyntrova-ready-deploy.zip"
                          download="zyntrova-ready-deploy.zip"
                          className="mt-3 min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#111827] text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Download className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'ড্র্যাগ-অ্যান্ড-ড্রপ ZIP ডাউনলোড করুন'
                              : 'Download Ready-to-Drop ZIP'}
                          </span>
                        </a>
                      </div>
                    )}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
