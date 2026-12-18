import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Star,
  X,
} from 'lucide-react';
import { User, signInWithPopup } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  AppReview,
  BLUEPRINT_LIMITS,
  DeviceKey,
  LanguageCode,
  PublishedApp,
} from '../types/app';
import { TRANSLATIONS } from '../i18n/translations';
import { DEVICE_META, getDeviceLabel } from '../lib/deviceDetect';
import { resolveDeviceUrl, triggerAppPackageDownload } from '../data/starterApps';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { DeviceIcon } from './DeviceIcon';

interface AppDetailModalProps {
  app: PublishedApp | null;
  lang: LanguageCode;
  detectedDevice: DeviceKey;
  user: User | null;
  onClose: () => void;
}

export function AppDetailModal({
  app,
  lang,
  detectedDevice,
  user,
  onClose,
}: AppDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const [selectedDevice, setSelectedDevice] = useState<DeviceKey>(detectedDevice);
  const [iconFailed, setIconFailed] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string>('');
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (!app) return;
    setIconFailed(false);
    setDownloadStatus('');
    setReviewError('');
    const defaultDev = app.supportedDevices.includes(detectedDevice)
      ? detectedDevice
      : app.supportedDevices[0] || 'web';
    setSelectedDevice(defaultDev);

    if (app.isLocalStarter) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    async function fetchReviews() {
      if (!app) return;
      setLoadingReviews(true);
      const path = `apps/${app.id}/reviews`;
      try {
        const q = query(
          collection(db, 'apps', app.id, 'reviews'),
          orderBy('createdAt', 'desc'),
          limit(20),
        );
        const snap = await getDocs(q);
        if (!cancelled) {
          const loaded: AppReview[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              appId: String(data.appId || app.id),
              userId: String(data.userId || ''),
              authorName: String(data.authorName || 'User'),
              rating: Number(data.rating || 5),
              comment: String(data.comment || ''),
              deviceType: (data.deviceType as DeviceKey) || 'web',
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          });
          setReviews(loaded);
        }
      } catch (error) {
        if (!cancelled) {
          try {
            handleFirestoreError(error, OperationType.LIST, path);
          } catch {
            setReviews([]);
          }
        }
      } finally {
        if (!cancelled) setLoadingReviews(false);
      }
    }

    void fetchReviews();
    return () => {
      cancelled = true;
    };
  }, [app, detectedDevice]);

  if (!app) return null;

  const targetUrl = resolveDeviceUrl(app, selectedDevice);
  const deviceInfo = DEVICE_META[selectedDevice];

  function handleDownload() {
    if (!app) return;
    const result = triggerAppPackageDownload(app, selectedDevice);
    if (result.mode === 'external') {
      setDownloadStatus(
        lang === 'bn'
          ? `${getDeviceLabel(selectedDevice, lang)}-এর জন্য ডাউনলোড/লিংক চালু হয়েছে।`
          : `Opened package link for ${getDeviceLabel(selectedDevice, lang)}.`,
      );
    } else {
      setDownloadStatus(
        lang === 'bn'
          ? `${getDeviceLabel(selectedDevice, lang)} ইউনিভার্সাল ইনস্টলার ফাইল ডাউনলোড হয়েছে।`
          : `Downloaded universal installer bundle for ${getDeviceLabel(selectedDevice, lang)}.`,
      );
    }
  }

  async function handleSignInForReview() {
    setReviewError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setReviewError(
        error instanceof Error ? error.message : 'Sign-in cancelled.',
      );
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!app || !user) return;
    const trimmed = comment.trim().slice(0, BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX);
    if (!trimmed) return;
    setSubmittingReview(true);
    setReviewError('');
    const reviewId = `rev_${Date.now()}_${user.uid.slice(0, 8)}`;
    const path = `apps/${app.id}/reviews/${reviewId}`;
    const authorName = (user.displayName || 'Verified User')
      .trim()
      .slice(0, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX);
    const safeRating = Math.min(5, Math.max(1, Math.round(rating)));

    try {
      await setDoc(doc(db, 'apps', app.id, 'reviews', reviewId), {
        appId: app.id,
        userId: user.uid,
        authorName,
        rating: safeRating,
        comment: trimmed,
        deviceType: selectedDevice,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) => [
        {
          id: reviewId,
          appId: app.id,
          userId: user.uid,
          authorName,
          rating: safeRating,
          comment: trimmed,
          deviceType: selectedDevice,
        },
        ...prev,
      ]);
      setComment('');
      setRating(5);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch (wrapped) {
        setReviewError(
          wrapped instanceof Error ? wrapped.message : 'Could not post review.',
        );
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />

        {/* Modal Top Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              {!iconFailed && app.iconUrl ? (
                <img
                  src={app.iconUrl}
                  alt={app.name}
                  referrerPolicy="no-referrer"
                  onError={() => setIconFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-white font-display text-lg font-bold"
                  style={{ backgroundColor: app.accentColor || '#2563EB' }}
                >
                  {app.name.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="app-detail-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate"
              >
                {app.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {app.developer} · {t.categories[app.category]} ·{' '}
                <span className="font-mono-nums">v{app.version}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-7">
          {/* Summary & Specs */}
          <div>
            <p className="text-base font-medium text-slate-800 dark:text-slate-100">
              {app.tagline}
            </p>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {app.description}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.versionLabel}
                </div>
                <div className="mt-0.5 text-sm font-semibold font-mono-nums text-slate-900 dark:text-white">
                  v{app.version}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.sizeLabel}
                </div>
                <div className="mt-0.5 text-sm font-semibold font-mono-nums text-slate-900 dark:text-white">
                  {app.sizeLabel}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.developerLabel}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {app.developer}
                </div>
              </div>
            </div>
          </div>

          {/* Device Target & Download Module */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.installForDevice}
            </h3>

            <div className="mt-3 flex flex-wrap gap-2">
              {app.supportedDevices.map((dev) => {
                const active = dev === selectedDevice;
                return (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => {
                      setSelectedDevice(dev);
                      setDownloadStatus('');
                    }}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <DeviceIcon device={dev} className="w-4 h-4" />
                    <span>{getDeviceLabel(dev, lang)}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Device Install Action */}
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {getDeviceLabel(selectedDevice, lang)} · {deviceInfo.pkgFormat}
                </div>
                <p className="leading-relaxed">
                  {lang === 'bn' ? deviceInfo.installGuideBn : deviceInfo.installGuideEn}
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {targetUrl ? (
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{targetUrl && selectedDevice === 'web' ? t.launchWeb : t.downloadNow}</span>
              </button>
            </div>

            {downloadStatus && (
              <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{downloadStatus}</span>
              </div>
            )}
          </div>

          {/* Release Notes */}
          {app.releaseNotes && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.releaseNotes}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {app.releaseNotes}
              </p>
            </div>
          )}

          {/* Reviews Section (only active for Cloud apps) */}
          {!app.isLocalStarter && (
            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.reviewsTitle}
              </h3>

              {user ? (
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX}
                      placeholder={t.writeReviewPlaceholder}
                      className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-[#2563EB]"
                      required
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-600 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      {t.submitReview}
                    </button>
                  </div>
                  {reviewError && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {reviewError}
                    </p>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleSignInForReview}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.signInToReview}
                </button>
              )}

              {loadingReviews ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Loading reviews...
                </p>
              ) : reviews.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.noReviewsYet}
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {rev.authorName}
                        </span>
                        <span className="font-mono-nums">
                          {rev.rating}/5 · {getDeviceLabel(rev.deviceType, lang)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
