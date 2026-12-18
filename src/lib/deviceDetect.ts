import { DeviceKey, LanguageCode } from '../types/app';

export function detectCurrentDevice(): DeviceKey {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();

  // Smart TVs (Android TV, Tizen, WebOS, Apple TV, Fire TV, Google TV)
  if (
    ua.includes('smart-tv') ||
    ua.includes('smarttv') ||
    ua.includes('tizen') ||
    ua.includes('web0s') ||
    ua.includes('webos') ||
    ua.includes('aftb') ||
    ua.includes('aftt') ||
    ua.includes('aftm') ||
    ua.includes('bravia') ||
    ua.includes('googletv') ||
    ua.includes('android tv')
  ) {
    return 'tv';
  }

  // Android Mobile / Tablet
  if (ua.includes('android')) {
    return 'android';
  }

  // iPhone / iPad / iPod (including modern iPadOS reporting MacIntel with touch points)
  const isIpadOS =
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1;
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod') || isIpadOS) {
    return 'ios';
  }

  // macOS / MacBook
  if (ua.includes('macintosh') || ua.includes('mac os x')) {
    return 'macos';
  }

  // Windows PC / Laptop
  if (ua.includes('windows')) {
    return 'windows';
  }

  return 'web';
}

export const DEVICE_META: Record<
  DeviceKey,
  {
    en: string;
    bn: string;
    pkgFormat: string;
    installGuideEn: string;
    installGuideBn: string;
  }
> = {
  android: {
    en: 'Android',
    bn: 'অ্যান্ড্রয়েড',
    pkgFormat: 'APK / Web App',
    installGuideEn:
      'Tap Download to get the Android package or install directly in Chrome via "Add to Home screen".',
    installGuideBn:
      'ডাউনলোড বাটনে ট্যাপ করে APK ফাইল নামান অথবা ক্রোম মেনু থেকে "Add to Home screen" দিয়ে সরাসরি ইনস্টল করুন।',
  },
  ios: {
    en: 'iPhone & iPad',
    bn: 'আইফোন ও আইপ্যাড',
    pkgFormat: 'iOS / Web Clip',
    installGuideEn:
      'Open the package link or tap Share in Safari and select "Add to Home Screen" for native full-screen launch.',
    installGuideBn:
      'প্যাকেজ লিংক খুলুন অথবা সাফারি ব্রাউজারের Share মেনু থেকে "Add to Home Screen" সিলেক্ট করে ইনস্টল করুন।',
  },
  macos: {
    en: 'MacBook / macOS',
    bn: 'ম্যাকবুক / macOS',
    pkgFormat: 'DMG / Universal',
    installGuideEn:
      'Download the macOS installer or install directly from Chrome/Safari dock as a standalone Mac app.',
    installGuideBn:
      'macOS ইনস্টলার ডাউনলোড করুন অথবা ব্রাউজারের "Install App" আইকনে ক্লিক করে ডকে যোগ করুন।',
  },
  windows: {
    en: 'Windows PC',
    bn: 'উইন্ডোজ পিসি',
    pkgFormat: 'EXE / MSIX',
    installGuideEn:
      'Run the downloaded Windows installer or install via Chrome/Edge to pin directly to your Start Menu.',
    installGuideBn:
      'ডাউনলোড করা ইনস্টলার চালু করুন অথবা ক্রোম/এজ থেকে সরাসরি পিসিতে ইনস্টল করুন।',
  },
  tv: {
    en: 'Smart TV',
    bn: 'স্মার্ট টিভি',
    pkgFormat: 'TV APK / Browser',
    installGuideEn:
      'Download the TV-optimized package on your Android TV / Google TV or launch full-screen TV mode directly.',
    installGuideBn:
      'অ্যান্ড্রয়েড টিভি বা স্মার্ট টিভির জন্য টিভি প্যাকেজ ডাউনলোড করুন অথবা সরাসরি টিভি ফুল-স্ক্রিন মোডে চালু করুন।',
  },
  web: {
    en: 'Universal Web',
    bn: 'যেকোনো ব্রাউজার',
    pkgFormat: 'PWA / Web',
    installGuideEn:
      'Runs instantly in any modern browser across mobile, tablet, desktop, and television with zero setup.',
    installGuideBn:
      'কোনো ঝামেলা ছাড়াই মোবাইল, ট্যাব, ল্যাপটপ বা টিভির যেকোনো ব্রাউজারে তাৎক্ষণিক চালু করুন।',
  },
};

export function getDeviceLabel(device: DeviceKey, lang: LanguageCode): string {
  return DEVICE_META[device][lang];
}
