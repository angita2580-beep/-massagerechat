export type AccountType = 'visitor' | 'individual' | 'agency';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type AvailabilityStatus = 'available_now' | 'by_appointment' | 'traveling' | 'offline';
export type ListingStatus = 'pending_review' | 'published' | 'paused' | 'suspended';
export type AgencyStatus = 'pending' | 'active' | 'suspended';
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'flagged';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type ReportReason =
  | 'non_consensual'
  | 'underage_concern'
  | 'impersonation'
  | 'spam'
  | 'policy_violation'
  | 'other';

export interface UserPublic {
  uid: string;
  displayName: string;
  accountType: AccountType;
  ageConfirmed18Plus: boolean;
  consentConfirmed: boolean;
  verificationStatus: VerificationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  legalName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CountryItem {
  id: string;
  slug: string;
  name: string;
  region: string;
  code: string;
  heroSummary: string;
  active: boolean;
  listingCount: number;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CityItem {
  id: string;
  slug: string;
  name: string;
  countrySlug: string;
  countryName: string;
  summary: string;
  active: boolean;
  popular: boolean;
  listingCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ServiceDivisionGroup = 'escort' | 'dance' | 'spa';

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  division?: ServiceDivisionGroup;
  active: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgencyItem {
  id: string;
  ownerUid: string;
  name: string;
  slug: string;
  countrySlug: string;
  citySlug: string;
  description: string;
  coverImage: string;
  languages: string[];
  contactChannel: string;
  verified: boolean;
  status: AgencyStatus;
  rosterCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProfileGender = 'Female' | 'Male' | 'Transgender';
export type PrimaryDivision = 'Escort' | 'Dance' | 'Wellness';
export type LanguageProficiency = 'Fluent' | 'Good' | 'Basic';
export type PlanTier = 'free' | 'basic' | 'featured' | 'vip';

export interface LanguageLevel {
  language: string;
  level: LanguageProficiency;
}

export interface ProfilePersonalDetails {
  clientFocus?: string;
  ethnicity?: string;
  heightCm?: number;
  age?: number;
  bodyStyle?: string;
  hairColor?: string;
  nationality?: string;
  attireStyle?: string;
  smoker?: boolean;
}

export interface ProfileItem {
  id: string;
  ownerUid: string;
  agencyId: string;
  accountType: 'individual' | 'agency';
  displayName: string;
  slug: string;
  headline: string;
  description: string;
  countrySlug: string;
  countryName: string;
  citySlug: string;
  cityName: string;
  categories: string[];
  languages: string[];
  availability: AvailabilityStatus;
  hourlyRateLabel: string;
  contactPreference: string;
  photos: string[];
  ageConfirmed18Plus: boolean;
  consentConfirmed: boolean;
  verified: boolean;
  featured: boolean;
  status: ListingStatus;
  ratingAvg: number;
  reviewCount: number;
  viewCount: number;
  gender?: ProfileGender;
  primaryDivision?: PrimaryDivision;
  incallsAvailable?: boolean;
  outcallsAvailable?: boolean;
  incallRate?: string;
  outcallRate?: string;
  incallCurrency?: string;
  outcallCurrency?: string;
  hasVerifiedPhone?: boolean;
  showContactForm?: boolean;
  websiteUrl?: string;
  creatorUrl?: string;
  xHandle?: string;
  hiddenCountries?: string[];
  videoUrls?: string[];
  languageLevels?: LanguageLevel[];
  details?: ProfilePersonalDetails;
  planTier?: PlanTier;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UpgradeRequestItem {
  id: string;
  requesterUid: string;
  profileId: string;
  profileName: string;
  cityName: string;
  tier: 'basic' | 'featured' | 'vip';
  durationDays: 7 | 10 | 14 | 20 | 30;
  priceEur: number;
  paymentMethod?: string;
  paymentDetail?: string;
  note: string;
  status: 'pending' | 'approved' | 'dismissed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CityRequestItem {
  id: string;
  requesterUid: string;
  requesterName: string;
  cityName: string;
  countryName: string;
  note: string;
  status: 'open' | 'added' | 'dismissed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryItem {
  id: string;
  profileId: string;
  profileName: string;
  recipientUid: string;
  senderUid: string;
  senderName: string;
  senderContact: string;
  preferredTime: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewItem {
  id: string;
  profileId: string;
  profileName: string;
  authorUid: string;
  authorName: string;
  authorVerified: boolean;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VerificationItem {
  id: string;
  uid: string;
  profileId: string;
  applicantName: string;
  accountType: 'individual' | 'agency';
  documentType: 'passport' | 'national_id' | 'agency_license';
  ageConfirmed18Plus: boolean;
  consentStatement: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewerNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportItem {
  id: string;
  reporterUid: string;
  targetType: 'profile' | 'review';
  targetId: string;
  targetLabel: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  heroTitle: string;
  heroSubtitle: string;
  seoTitle: string;
  seoDescription: string;
  safetyNotice: string;
  seeded: boolean;
  updatedAt?: unknown;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}

export interface SearchFilters {
  query: string;
  countrySlug: string;
  citySlug: string;
  accountType: 'all' | 'individual' | 'agency';
  category: string;
  verifiedOnly: boolean;
  language: string;
  minRating: number;
  availability: 'all' | AvailabilityStatus;
  sortBy: 'popular' | 'newest' | 'rating';
}
