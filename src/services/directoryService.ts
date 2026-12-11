import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore/lite';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_AGENCIES,
  SEED_CATEGORIES,
  SEED_CITIES,
  SEED_COUNTRIES,
  SEED_PROFILES,
  SEED_REVIEWS,
} from '../data/catalogSeed';
import type {
  AccountType,
  AgencyItem,
  AuditLogItem,
  CategoryItem,
  CityItem,
  CityRequestItem,
  CountryItem,
  InquiryItem,
  ProfileItem,
  ReportItem,
  ReviewItem,
  SiteSettings,
  UpgradeRequestItem,
  UserPrivate,
  UserPublic,
  VerificationItem,
} from '../types/directory';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function mergeWithSeed<T extends { id: string }>(live: T[], seed: T[], seeded: boolean): T[] {
  if (seeded) return live;
  const map = new Map<string, T>();
  for (const item of seed) map.set(item.id, item);
  for (const item of live) map.set(item.id, item);
  return Array.from(map.values());
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'main'));
    if (snap.exists()) {
      return snap.data() as SiteSettings;
    }
    return DEFAULT_SITE_SETTINGS;
  } catch (error) {
    console.warn('Using default site settings:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchPublicDirectoryData(): Promise<{
  settings: SiteSettings;
  countries: CountryItem[];
  cities: CityItem[];
  categories: CategoryItem[];
  agencies: AgencyItem[];
  profiles: ProfileItem[];
  reviews: ReviewItem[];
}> {
  const settings = await fetchSiteSettings();
  const seeded = settings.seeded === true;

  const [countriesSnap, citiesSnap, categoriesSnap, agenciesSnap, profilesSnap, reviewsSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'countries'), where('active', '==', true), limit(150))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'cities'), where('active', '==', true), limit(500))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'categories'), where('active', '==', true), limit(150))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'agencies'), where('status', '==', 'active'), limit(100))).catch(
        () => null
      ),
      getDocs(
        query(collection(db, 'profiles'), where('status', '==', 'published'), limit(150))
      ).catch(() => null),
      getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(150))).catch(
        () => null
      ),
    ]);

  const liveCountries = countriesSnap
    ? countriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CountryItem, 'id'>) }))
    : [];
  const liveCities = citiesSnap
    ? citiesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CityItem, 'id'>) }))
    : [];
  const liveCategories = categoriesSnap
    ? categoriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) }))
    : [];
  const liveAgencies = agenciesSnap
    ? agenciesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AgencyItem, 'id'>) }))
    : [];
  const liveProfiles = profilesSnap
    ? profilesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProfileItem, 'id'>) }))
    : [];
  const liveReviews = reviewsSnap
    ? reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }))
    : [];

  const countries = mergeWithSeed(liveCountries, SEED_COUNTRIES, seeded).sort(
    (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
  );
  const cities = mergeWithSeed(liveCities, SEED_CITIES, seeded).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const categories = mergeWithSeed(liveCategories, SEED_CATEGORIES, seeded).sort(
    (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
  );
  const agencies = mergeWithSeed(liveAgencies, SEED_AGENCIES, seeded);
  const profiles = mergeWithSeed(liveProfiles, SEED_PROFILES, seeded);
  const reviews = mergeWithSeed(liveReviews, SEED_REVIEWS, seeded);

  return { settings, countries, cities, categories, agencies, profiles, reviews };
}

export async function ensureUserDocs(
  uid: string,
  payload: {
    displayName: string;
    email: string;
    accountType: AccountType;
    phone?: string;
    legalName?: string;
    ageConfirmed18Plus: boolean;
    consentConfirmed: boolean;
  }
): Promise<UserPublic> {
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      const publicDoc = {
        uid,
        displayName: payload.displayName.slice(0, 80),
        accountType: payload.accountType,
        ageConfirmed18Plus: true,
        consentConfirmed: true,
        verificationStatus: 'unverified' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, publicDoc);
      await setDoc(privateRef, {
        uid,
        email: payload.email.slice(0, 160),
        phone: (payload.phone ?? '').slice(0, 40),
        legalName: (payload.legalName ?? payload.displayName).slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return publicDoc;
    } else {
      await updateDoc(userRef, {
        displayName: payload.displayName.slice(0, 80),
        accountType: payload.accountType,
        updatedAt: serverTimestamp(),
      });
      const privSnap = await getDoc(privateRef);
      if (privSnap.exists()) {
        await updateDoc(privateRef, {
          email: payload.email.slice(0, 160),
          phone: (payload.phone ?? '').slice(0, 40),
          legalName: (payload.legalName ?? payload.displayName).slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(privateRef, {
          uid,
          email: payload.email.slice(0, 160),
          phone: (payload.phone ?? '').slice(0, 40),
          legalName: (payload.legalName ?? payload.displayName).slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return { ...(existing.data() as UserPublic), displayName: payload.displayName, accountType: payload.accountType };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchUserRecord(uid: string): Promise<{
  publicUser: UserPublic | null;
  privateUser: UserPrivate | null;
  isAdminDoc: boolean;
}> {
  try {
    const [pubSnap, privSnap, adminSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'users', uid, 'private', 'info')),
      getDoc(doc(db, 'admins', uid)).catch(() => null),
    ]);
    return {
      publicUser: pubSnap.exists() ? (pubSnap.data() as UserPublic) : null,
      privateUser: privSnap.exists() ? (privSnap.data() as UserPrivate) : null,
      isAdminDoc: Boolean(adminSnap?.exists()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function deleteOwnAccountDocs(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'private', 'info')).catch(() => undefined);
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function fetchOwnerListings(uid: string): Promise<{
  profiles: ProfileItem[];
  agencies: AgencyItem[];
  verifications: VerificationItem[];
  reviews: ReviewItem[];
  inquiries: InquiryItem[];
}> {
  try {
    const [profilesSnap, agenciesSnap, verificationsSnap, inquiriesSnap] = await Promise.all([
      getDocs(query(collection(db, 'profiles'), where('ownerUid', '==', uid), limit(50))),
      getDocs(query(collection(db, 'agencies'), where('ownerUid', '==', uid), limit(20))),
      getDocs(query(collection(db, 'verifications'), where('uid', '==', uid), limit(20))),
      getDocs(query(collection(db, 'inquiries'), where('recipientUid', '==', uid), limit(50))).catch(
        () => null
      ),
    ]);
    const profiles = profilesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProfileItem, 'id'>) }));
    const agencies = agenciesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AgencyItem, 'id'>) }));
    const verifications = verificationsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VerificationItem, 'id'>),
    }));
    const inquiries = inquiriesSnap
      ? inquiriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryItem, 'id'>) }))
      : [];

    const reviewsSnap = await getDocs(
      query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(100))
    );
    const profileIds = new Set(profiles.map((p) => p.id));
    const reviews = reviewsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }))
      .filter((r) => profileIds.has(r.profileId));

    return { profiles, agencies, verifications, reviews, inquiries };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `profiles?ownerUid=${uid}`);
  }
}

function buildOptionalProfileFields(
  input: Omit<ProfileItem, 'id' | 'createdAt' | 'updatedAt' | 'ratingAvg' | 'reviewCount' | 'viewCount' | 'verified' | 'featured'>,
  existingProfile?: ProfileItem
): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  if (existingProfile?.gender) {
    out.gender = existingProfile.gender;
  } else if (input.gender) {
    out.gender = input.gender;
  }

  if (input.primaryDivision) out.primaryDivision = input.primaryDivision;
  if (typeof input.incallsAvailable === 'boolean') out.incallsAvailable = input.incallsAvailable;
  if (typeof input.outcallsAvailable === 'boolean') out.outcallsAvailable = input.outcallsAvailable;
  if (input.incallRate !== undefined) out.incallRate = input.incallRate.slice(0, 24);
  if (input.outcallRate !== undefined) out.outcallRate = input.outcallRate.slice(0, 24);
  if (input.incallCurrency !== undefined) out.incallCurrency = input.incallCurrency.slice(0, 8);
  if (input.outcallCurrency !== undefined) out.outcallCurrency = input.outcallCurrency.slice(0, 8);
  if (typeof input.hasVerifiedPhone === 'boolean') out.hasVerifiedPhone = input.hasVerifiedPhone;
  if (typeof input.showContactForm === 'boolean') out.showContactForm = input.showContactForm;
  if (input.websiteUrl !== undefined) out.websiteUrl = input.websiteUrl.slice(0, 240);
  if (input.creatorUrl !== undefined) out.creatorUrl = input.creatorUrl.slice(0, 240);
  if (input.xHandle !== undefined) out.xHandle = input.xHandle.slice(0, 60);
  if (input.hiddenCountries) out.hiddenCountries = input.hiddenCountries.slice(0, 40);
  if (input.videoUrls) out.videoUrls = input.videoUrls.slice(0, 6);
  if (input.languageLevels) {
    out.languageLevels = input.languageLevels.slice(0, 8).map((item) => ({
      language: item.language.slice(0, 40),
      level: item.level,
    }));
  }

  if (input.details) {
    const cleanedDetails: Record<string, unknown> = {};
    if (input.details.clientFocus) cleanedDetails.clientFocus = input.details.clientFocus.slice(0, 60);
    if (input.details.ethnicity) cleanedDetails.ethnicity = input.details.ethnicity.slice(0, 60);
    if (typeof input.details.heightCm === 'number' && !Number.isNaN(input.details.heightCm)) {
      cleanedDetails.heightCm = Math.min(230, Math.max(120, Math.round(input.details.heightCm)));
    }
    if (typeof input.details.age === 'number' && !Number.isNaN(input.details.age)) {
      cleanedDetails.age = Math.min(99, Math.max(18, Math.round(input.details.age)));
    }
    if (input.details.bodyStyle) cleanedDetails.bodyStyle = input.details.bodyStyle.slice(0, 60);
    if (input.details.hairColor) cleanedDetails.hairColor = input.details.hairColor.slice(0, 60);
    if (input.details.nationality) cleanedDetails.nationality = input.details.nationality.slice(0, 60);
    if (input.details.attireStyle) cleanedDetails.attireStyle = input.details.attireStyle.slice(0, 60);
    if (typeof input.details.smoker === 'boolean') cleanedDetails.smoker = input.details.smoker;
    out.details = cleanedDetails;
  }

  return out;
}

export async function saveProfileListing(
  input: Omit<ProfileItem, 'id' | 'createdAt' | 'updatedAt' | 'ratingAvg' | 'reviewCount' | 'viewCount' | 'verified' | 'featured'>,
  existingProfile?: ProfileItem,
  isAdminUser = false
): Promise<string> {
  const id = existingProfile?.id || `${slugify(input.displayName)}-${Date.now().toString(36)}`;
  const ref = doc(db, 'profiles', id);
  const optionalFields = buildOptionalProfileFields(input, existingProfile);

  try {
    if (existingProfile) {
      await updateDoc(ref, {
        displayName: input.displayName.slice(0, 80),
        slug: slugify(input.slug || input.displayName) || id,
        headline: input.headline.slice(0, 140),
        description: input.description.slice(0, 2000),
        countrySlug: input.countrySlug,
        countryName: input.countryName,
        citySlug: input.citySlug,
        cityName: input.cityName,
        categories: input.categories.slice(0, 25),
        languages: input.languages.slice(0, 8),
        availability: input.availability,
        hourlyRateLabel: input.hourlyRateLabel.slice(0, 40),
        contactPreference: input.contactPreference.slice(0, 160),
        photos: input.photos.slice(0, 12),
        status: isAdminUser
          ? input.status
          : existingProfile.verified
          ? input.status === 'paused'
            ? 'paused'
            : 'published'
          : input.status === 'paused'
          ? 'paused'
          : 'pending_review',
        ...optionalFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid: input.ownerUid,
        agencyId: input.agencyId || '',
        accountType: input.accountType,
        displayName: input.displayName.slice(0, 80),
        slug: slugify(input.slug || input.displayName) || id,
        headline: input.headline.slice(0, 140),
        description: input.description.slice(0, 2000),
        countrySlug: input.countrySlug,
        countryName: input.countryName,
        citySlug: input.citySlug,
        cityName: input.cityName,
        categories: input.categories.slice(0, 25),
        languages: input.languages.slice(0, 8),
        availability: input.availability,
        hourlyRateLabel: input.hourlyRateLabel.slice(0, 40),
        contactPreference: input.contactPreference.slice(0, 160),
        photos: input.photos.slice(0, 12),
        ageConfirmed18Plus: true,
        consentConfirmed: true,
        verified: isAdminUser ? true : false,
        featured: false,
        status: isAdminUser ? 'published' : 'pending_review',
        ratingAvg: 0,
        reviewCount: 0,
        viewCount: 0,
        ...optionalFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${id}`);
  }
}

export async function toggleProfileVisibility(
  profile: ProfileItem,
  pause: boolean
): Promise<ProfileItem['status']> {
  const nextStatus: ProfileItem['status'] = pause
    ? 'paused'
    : profile.verified
    ? 'published'
    : 'pending_review';
  try {
    await updateDoc(doc(db, 'profiles', profile.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${profile.id}`);
  }
}

export async function deleteProfileListing(profileId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'profiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `profiles/${profileId}`);
  }
}

export async function saveAgencyRecord(
  input: Omit<AgencyItem, 'id' | 'createdAt' | 'updatedAt' | 'verified' | 'status' | 'rosterCount'>,
  existingAgency?: AgencyItem
): Promise<string> {
  const id = existingAgency?.id || `${slugify(input.name)}-${Date.now().toString(36)}`;
  const ref = doc(db, 'agencies', id);
  try {
    if (existingAgency) {
      await updateDoc(ref, {
        name: input.name.slice(0, 100),
        slug: slugify(input.slug || input.name) || id,
        countrySlug: input.countrySlug,
        citySlug: input.citySlug,
        description: input.description.slice(0, 1500),
        coverImage: input.coverImage.slice(0, 500),
        languages: input.languages.slice(0, 8),
        contactChannel: input.contactChannel.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid: input.ownerUid,
        name: input.name.slice(0, 100),
        slug: slugify(input.slug || input.name) || id,
        countrySlug: input.countrySlug,
        citySlug: input.citySlug,
        description: input.description.slice(0, 1500),
        coverImage: input.coverImage.slice(0, 500),
        languages: input.languages.slice(0, 8),
        contactChannel: input.contactChannel.slice(0, 160),
        verified: false,
        status: 'pending',
        rosterCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `agencies/${id}`);
  }
}

export async function submitReview(payload: {
  profileId: string;
  profileName: string;
  authorUid: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<string> {
  const id = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      profileId: payload.profileId,
      profileName: payload.profileName.slice(0, 80),
      authorUid: payload.authorUid,
      authorName: payload.authorName.slice(0, 80),
      authorVerified: false,
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      title: payload.title.slice(0, 100),
      comment: payload.comment.slice(0, 1000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function submitVerificationRequest(payload: {
  uid: string;
  profileId: string;
  applicantName: string;
  accountType: 'individual' | 'agency';
  documentType: 'passport' | 'national_id' | 'agency_license';
  consentStatement: string;
}): Promise<string> {
  const id = `ver-${Date.now().toString(36)}`;
  try {
    await setDoc(doc(db, 'verifications', id), {
      uid: payload.uid,
      profileId: payload.profileId || '',
      applicantName: payload.applicantName.slice(0, 100),
      accountType: payload.accountType,
      documentType: payload.documentType,
      ageConfirmed18Plus: true,
      consentStatement: payload.consentStatement.slice(0, 300),
      status: 'pending',
      reviewerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `verifications/${id}`);
  }
}

export async function submitSafetyReport(payload: {
  reporterUid: string;
  targetType: 'profile' | 'review';
  targetId: string;
  targetLabel: string;
  reason: ReportItem['reason'];
  details: string;
}): Promise<string> {
  const id = `rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterUid: payload.reporterUid,
      targetType: payload.targetType,
      targetId: payload.targetId,
      targetLabel: payload.targetLabel.slice(0, 120),
      reason: payload.reason,
      details: payload.details.slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

export async function submitCityRequest(payload: {
  requesterUid: string;
  requesterName: string;
  cityName: string;
  countryName: string;
  note?: string;
}): Promise<string> {
  const id = `creq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'cityRequests', id), {
      requesterUid: payload.requesterUid,
      requesterName: payload.requesterName.slice(0, 80),
      cityName: payload.cityName.slice(0, 80),
      countryName: payload.countryName.slice(0, 80),
      note: (payload.note ?? '').slice(0, 300),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cityRequests/${id}`);
  }
}

export async function submitProfileInquiry(payload: {
  profileId: string;
  profileName: string;
  recipientUid: string;
  senderUid: string;
  senderName: string;
  senderContact: string;
  preferredTime: string;
  message: string;
}): Promise<string> {
  const id = `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      profileId: payload.profileId,
      profileName: payload.profileName.slice(0, 80),
      recipientUid: payload.recipientUid,
      senderUid: payload.senderUid,
      senderName: payload.senderName.slice(0, 80),
      senderContact: payload.senderContact.slice(0, 160),
      preferredTime: payload.preferredTime.slice(0, 100),
      message: payload.message.slice(0, 1000),
      status: 'unread',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryItem['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}`);
  }
}

export async function submitUpgradeRequest(payload: {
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
}): Promise<string> {
  const id = `upg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'upgradeRequests', id), {
      requesterUid: payload.requesterUid,
      profileId: payload.profileId,
      profileName: payload.profileName.slice(0, 80),
      cityName: payload.cityName.slice(0, 80),
      tier: payload.tier,
      durationDays: payload.durationDays,
      priceEur: payload.priceEur,
      ...(payload.paymentMethod ? { paymentMethod: payload.paymentMethod.slice(0, 60) } : {}),
      ...(payload.paymentDetail ? { paymentDetail: payload.paymentDetail.slice(0, 160) } : {}),
      note: payload.note.slice(0, 300),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `upgradeRequests/${id}`);
  }
}

export async function fetchOwnerUpgradeRequests(uid: string): Promise<UpgradeRequestItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'upgradeRequests'), where('requesterUid', '==', uid), limit(30))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<UpgradeRequestItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `upgradeRequests?requesterUid=${uid}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Service Layer
// ---------------------------------------------------------------------------

export async function writeAuditLog(
  action: string,
  targetType: string,
  targetId: string,
  details: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: user.uid,
      actorEmail: user.email ?? '',
      action: action.slice(0, 100),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write failed:', error);
  }
}

export async function fetchAdminDashboardData(): Promise<{
  users: UserPublic[];
  profiles: ProfileItem[];
  agencies: AgencyItem[];
  countries: CountryItem[];
  cities: CityItem[];
  categories: CategoryItem[];
  reviews: ReviewItem[];
  verifications: VerificationItem[];
  reports: ReportItem[];
  cityRequests: CityRequestItem[];
  upgradeRequests: UpgradeRequestItem[];
  auditLogs: AuditLogItem[];
  settings: SiteSettings;
}> {
  try {
    const [
      usersSnap,
      profilesSnap,
      agenciesSnap,
      countriesSnap,
      citiesSnap,
      categoriesSnap,
      reviewsSnap,
      verificationsSnap,
      reportsSnap,
      cityReqSnap,
      upgradeReqSnap,
      logsSnap,
      settings,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(150))),
      getDocs(query(collection(db, 'profiles'), limit(200))),
      getDocs(query(collection(db, 'agencies'), limit(100))),
      getDocs(query(collection(db, 'countries'), limit(150))),
      getDocs(query(collection(db, 'cities'), limit(500))),
      getDocs(query(collection(db, 'categories'), limit(50))),
      getDocs(query(collection(db, 'reviews'), limit(150))),
      getDocs(query(collection(db, 'verifications'), limit(100))),
      getDocs(query(collection(db, 'reports'), limit(100))),
      getDocs(query(collection(db, 'cityRequests'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'upgradeRequests'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80))).catch(
        () => getDocs(query(collection(db, 'auditLogs'), limit(80)))
      ),
      fetchSiteSettings(),
    ]);

    return {
      users: usersSnap.docs.map((d) => d.data() as UserPublic),
      profiles: profilesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProfileItem, 'id'>) })),
      agencies: agenciesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AgencyItem, 'id'>) })),
      countries: countriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CountryItem, 'id'>) })),
      cities: citiesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CityItem, 'id'>) })),
      categories: categoriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) })),
      reviews: reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) })),
      verifications: verificationsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VerificationItem, 'id'>),
      })),
      reports: reportsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) })),
      cityRequests: cityReqSnap
        ? cityReqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CityRequestItem, 'id'>) }))
        : [],
      upgradeRequests: upgradeReqSnap
        ? upgradeReqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UpgradeRequestItem, 'id'>) }))
        : [],
      auditLogs: logsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogItem, 'id'>) })),
      settings,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

export async function adminResolveUpgradeRequest(
  req: UpgradeRequestItem,
  status: 'approved' | 'dismissed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'upgradeRequests', req.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'approved') {
      const profRef = doc(db, 'profiles', req.profileId);
      const profSnap = await getDoc(profRef);
      if (profSnap.exists()) {
        await updateDoc(profRef, {
          planTier: req.tier,
          featured: req.tier === 'vip' || req.tier === 'featured',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await writeAuditLog(
      'RESOLVE_UPGRADE_REQUEST',
      'upgradeRequest',
      req.id,
      `${status} tier=${req.tier} profile=${req.profileId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `upgradeRequests/${req.id}`);
  }
}

export async function adminResolveCityRequest(
  requestId: string,
  status: CityRequestItem['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'cityRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('RESOLVE_CITY_REQUEST', 'cityRequest', requestId, `Set status to ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cityRequests/${requestId}`);
  }
}

export async function publishStarterCatalogToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const c of SEED_COUNTRIES) {
      batch.set(doc(db, 'countries', c.id), {
        slug: c.slug,
        name: c.name,
        region: c.region,
        code: c.code,
        heroSummary: c.heroSummary,
        active: c.active,
        listingCount: c.listingCount,
        sortOrder: c.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const city of SEED_CITIES) {
      batch.set(doc(db, 'cities', city.id), {
        slug: city.slug,
        name: city.name,
        countrySlug: city.countrySlug,
        countryName: city.countryName,
        summary: city.summary,
        active: city.active,
        popular: city.popular,
        listingCount: city.listingCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const cat of SEED_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        active: cat.active,
        sortOrder: cat.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const ag of SEED_AGENCIES) {
      batch.set(doc(db, 'agencies', ag.id), {
        ownerUid: ag.ownerUid,
        name: ag.name,
        slug: ag.slug,
        countrySlug: ag.countrySlug,
        citySlug: ag.citySlug,
        description: ag.description,
        coverImage: ag.coverImage,
        languages: ag.languages,
        contactChannel: ag.contactChannel,
        verified: ag.verified,
        status: ag.status,
        rosterCount: ag.rosterCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const prof of SEED_PROFILES) {
      batch.set(doc(db, 'profiles', prof.id), {
        ownerUid: prof.ownerUid,
        agencyId: prof.agencyId,
        accountType: prof.accountType,
        displayName: prof.displayName,
        slug: prof.slug,
        headline: prof.headline,
        description: prof.description,
        countrySlug: prof.countrySlug,
        countryName: prof.countryName,
        citySlug: prof.citySlug,
        cityName: prof.cityName,
        categories: prof.categories,
        languages: prof.languages,
        availability: prof.availability,
        hourlyRateLabel: prof.hourlyRateLabel,
        contactPreference: prof.contactPreference,
        photos: prof.photos,
        ageConfirmed18Plus: prof.ageConfirmed18Plus,
        consentConfirmed: prof.consentConfirmed,
        verified: prof.verified,
        featured: prof.featured,
        status: prof.status,
        ratingAvg: prof.ratingAvg,
        reviewCount: prof.reviewCount,
        viewCount: prof.viewCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const rev of SEED_REVIEWS) {
      batch.set(doc(db, 'reviews', rev.id), {
        profileId: rev.profileId,
        profileName: rev.profileName,
        authorUid: rev.authorUid,
        authorName: rev.authorName,
        authorVerified: rev.authorVerified,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        status: rev.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'siteSettings', 'main'), {
      ...DEFAULT_SITE_SETTINGS,
      seeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog('BOOTSTRAP_CATALOG', 'siteSettings', 'main', 'Published starter countries, cities, categories, agencies, profiles, and reviews to Firestore');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'bootstrap_catalog');
  }
}

export async function adminUpsertCountry(country: Omit<CountryItem, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<void> {
  const docId = id || slugify(country.slug || country.name);
  try {
    if (id) {
      await updateDoc(doc(db, 'countries', docId), {
        ...country,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'countries', docId), {
        ...country,
        slug: slugify(country.slug || country.name),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(id ? 'UPDATE_COUNTRY' : 'CREATE_COUNTRY', 'country', docId, `${country.name} (${country.code})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `countries/${docId}`);
  }
}

export async function adminDeleteCountry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'countries', id));
    await writeAuditLog('DELETE_COUNTRY', 'country', id, 'Removed country from directory');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `countries/${id}`);
  }
}

export async function adminUpsertCity(city: Omit<CityItem, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<void> {
  const docId = id || slugify(`${city.slug || city.name}-${city.countrySlug}`);
  try {
    if (id) {
      await updateDoc(doc(db, 'cities', docId), {
        ...city,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'cities', docId), {
        ...city,
        slug: slugify(city.slug || city.name),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(id ? 'UPDATE_CITY' : 'CREATE_CITY', 'city', docId, `${city.name}, ${city.countryName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cities/${docId}`);
  }
}

export async function adminDeleteCity(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cities', id));
    await writeAuditLog('DELETE_CITY', 'city', id, 'Removed city from directory');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `cities/${id}`);
  }
}

export async function adminUpsertCategory(category: Omit<CategoryItem, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<void> {
  const docId = id || slugify(category.slug || category.name);
  try {
    if (id) {
      await updateDoc(doc(db, 'categories', docId), {
        ...category,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'categories', docId), {
        ...category,
        slug: slugify(category.slug || category.name),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(id ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY', 'category', docId, category.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${docId}`);
  }
}

export async function adminUpdateProfileFlags(
  profileId: string,
  updates: Partial<Pick<ProfileItem, 'verified' | 'featured' | 'status'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'profiles', profileId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('UPDATE_PROFILE_MODERATION', 'profile', profileId, JSON.stringify(updates));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${profileId}`);
  }
}

export async function adminUpdateAgencyFlags(
  agencyId: string,
  updates: Partial<Pick<AgencyItem, 'verified' | 'status'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'agencies', agencyId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('UPDATE_AGENCY_MODERATION', 'agency', agencyId, JSON.stringify(updates));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `agencies/${agencyId}`);
  }
}

export async function adminModerateReview(reviewId: string, status: ReviewItem['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('MODERATE_REVIEW', 'review', reviewId, `Set status to ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function adminResolveVerification(
  ver: VerificationItem,
  status: 'approved' | 'rejected',
  reviewerNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'verifications', ver.id), {
      status,
      reviewerNote: reviewerNote.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    const userRef = doc(db, 'users', ver.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        verificationStatus: status === 'approved' ? 'verified' : 'rejected',
        updatedAt: serverTimestamp(),
      });
    }
    if (ver.profileId) {
      const profRef = doc(db, 'profiles', ver.profileId);
      const profSnap = await getDoc(profRef);
      if (profSnap.exists()) {
        await updateDoc(profRef, {
          verified: status === 'approved',
          status: status === 'approved' ? 'published' : 'paused',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await writeAuditLog('RESOLVE_VERIFICATION', 'verification', ver.id, `${status}: ${reviewerNote}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `verifications/${ver.id}`);
  }
}

export async function adminResolveReport(
  report: ReportItem,
  status: ReportItem['status'],
  takedownTarget = false
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', report.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (takedownTarget) {
      if (report.targetType === 'profile') {
        const profSnap = await getDoc(doc(db, 'profiles', report.targetId));
        if (profSnap.exists()) {
          await updateDoc(doc(db, 'profiles', report.targetId), {
            status: 'suspended',
            featured: false,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (report.targetType === 'review') {
        const revSnap = await getDoc(doc(db, 'reviews', report.targetId));
        if (revSnap.exists()) {
          await updateDoc(doc(db, 'reviews', report.targetId), {
            status: 'rejected',
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    await writeAuditLog(
      takedownTarget ? 'TAKEDOWN_AND_RESOLVE_REPORT' : 'UPDATE_REPORT_STATUS',
      report.targetType,
      report.targetId,
      `Report ${report.id} -> ${status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${report.id}`);
  }
}

export async function adminSaveSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      heroTitle: settings.heroTitle.slice(0, 160),
      heroSubtitle: settings.heroSubtitle.slice(0, 360),
      seoTitle: settings.seoTitle.slice(0, 100),
      seoDescription: settings.seoDescription.slice(0, 220),
      safetyNotice: settings.safetyNotice.slice(0, 400),
      seeded: Boolean(settings.seeded),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('UPDATE_SITE_SETTINGS', 'siteSettings', 'main', 'Updated homepage copy and SEO metadata');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function adminFetchInquiries(): Promise<InquiryItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'inquiries'), limit(120)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function adminBulkUpdateProfiles(
  profileIds: string[],
  updates: Partial<Pick<ProfileItem, 'verified' | 'featured' | 'status' | 'planTier'>>
): Promise<void> {
  if (profileIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of profileIds) {
      batch.update(doc(db, 'profiles', id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await writeAuditLog(
      'BULK_UPDATE_PROFILES',
      'profile',
      profileIds.slice(0, 3).join(','),
      `Updated ${profileIds.length} profiles: ${JSON.stringify(updates)}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'profiles/bulk');
  }
}

export async function adminUpdateProfileCopy(
  profileId: string,
  updates: { headline?: string; description?: string }
): Promise<void> {
  try {
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof updates.headline === 'string' && updates.headline.trim().length >= 5) {
      patch.headline = updates.headline.trim().slice(0, 140);
    }
    if (typeof updates.description === 'string' && updates.description.trim().length >= 20) {
      patch.description = updates.description.trim().slice(0, 2000);
    }
    await updateDoc(doc(db, 'profiles', profileId), patch);
    await writeAuditLog('AI_POLISH_PROFILE_COPY', 'profile', profileId, 'Updated headline/description copy');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profiles/${profileId}`);
  }
}

export async function adminDeleteProfile(profileId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'profiles', profileId));
    await writeAuditLog('DELETE_PROFILE', 'profile', profileId, 'Removed profile listing permanently');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `profiles/${profileId}`);
  }
}

export async function adminDeleteReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await writeAuditLog('DELETE_REVIEW', 'review', reviewId, 'Removed review record');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function adminDeleteAgency(agencyId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'agencies', agencyId));
    await writeAuditLog('DELETE_AGENCY', 'agency', agencyId, 'Removed agency record');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `agencies/${agencyId}`);
  }
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await writeAuditLog('DELETE_CATEGORY', 'category', categoryId, 'Removed category');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function adminUpdateUserVerification(
  uid: string,
  verificationStatus: UserPublic['verificationStatus']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog('UPDATE_USER_VERIFICATION', 'user', uid, `Set verificationStatus=${verificationStatus}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function writeAiAuditLog(
  action: string,
  targetType: string,
  targetId: string,
  details: string
): Promise<void> {
  await writeAuditLog(action, targetType, targetId, details);
}

