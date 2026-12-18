import { AppCategory, LanguageCode } from '../types/app';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    brand: string;
    navDiscover: string;
    navDevices: string;
    navInstall: string;
    navReviews: string;
    adminStudioBtn: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroInstallStoreCta: string;
    detectedPrefix: string;
    allDevices: string;
    allCategories: string;
    searchPlaceholder: string;
    featuredHeading: string;
    catalogHeading: string;
    noAppsTitle: string;
    noAppsDesc: string;
    downloadBtn: string;
    detailsBtn: string;
    versionLabel: string;
    sizeLabel: string;
    developerLabel: string;
    supportedOn: string;
    installForDevice: string;
    downloadNow: string;
    launchWeb: string;
    releaseNotes: string;
    installStepsTitle: string;
    reviewsTitle: string;
    signInToReview: string;
    writeReviewPlaceholder: string;
    submitReview: string;
    noReviewsYet: string;
    closeBtn: string;
    footerTagline: string;
    ownerLoginTitle: string;
    ownerLoginDesc: string;
    signInGoogle: string;
    signOut: string;
    accessDeniedTitle: string;
    accessDeniedDesc: string;
    publishNewApp: string;
    editApp: string;
    manageApps: string;
    storeSettings: string;
    syncStarterBtn: string;
    saveAppBtn: string;
    publishing: string;
    deleteBtn: string;
    confirmDelete: string;
    cancelBtn: string;
    publishStatus: string;
    draftStatus: string;
    featuredToggle: string;
    installStoreModalTitle: string;
    installStoreModalDesc: string;
    installPromptBtn: string;
    categories: Record<AppCategory, string>;
  }
> = {
  bn: {
    brand: 'Zyntrova',
    navDiscover: 'অ্যাপস',
    navDevices: 'ডিভাইস',
    navInstall: 'ইনস্টল',
    navReviews: 'রিভিউ',
    adminStudioBtn: 'অ্যাডমিন স্টুডিও',
    heroKicker: 'সকল ডিভাইসের জন্য ইউনিভার্সাল অ্যাপ স্টোর',
    heroTitle: 'একটি প্ল্যাটফর্মে আপনার সকল অ্যাপস, প্রতিটি স্ক্রিনের জন্য',
    heroSubtitle:
      'অ্যান্ড্রয়েড, আইফোন, আইপ্যাড, ম্যাকবুক, উইন্ডোজ এবং স্মার্ট টিভির জন্য তৈরি প্রিমিয়াম অ্যাপস সহজেই ডাউনলোড ও ইনস্টল করুন।',
    heroPrimaryCta: 'অ্যাপস দেখুন',
    heroInstallStoreCta: 'Zyntrova ইনস্টল করুন',
    detectedPrefix: 'আপনার ডিভাইস',
    allDevices: 'সকল ডিভাইস',
    allCategories: 'সকল ক্যাটাগরি',
    searchPlaceholder: 'অ্যাপের নাম বা ক্যাটাগরি দিয়ে খুঁজুন...',
    featuredHeading: 'নির্বাচিত ও জনপ্রিয় অ্যাপস',
    catalogHeading: 'সকল প্রকাশিত অ্যাপস',
    noAppsTitle: 'কোনো অ্যাপ পাওয়া যায়নি',
    noAppsDesc: 'অন্য কোনো নাম দিয়ে খুঁজুন অথবা সব ফিল্টার রিসেট করুন।',
    downloadBtn: 'ডাউনলোড',
    detailsBtn: 'বিস্তারিত',
    versionLabel: 'ভার্সন',
    sizeLabel: 'সাইজ',
    developerLabel: 'ডেভেলপার',
    supportedOn: 'যেসব ডিভাইসে চলবে',
    installForDevice: 'ডিভাইস নির্বাচন করে ইনস্টল করুন',
    downloadNow: 'ডাউনলোড / ইনস্টল করুন',
    launchWeb: 'সরাসরি ওয়েবে চালু করুন',
    releaseNotes: 'নতুন আপডেট ও বিবরণ',
    installStepsTitle: 'ইনস্টলেশন গাইড',
    reviewsTitle: 'ব্যবহারকারীদের রিভিউ',
    signInToReview: 'রিভিউ লিখতে Google দিয়ে সাইন ইন করুন',
    writeReviewPlaceholder: 'অ্যাপটি সম্পর্কে আপনার মতামত লিখুন...',
    submitReview: 'রিভিউ প্রকাশ করুন',
    noReviewsYet: 'এখনো কোনো রিভিউ দেওয়া হয়নি। প্রথম রিভিউটি আপনিই দিন।',
    closeBtn: 'বন্ধ করুন',
    footerTagline: 'সকল ব্রাউজার ও ডিভাইসের জন্য নির্মিত — মোবাইল, ট্যাবলেট, ডেস্কটপ ও স্মার্ট টিভি।',
    ownerLoginTitle: 'শুধুমাত্র অ্যাডমিন প্রবেশাধিকার',
    ownerLoginDesc:
      'Zyntrova-এর অ্যাডমিন কন্ট্রোল শুধুমাত্র মালিকের ইমেইলের জন্য সংরক্ষিত। আপনার মালিকানা যাচাই করতে Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
    signInGoogle: 'Google দিয়ে সাইন ইন করুন',
    signOut: 'সাইন আউট',
    accessDeniedTitle: 'প্রবেশাধিকার সংরক্ষিত',
    accessDeniedDesc:
      'এই অ্যাডমিন ড্যাশবোর্ড শুধুমাত্র ওয়েবসাইটের মালিকের জন্য নির্ধারিত। সাধারণ ব্যবহারকারীরা শুধুমাত্র অ্যাপস ডাউনলোড ও রিভিউ করতে পারবেন।',
    publishNewApp: 'নতুন অ্যাপ পাবলিশ',
    editApp: 'অ্যাপ এডিট করুন',
    manageApps: 'আপনার অ্যাপস',
    storeSettings: 'স্টোর সেটিংস',
    syncStarterBtn: '৪টি ডেমো অ্যাপ ক্লাউডে যুক্ত করুন',
    saveAppBtn: 'অ্যাপ পাবলিশ / সেভ করুন',
    publishing: 'সেভ হচ্ছে...',
    deleteBtn: 'মুছুন',
    confirmDelete: 'নিশ্চিত মুছুন',
    cancelBtn: 'বাতিল',
    publishStatus: 'প্রকাশিত (Published)',
    draftStatus: 'খসড়া (Draft)',
    featuredToggle: 'ফিচার্ড হিসেবে দেখান',
    installStoreModalTitle: 'আপনার ডিভাইসে Zyntrova ইনস্টল করুন',
    installStoreModalDesc:
      'দ্রুত লোডিং এবং এক ট্যাপে অ্যাপস পেতে Zyntrova ওয়েবসাইটটি আপনার মোবাইল, ল্যাপটপ বা টিভির হোম স্ক্রিনে যুক্ত করুন।',
    installPromptBtn: 'এখনই ইনস্টল করুন',
    categories: {
      Productivity: 'প্রোডাক্টিভিটি',
      Entertainment: 'বিনোদন',
      Utilities: 'ইউটিলিটি',
      Games: 'গেমস',
      Developer: 'ডেভেলপার',
      'Media & TV': 'মিডিয়া ও টিভি',
    },
  },
  en: {
    brand: 'Zyntrova',
    navDiscover: 'Apps',
    navDevices: 'Devices',
    navInstall: 'Install',
    navReviews: 'Community',
    adminStudioBtn: 'Owner Studio',
    heroKicker: 'Universal Multi-Device App Store',
    heroTitle: 'Every app you build, ready for every screen',
    heroSubtitle:
      'Discover, download, and install verified builds across Android, iPhone, iPad, MacBook, Windows, and Smart TVs in seconds.',
    heroPrimaryCta: 'Browse Apps',
    heroInstallStoreCta: 'Install Zyntrova',
    detectedPrefix: 'Your device',
    allDevices: 'All Devices',
    allCategories: 'All Categories',
    searchPlaceholder: 'Search apps by name or category...',
    featuredHeading: 'Featured Releases',
    catalogHeading: 'Published Applications',
    noAppsTitle: 'No matching apps found',
    noAppsDesc: 'Try a different keyword or reset your device and category filters.',
    downloadBtn: 'Get App',
    detailsBtn: 'Details',
    versionLabel: 'Version',
    sizeLabel: 'Size',
    developerLabel: 'Publisher',
    supportedOn: 'Compatible Devices',
    installForDevice: 'Select your target device',
    downloadNow: 'Download & Install',
    launchWeb: 'Launch Web App',
    releaseNotes: 'Release Notes',
    installStepsTitle: 'Installation Guide',
    reviewsTitle: 'Verified Reviews',
    signInToReview: 'Sign in with Google to leave a review',
    writeReviewPlaceholder: 'Share your experience on this device...',
    submitReview: 'Post Review',
    noReviewsYet: 'No reviews yet. Be the first to review this release.',
    closeBtn: 'Close',
    footerTagline: 'Universal software distribution across Mobile, Tablet, Desktop, and Smart TV.',
    ownerLoginTitle: 'Exclusive Owner Control',
    ownerLoginDesc:
      'Administrative publishing controls are locked exclusively to the verified owner account. Sign in with Google to manage releases.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    accessDeniedTitle: 'Restricted Owner Area',
    accessDeniedDesc:
      'This publishing console is strictly locked to the verified Zyntrova owner. Visitors may browse, download, and review published apps.',
    publishNewApp: 'Publish App',
    editApp: 'Edit App',
    manageApps: 'Manage Releases',
    storeSettings: 'Storefront',
    syncStarterBtn: 'Import 4 Showcase Apps to Cloud',
    saveAppBtn: 'Save & Publish App',
    publishing: 'Saving...',
    deleteBtn: 'Delete',
    confirmDelete: 'Confirm Delete',
    cancelBtn: 'Cancel',
    publishStatus: 'Published',
    draftStatus: 'Draft',
    featuredToggle: 'Highlight as Featured',
    installStoreModalTitle: 'Install Zyntrova on Your Device',
    installStoreModalDesc:
      'Add Zyntrova directly to your Android, iPhone, iPad, MacBook, Windows PC, or Smart TV for instant one-tap access.',
    installPromptBtn: 'Install Now',
    categories: {
      Productivity: 'Productivity',
      Entertainment: 'Entertainment',
      Utilities: 'Utilities',
      Games: 'Games',
      Developer: 'Developer',
      'Media & TV': 'Media & TV',
    },
  },
};
