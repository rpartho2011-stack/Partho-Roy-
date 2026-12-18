import { DeviceKey, PublishedApp } from '../types/app';
import { DEVICE_META } from '../lib/deviceDetect';

export const BUILTIN_ICON_OPTIONS = [
  {
    label: 'Acoustic Dial',
    url: '/src/assets/images/app_icon_aether_player_1797586443042.jpg',
  },
  {
    label: 'Frosted Vault',
    url: '/src/assets/images/app_icon_vault_notes_1797586444772.jpg',
  },
  {
    label: 'Sapphire Prism',
    url: '/src/assets/images/app_icon_chrono_tv_1797586444184.jpg',
  },
  {
    label: 'Kinetic Orbit',
    url: '/src/assets/images/app_icon_pulse_sync_1797586445122.jpg',
  },
];

export const HERO_SHOWCASE_IMAGE = '/src/assets/images/hero_zyntrova_showcase_1797586443179.jpg';

export const STARTER_SHOWCASE_APPS: PublishedApp[] = [
  {
    id: 'zyntrova-aether-audio',
    name: 'Aether Studio',
    tagline: 'Lossless spatial audio player for phone, desktop, and home theater',
    description:
      'Aether Studio delivers bit-perfect playback, adaptive room acoustics, and seamless queue handoff between Android, iPhone, MacBook, Windows, and Smart TVs.',
    category: 'Media & TV',
    version: '2.4.0',
    sizeLabel: '18.6 MB',
    developer: 'Zyntrova Studio',
    iconUrl: '/src/assets/images/app_icon_aether_player_1797586443042.jpg',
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
    releaseNotes:
      'Added 10-band parametric EQ, Android TV remote focus navigation, and instant offline caching.',
    ownerId: 'showcase',
    isLocalStarter: true,
  },
  {
    id: 'zyntrova-vault-notes',
    name: 'Folio Vault',
    tagline: 'Zero-clutter encrypted notebook synced across every screen',
    description:
      'Capture structured notes, checklists, and project briefs with instant typography clarity. Designed for single-hand mobile capture and widescreen desktop review.',
    category: 'Productivity',
    version: '1.9.2',
    sizeLabel: '11.2 MB',
    developer: 'Zyntrova Studio',
    iconUrl: '/src/assets/images/app_icon_vault_notes_1797586444772.jpg',
    accentColor: '#0F172A',
    status: 'published',
    featured: true,
    supportedDevices: ['android', 'ios', 'macos', 'windows', 'web'],
    primaryDownloadUrl: '',
    androidUrl: '',
    iosUrl: '',
    macosUrl: '',
    windowsUrl: '',
    tvUrl: '',
    webUrl: '',
    releaseNotes:
      'Faster launch time under 300ms, iPad split-view keyboard shortcuts, and offline markdown export.',
    ownerId: 'showcase',
    isLocalStarter: true,
  },
  {
    id: 'zyntrova-chrono-cinema',
    name: 'Chrono Cinema',
    tagline: '4K HDR personal media theater built for Smart TVs and tablets',
    description:
      'Organize personal film libraries, trailers, and live streams in a distraction-free cinema interface engineered for D-pad TV remotes, iPads, and MacBooks.',
    category: 'Entertainment',
    version: '3.1.0',
    sizeLabel: '26.4 MB',
    developer: 'Zyntrova Studio',
    iconUrl: '/src/assets/images/app_icon_chrono_tv_1797586444184.jpg',
    accentColor: '#1D4ED8',
    status: 'published',
    featured: true,
    supportedDevices: ['tv', 'android', 'ios', 'macos', 'windows', 'web'],
    primaryDownloadUrl: '',
    androidUrl: '',
    iosUrl: '',
    macosUrl: '',
    windowsUrl: '',
    tvUrl: '',
    webUrl: '',
    releaseNotes:
      'Added 60fps smooth timeline scrubbing, picture-in-picture on iOS/Android, and subtitle styling.',
    ownerId: 'showcase',
    isLocalStarter: true,
  },
  {
    id: 'zyntrova-pulse-sync',
    name: 'Pulse Transfer',
    tagline: 'High-speed cross-device file bridge for phone, PC, and TV',
    description:
      'Move photos, APKs, documents, and videos between Android, iPhone, MacBook, and Windows with zero cable clutter and clean transfer receipts.',
    category: 'Utilities',
    version: '1.5.4',
    sizeLabel: '9.8 MB',
    developer: 'Zyntrova Studio',
    iconUrl: '/src/assets/images/app_icon_pulse_sync_1797586445122.jpg',
    accentColor: '#334155',
    status: 'published',
    featured: false,
    supportedDevices: ['android', 'ios', 'macos', 'windows', 'tv', 'web'],
    primaryDownloadUrl: '',
    androidUrl: '',
    iosUrl: '',
    macosUrl: '',
    windowsUrl: '',
    tvUrl: '',
    webUrl: '',
    releaseNotes:
      'Improved Wi-Fi Direct peer discovery on Android 15 and batch folder compression.',
    ownerId: 'showcase',
    isLocalStarter: true,
  },
];

export function resolveDeviceUrl(app: PublishedApp, device: DeviceKey): string {
  const map: Record<DeviceKey, string> = {
    android: app.androidUrl,
    ios: app.iosUrl,
    macos: app.macosUrl,
    windows: app.windowsUrl,
    tv: app.tvUrl,
    web: app.webUrl,
  };
  return (map[device] || app.primaryDownloadUrl || app.webUrl || '').trim();
}

export function triggerAppPackageDownload(app: PublishedApp, device: DeviceKey): {
  mode: 'external' | 'bundle';
  targetUrl?: string;
} {
  const url = resolveDeviceUrl(app, device);
  if (url) {
    // Open direct download or web app link safely in a new tab/browser download handler
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { mode: 'external', targetUrl: url };
  }

  // Generate a clean standalone HTML Universal Launcher & Installer Card for any device
  const deviceInfo = DEVICE_META[device];
  const safeName = app.name.replace(/[<>&"']/g, '');
  const safeTagline = app.tagline.replace(/[<>&"']/g, '');
  const safeDesc = app.description.replace(/[<>&"']/g, '');
  const safeSlug = app.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'zyntrova-app';
  const htmlContent = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — Zyntrova Universal Package (${deviceInfo.en})</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #090D16; color: #F1F5F9; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 520px; width: 100%; background: #111827; border: 1px solid #1E293B; border-radius: 20px; padding: 32px; box-sizing: border-box; }
    .kicker { font-size: 12px; color: #60A5FA; letter-spacing: 0.04em; margin-bottom: 8px; }
    h1 { margin: 0 0 8px; font-size: 28px; }
    p { color: #94A3B8; line-height: 1.6; }
    .meta { margin: 20px 0; padding: 14px; background: #0B0F17; border-radius: 12px; font-size: 13px; color: #CBD5E1; }
    a { display: inline-block; margin-top: 12px; padding: 12px 20px; background: #2563EB; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="kicker">Zyntrova Universal Installer · ${deviceInfo.en}</div>
    <h1>${safeName}</h1>
    <p>${safeTagline}</p>
    <div class="meta">
      <div><strong>Version:</strong> ${app.version} · <strong>Size:</strong> ${app.sizeLabel}</div>
      <div style="margin-top:6px;"><strong>Publisher:</strong> ${app.developer}</div>
      <div style="margin-top:6px;"><strong>Target Platform:</strong> ${deviceInfo.en} (${deviceInfo.pkgFormat})</div>
    </div>
    <p>${safeDesc}</p>
    <a href="${window.location.origin}">Open in Zyntrova Store</a>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `${safeSlug}-${device}-v${app.version}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  return { mode: 'bundle' };
}
