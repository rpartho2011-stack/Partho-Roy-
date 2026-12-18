export type DeviceKey = 'android' | 'ios' | 'macos' | 'windows' | 'tv' | 'web';

export type AppCategory =
  | 'Productivity'
  | 'Entertainment'
  | 'Utilities'
  | 'Games'
  | 'Developer'
  | 'Media & TV';

export type AppStatus = 'published' | 'draft';

export type LanguageCode = 'bn' | 'en';

export interface PublishedApp {
  id: string;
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
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isLocalStarter?: boolean;
}

export interface AppReview {
  id: string;
  appId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  deviceType: DeviceKey;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StorefrontSettings {
  announcement: string;
  ownerId: string;
  updatedAt?: unknown;
}

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  NAME_MAX: 80,
  TAGLINE_MAX: 140,
  DESCRIPTION_MAX: 4000,
  VERSION_MAX: 24,
  VERSION_PATTERN: /^[a-zA-Z0-9._-]+$/,
  SIZE_MAX: 24,
  DEVELOPER_MAX: 80,
  ICON_URL_MAX: 40000,
  ACCENT_PATTERN: /^#[0-9a-fA-F]{3,8}$/,
  URL_MAX: 1000,
  RELEASE_NOTES_MAX: 1500,
  MAX_DEVICES: 6,
  AUTHOR_NAME_MAX: 60,
  REVIEW_COMMENT_MAX: 500,
  ANNOUNCEMENT_MAX: 200,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export const APP_CATEGORIES: AppCategory[] = [
  'Productivity',
  'Entertainment',
  'Utilities',
  'Games',
  'Developer',
  'Media & TV',
];

export const ALL_DEVICES: DeviceKey[] = [
  'android',
  'ios',
  'macos',
  'windows',
  'tv',
  'web',
];
