import { Timestamp } from 'firebase/firestore';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type AvailabilityStatus = 'open' | 'busy' | 'away';
export type InterfaceLanguage = 'pt' | 'en' | 'es';
export type ThemePreference = 'dark' | 'light';
export type AppRoute =
  | 'home'
  | 'conversation'
  | 'discover'
  | 'reading'
  | 'profile'
  | 'settings';

export type MessagePrivacy = 'everyone' | 'friends';

export interface PublicProfile {
  userId: string;
  username?: string;
  usernameLower?: string;
  displayName: string;
  photoURL?: string;
  hasCustomAvatar?: boolean;
  avatarUpdatedAt?: number;
  country: string;
  nativeLanguage: string;
  englishLevel: CefrLevel;
  interests: string[];
  bio: string;
  learningGoals: string;
  patientConversations: boolean;
  availability: AvailabilityStatus;
  messagePrivacy?: MessagePrivacy;
  showOnlineStatus?: boolean;
  onboardingCompleted: boolean;
  lastSeenAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserAccount {
  userId: string;
  email: string;
  interfaceLanguage: InterfaceLanguage;
  themePreference: ThemePreference;
  readingArticlesRead: number;
  readingMinutesTotal: number;
  savedWordsCount: number;
  conversationsStarted: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProfileFormInput {
  displayName: string;
  photoURL?: string;
  country: string;
  nativeLanguage: string;
  englishLevel: CefrLevel;
  interests: string[];
  bio: string;
  learningGoals: string;
  patientConversations: boolean;
  availability: AvailabilityStatus;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequest {
  requestId: string;
  fromUid: string;
  toUid: string;
  status: FriendRequestStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Conversation {
  conversationId: string;
  participantIds: string[];
  userOneId: string;
  userTwoId: string;
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageType: 'none' | 'text' | 'audio' | 'deleted' | 'image';
  lastMessageAt?: Timestamp | null;
  userOneUnread: number;
  userTwoUnread: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  senderId: string;
  type: 'text' | 'audio' | 'image';
  text: string;
  audioId?: string;
  audioDurationSec?: number;
  deletedForEveryone?: boolean;
  deletedAt?: Timestamp | null;
  deletedFor?: string[];
  status: MessageStatus;
  createdAt?: Timestamp | null;
  readAt?: Timestamp | null;
}

export interface UserBlock {
  blockId: string;
  blockerId: string;
  blockedId: string;
  createdAt?: Timestamp | null;
}

export const FIELD_LIMITS = {
  displayNameMin: 2,
  displayNameMax: 60,
  photoUrlMax: 512,
  countryMax: 64,
  nativeLanguageMax: 48,
  interestsMaxCount: 10,
  interestItemMax: 32,
  bioMax: 400,
  learningGoalsMax: 300,
  messageMax: 2000,
  avatarDataUrlMax: 255000,
  chatAudioDataUrlMax: 720000,
  audioMaxDurationSec: 120,
} as const;

export const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const SUGGESTED_INTERESTS = [
  'Music',
  'Movies',
  'Games',
  'Travel',
  'Technology',
  'Daily Life',
  'Culture',
  'Books',
  'Sports',
  'Science',
  'Cooking',
  'Design',
] as const;

export const COUNTRIES = [
  'Brazil',
  'Portugal',
  'United States',
  'Canada',
  'United Kingdom',
  'Spain',
  'Mexico',
  'Argentina',
  'Colombia',
  'Chile',
  'France',
  'Germany',
  'Italy',
  'Japan',
  'South Korea',
  'Australia',
  'India',
  'Netherlands',
  'Sweden',
  'Poland',
  'Other',
] as const;

export const NATIVE_LANGUAGES = [
  'Portuguese',
  'Spanish',
  'English',
  'French',
  'German',
  'Italian',
  'Japanese',
  'Korean',
  'Mandarin',
  'Arabic',
  'Russian',
  'Hindi',
  'Dutch',
  'Swedish',
  'Polish',
  'Other',
] as const;

export type HelperAction =
  | 'translate'
  | 'explain'
  | 'suggest'
  | 'pt_to_en'
  | 'correct'
  | 'alternatives';

export type HelperLevel = 'basic' | 'intermediate' | 'advanced';

export interface HelperPreferences {
  enabled: boolean;
  level: HelperLevel;
  learningMode: boolean;
}

export interface HelperContextItem {
  role: 'me' | 'partner';
  text: string;
}

export interface HelperLearningResult {
  mode: 'learning';
  intentSummary: string;
  tip: string;
  sentenceStructure: string;
  vocabulary: Array<{ term: string; meaning: string }>;
  optionalExample?: string;
}

export interface HelperTranslateResult {
  translation: string;
  contextMeaning: string;
  notes: Array<{ expression: string; explanation: string }>;
}

export interface HelperExplainResult {
  target: string;
  meaning: string;
  context: string;
  register: string;
  example: string;
}

export interface HelperSuggestResult {
  suggestions: Array<{ text: string; tone: string; note: string }>;
}

export interface HelperPtToEnResult {
  english: string;
  alternative: string;
  note: string;
}

export interface HelperCorrectResult {
  original: string;
  corrected: string;
  isCorrect: boolean;
  explanation: string;
  moreNatural: string;
}

export interface HelperAlternativesResult {
  alternatives: Array<{ phrase: string; whenToUse: string }>;
}

export type HelperResultPayload =
  | HelperLearningResult
  | HelperTranslateResult
  | HelperExplainResult
  | HelperSuggestResult
  | HelperPtToEnResult
  | HelperCorrectResult
  | HelperAlternativesResult;

export interface HelperApiResponse {
  ok: boolean;
  action: HelperAction;
  learningMode: boolean;
  result: HelperResultPayload;
}

