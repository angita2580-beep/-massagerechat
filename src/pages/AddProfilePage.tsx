import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Image as ImageIcon,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CURATED_STUDIO_PORTRAITS, SEED_CATEGORIES } from '../data/catalogSeed';
import { getCategoryDivision } from '../lib/filters';
import {
  ensureUserDocs,
  fetchOwnerListings,
  slugify,
  submitCityRequest,
  saveProfileListing,
} from '../services/directoryService';
import type {
  AgencyItem,
  AvailabilityStatus,
  LanguageLevel,
  LanguageProficiency,
  PrimaryDivision,
  ProfileGender,
  ProfileItem,
} from '../types/directory';
import { SafeImage } from '../components/SafeImage';

const CURRENCIES = ['AED', 'EUR', 'CHF', 'USD', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD', 'INR', 'THB'];

const ETHNICITIES = [
  'Prefer not to say',
  'Arab / Middle Eastern',
  'Asian',
  'Black / Afro-Caribbean',
  'Caucasian / European',
  'Hispanic / Latina',
  'Indian / South Asian',
  'Mediterranean',
  'Mixed',
];

const BODY_STYLES = ['Slim / Petite', 'Athletic / Toned', 'Curvy', 'Classic', 'Full-figured'];
const HAIR_COLORS = ['Blonde', 'Brunette / Brown', 'Black', 'Auburn / Red', 'Silver / Platinum', 'Other'];
const NATIONALITIES = [
  'Prefer not to say',
  'American',
  'Australian',
  'Brazilian',
  'British',
  'Canadian',
  'Emirati',
  'Filipino',
  'French',
  'German',
  'Indian',
  'Italian',
  'Japanese',
  'Russian',
  'Spanish',
  'Swiss',
  'Thai',
  'Ukrainian',
  'Other',
];

const LANGUAGES_LIST = [
  'English',
  'Arabic',
  'French',
  'German',
  'Italian',
  'Spanish',
  'Russian',
  'Japanese',
  'Mandarin',
  'Portuguese',
  'Hindi',
  'Thai',
  'Dutch',
  'Turkish',
];

function validateVideoUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes('vimeo.com') ||
      host.includes('dailymotion.com') ||
      host.includes('dai.ly') ||
      parsed.protocol === 'https:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function AddProfilePage() {
  const {
    authReady,
    firebaseUser,
    publicUser,
    privateUser,
    isAdmin,
    countries,
    cities,
    categories,
    signInWithGoogle,
    refreshDirectory,
    refreshUserProfile,
    notify,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editProfileId = searchParams.get('edit') || '';

  const [loadingEdit, setLoadingEdit] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ProfileItem | null>(null);
  const [myAgencies, setMyAgencies] = useState<AgencyItem[]>([]);

  // Inline 18+ onboarding fallback if user clicked "List now" directly
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [consentConfirmed, setConsentConfirmed] = useState(true);

  // Top Header Row & About Me
  const [displayName, setDisplayName] = useState('');
  const [primaryDivision, setPrimaryDivision] = useState<PrimaryDivision>('Escort');
  const [accountType, setAccountType] = useState<'individual' | 'agency'>('individual');
  const [agencyId, setAgencyId] = useState('');
  const [cityQuery, setCityQuery] = useState('Dubai');
  const [selectedCitySlug, setSelectedCitySlug] = useState('dubai');
  const [selectedCountrySlug, setSelectedCountrySlug] = useState('united-arab-emirates');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [headline, setHeadline] = useState('');
  const [aboutMe, setAboutMe] = useState('');

  // City Request Modal
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [reqCityName, setReqCityName] = useState('');
  const [reqCountryName, setReqCountryName] = useState('');
  const [reqCityNote, setReqCityNote] = useState('');
  const [submittingCityReq, setSubmittingCityReq] = useState(false);

  // Upload Photos & Privacy Countries
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showPresetTools, setShowPresetTools] = useState(false);
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [hiddenCountries, setHiddenCountries] = useState<string[]>([]);
  const [hideCountryInput, setHideCountryInput] = useState('');
  const [showHideCountryDropdown, setShowHideCountryDropdown] = useState(false);

  // Contact Information
  const [showPhoneBox, setShowPhoneBox] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [otpSentCode, setOtpSentCode] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [hasVerifiedPhone, setHasVerifiedPhone] = useState(false);
  const [showContactForm, setShowContactForm] = useState(true);
  const [contactEmail, setContactEmail] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [creatorUrl, setCreatorUrl] = useState('');

  // Services
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  // Prices & Availability
  const [incallsAvailable, setIncallsAvailable] = useState(true);
  const [outcallsAvailable, setOutcallsAvailable] = useState(true);
  const [incallRate, setIncallRate] = useState('');
  const [incallCurrency, setIncallCurrency] = useState('AED');
  const [outcallRate, setOutcallRate] = useState('');
  const [outcallCurrency, setOutcallCurrency] = useState('AED');
  const [availability, setAvailability] = useState<AvailabilityStatus>('available_now');

  // Personal Details
  const [gender, setGender] = useState<ProfileGender>('Female');
  const [clientFocus, setClientFocus] = useState('All Adults');
  const [ethnicity, setEthnicity] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [age, setAge] = useState('');
  const [bodyStyle, setBodyStyle] = useState('');
  const [hairColor, setHairColor] = useState('');
  const [nationality, setNationality] = useState('');
  const [languageRows, setLanguageRows] = useState<LanguageLevel[]>([
    { language: 'English', level: 'Fluent' },
    { language: '', level: 'Good' },
  ]);
  const [attireStyle, setAttireStyle] = useState('Classic / Formal');
  const [smoker, setSmoker] = useState(false);

  // Media & X Posts
  const [videoInput, setVideoInput] = useState('');
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [xHandle, setXHandle] = useState('');

  // Status (edit mode)
  const [status, setStatus] = useState<ProfileItem['status']>('pending_review');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = editProfileId
      ? 'Edit your profile — SereneSpace'
      : 'Add your profile — SereneSpace';
  }, [editProfileId]);

  useEffect(() => {
    if (firebaseUser) {
      setContactEmail(privateUser?.email || firebaseUser.email || '');
      if (privateUser?.phone) {
        setPhoneInput(privateUser.phone);
      }
      if (publicUser) {
        setAgeConfirmed(publicUser.ageConfirmed18Plus);
        setConsentConfirmed(publicUser.consentConfirmed);
        setAccountType(publicUser.accountType === 'agency' ? 'agency' : 'individual');
      }
    }
  }, [firebaseUser, privateUser, publicUser]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;
    setLoadingEdit(true);
    fetchOwnerListings(firebaseUser.uid)
      .then((data) => {
        if (cancelled) return;
        setMyAgencies(data.agencies);
        if (data.agencies[0] && !editProfileId) {
          setAgencyId(data.agencies[0].id);
        }
        if (editProfileId) {
          const found = data.profiles.find((p) => p.id === editProfileId || p.slug === editProfileId);
          if (found) {
            setEditingProfile(found);
            setDisplayName(found.displayName);
            setPrimaryDivision(found.primaryDivision || 'Escort');
            setAccountType(found.accountType);
            setAgencyId(found.agencyId);
            setCityQuery(found.cityName);
            setSelectedCitySlug(found.citySlug);
            setSelectedCountrySlug(found.countrySlug);
            setHeadline(found.headline);
            setAboutMe(found.description);
            setPhotos(found.photos);
            setHiddenCountries(found.hiddenCountries || []);
            setHasVerifiedPhone(Boolean(found.hasVerifiedPhone));
            setShowContactForm(found.showContactForm !== false);
            setWebsiteUrl(found.websiteUrl || '');
            setCreatorUrl(found.creatorUrl || '');
            setSelectedServices(found.categories);
            setIncallsAvailable(found.incallsAvailable !== false);
            setOutcallsAvailable(found.outcallsAvailable !== false);
            setIncallRate(found.incallRate || found.hourlyRateLabel.replace(/[^0-9]/g, '') || '');
            setIncallCurrency(found.incallCurrency || 'AED');
            setOutcallRate(found.outcallRate || '');
            setOutcallCurrency(found.outcallCurrency || 'AED');
            setAvailability(found.availability);
            setGender(found.gender || 'Female');
            setClientFocus(found.details?.clientFocus || 'All Adults');
            setEthnicity(found.details?.ethnicity || '');
            setHeightCm(found.details?.heightCm ? String(found.details.heightCm) : '');
            setAge(found.details?.age ? String(found.details.age) : '');
            setBodyStyle(found.details?.bodyStyle || '');
            setHairColor(found.details?.hairColor || '');
            setNationality(found.details?.nationality || '');
            setAttireStyle(found.details?.attireStyle || 'Classic / Formal');
            setSmoker(Boolean(found.details?.smoker));
            setVideoUrls(found.videoUrls || []);
            setXHandle(found.xHandle || '');
            setStatus(found.status);
            if (found.languageLevels && found.languageLevels.length > 0) {
              setLanguageRows(found.languageLevels);
            } else if (found.languages.length > 0) {
              setLanguageRows(found.languages.map((lang) => ({ language: lang, level: 'Fluent' })));
            }
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingEdit(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, editProfileId]);

  const groupedServices = useMemo(() => {
    const map = new Map<string, { name: string; division: 'escort' | 'dance' | 'spa' }>();
    [...SEED_CATEGORIES, ...categories].forEach((c) => {
      if (!c.active) return;
      map.set(c.name.toLowerCase(), {
        name: c.name,
        division: getCategoryDivision(c),
      });
    });
    const all = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
    const escort = all
      .filter((s) => s.division === 'escort' && s.name.toLowerCase() !== 'escort')
      .map((s) => s.name);
    const dance = all
      .filter((s) => s.division === 'dance' && s.name.toLowerCase() !== 'dance')
      .map((s) => s.name);
    const spa = all.filter((s) => s.division === 'spa').map((s) => s.name);

    const sections: { id: 'escort' | 'dance' | 'spa'; title: string; items: string[] }[] = [
      { id: 'escort', title: 'Escort & Companionship Services', items: escort },
      { id: 'dance', title: 'Dance Styles & Performances', items: dance },
      { id: 'spa', title: 'Spa & Massage Services', items: spa },
    ];

    const priorityId =
      primaryDivision === 'Wellness'
        ? 'spa'
        : primaryDivision === 'Dance'
        ? 'dance'
        : 'escort';

    return [
      ...sections.filter((s) => s.id === priorityId),
      ...sections.filter((s) => s.id !== priorityId),
    ];
  }, [categories, primaryDivision]);

  const citySuggestions = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    return cities
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q))
      .slice(0, 8);
  }, [cities, cityQuery]);

  const countryFilterSuggestions = useMemo(() => {
    const q = hideCountryInput.trim().toLowerCase();
    return countries
      .filter(
        (c) =>
          !hiddenCountries.includes(c.code) &&
          (!q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [countries, hideCountryInput, hiddenCountries]);

  // Image validation & server upload
  const processAndUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remaining = 12 - photos.length;
    if (remaining <= 0) {
      notify('Maximum of 12 photos reached.', 'error');
      return;
    }

    setUploadingPhoto(true);
    try {
      for (const file of files.slice(0, remaining)) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedMime.includes(file.type) && !['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
          notify(`${file.name}: Allowed formats are jpg, jpeg, png, webp.`, 'error');
          continue;
        }
        if (file.size > 8 * 1024 * 1024) {
          notify(`${file.name}: Exceeds 8MB maximum size.`, 'error');
          continue;
        }

        const dimensionsOk = await new Promise<boolean>((resolve) => {
          const objectUrl = URL.createObjectURL(file);
          const img = new Image();
          img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(img.naturalWidth >= 400 && img.naturalHeight >= 400);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(false);
          };
          img.src = objectUrl;
        });

        if (!dimensionsOk) {
          notify(`${file.name}: Image must be at least 400×400 px.`, 'error');
          continue;
        }

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read image file.'));
          reader.readAsDataURL(file);
        });

        const response = await fetch('/api/upload-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        });

        const payload = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !payload.url) {
          notify(payload.error || `Failed to upload ${file.name}.`, 'error');
          continue;
        }

        setPhotos((prev) => (prev.includes(payload.url!) ? prev : [...prev, payload.url!]));
        notify(`Uploaded ${file.name}.`, 'success');
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCityRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (reqCityName.trim().length < 2 || reqCountryName.trim().length < 2) {
      notify('Enter both a city name and country name.', 'error');
      return;
    }
    setSubmittingCityReq(true);
    try {
      await submitCityRequest({
        requesterUid: firebaseUser.uid,
        requesterName: publicUser?.displayName || firebaseUser.displayName || displayName || 'Member',
        cityName: reqCityName.trim(),
        countryName: reqCountryName.trim(),
        note: reqCityNote.trim(),
      });
      setReqCityName('');
      setReqCountryName('');
      setReqCityNote('');
      setCityModalOpen(false);
      notify('City request submitted to directory administrators.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send city request.', 'error');
    } finally {
      setSubmittingCityReq(false);
    }
  };

  const handleRequestPhoneOtp = () => {
    const cleaned = phoneInput.replace(/[^0-9+]/g, '');
    if (cleaned.length < 7) {
      notify('Enter a valid international phone number (e.g. +971...).', 'error');
      return;
    }
    const generated = String(Math.floor(100000 + Math.random() * 899999));
    setOtpSentCode(generated);
    notify(`Verification code sent to ${cleaned}. (Demo verification code: ${generated})`, 'info');
  };

  const handleVerifyOtp = () => {
    if (!otpSentCode || otpInput.trim() !== otpSentCode) {
      notify('Verification code does not match. Check the code banner and try again.', 'error');
      return;
    }
    setHasVerifiedPhone(true);
    setShowPhoneBox(false);
    setOtpInput('');
    notify('Phone number verified and linked privately to your account.', 'success');
  };

  const handleAddVideo = () => {
    const valid = validateVideoUrl(videoInput);
    if (!valid) {
      notify('Enter a valid Vimeo, Dailymotion, or HTTPS video URL.', 'error');
      return;
    }
    if (videoUrls.length >= 6) {
      notify('Maximum of 6 videos allowed.', 'error');
      return;
    }
    if (!videoUrls.includes(valid)) {
      setVideoUrls((prev) => [...prev, valid]);
    }
    setVideoInput('');
    notify('Video added to profile showcase.', 'success');
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    if (!ageConfirmed || !consentConfirmed) {
      notify('You must confirm 18+ adulthood and voluntary personal consent.', 'error');
      return;
    }
    if (displayName.trim().length < 2) {
      notify('Please enter your profile name (at least 2 characters).', 'error');
      return;
    }
    if (aboutMe.trim().length < 20) {
      notify('Please write at least 20 characters in About me.', 'error');
      return;
    }

    const parsedAge = age.trim() ? Number(age) : undefined;
    if (parsedAge !== undefined && (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 99)) {
      notify('Age must be 18 or older.', 'error');
      return;
    }

    const cityObj =
      cities.find((c) => c.slug === selectedCitySlug) ||
      cities.find((c) => c.name.toLowerCase() === cityQuery.trim().toLowerCase()) ||
      cities[0];
    const countryObj =
      countries.find((c) => c.slug === (cityObj?.countrySlug || selectedCountrySlug)) ||
      countries[0];

    if (!cityObj || !countryObj) {
      notify('Please select a valid city from the directory list.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      // Ensure user onboarding doc exists if this is a brand-new account clicking "List now" directly
      if (!publicUser) {
        await ensureUserDocs(firebaseUser.uid, {
          displayName: displayName.trim(),
          email: contactEmail.trim() || firebaseUser.email || '',
          accountType,
          phone: phoneInput.trim(),
          legalName: firebaseUser.displayName || displayName.trim(),
          ageConfirmed18Plus: true,
          consentConfirmed: true,
        });
        await refreshUserProfile();
      } else if (hasVerifiedPhone && phoneInput.trim()) {
        await ensureUserDocs(firebaseUser.uid, {
          displayName: publicUser.displayName || displayName.trim(),
          email: contactEmail.trim() || firebaseUser.email || '',
          accountType: publicUser.accountType,
          phone: phoneInput.trim(),
          legalName: privateUser?.legalName || publicUser.displayName,
          ageConfirmed18Plus: true,
          consentConfirmed: true,
        });
        await refreshUserProfile();
      }

      const genderTag =
        gender === 'Female'
          ? 'Female Escorts'
          : gender === 'Male'
          ? 'Male Escorts'
          : 'Transgender Escorts';

      const mergedCategories = Array.from(
        new Set([genderTag, primaryDivision, ...selectedServices])
      ).slice(0, 25);

      const cleanLanguageRows = languageRows
        .filter((row) => row.language.trim().length > 0)
        .slice(0, 8);
      const languageNames = Array.from(new Set(cleanLanguageRows.map((r) => r.language)));

      const primaryNum = incallRate.trim() || outcallRate.trim();
      const primaryCurr = incallRate.trim() ? incallCurrency : outcallCurrency;
      const formattedHourlyRate = primaryNum
        ? `${primaryCurr} ${Number(primaryNum).toLocaleString('en-US')} / hr`
        : 'Upon inquiry';

      const normalizedCreator = creatorUrl.trim()
        ? creatorUrl.trim().startsWith('http')
          ? creatorUrl.trim()
          : `https://${creatorUrl.trim()}`
        : '';

      const normalizedWebsite = websiteUrl.trim()
        ? websiteUrl.trim().startsWith('http')
          ? websiteUrl.trim()
          : `https://${websiteUrl.trim()}`
        : '';

      const derivedHeadline =
        headline.trim().length >= 5
          ? headline.trim()
          : `${primaryDivision} Specialist & Host in ${cityObj.name}`;

      const finalPhotos =
        photos.length > 0 ? photos.slice(0, 12) : [CURATED_STUDIO_PORTRAITS[0].url];

      const savedId = await saveProfileListing(
        {
          ownerUid: firebaseUser.uid,
          agencyId: accountType === 'agency' ? agencyId : '',
          accountType,
          displayName: displayName.trim(),
          slug: slugify(displayName),
          headline: derivedHeadline.slice(0, 140),
          description: aboutMe.trim(),
          countrySlug: countryObj.slug,
          countryName: countryObj.name,
          citySlug: cityObj.slug,
          cityName: cityObj.name,
          categories: mergedCategories,
          languages: languageNames.length > 0 ? languageNames : ['English'],
          availability,
          hourlyRateLabel: formattedHourlyRate,
          contactPreference: showContactForm
            ? 'On-site Private Inquiry Form · Discreet Screening'
            : normalizedWebsite || 'Direct Verification Desk',
          photos: finalPhotos,
          ageConfirmed18Plus: true,
          consentConfirmed: true,
          status,
          gender,
          primaryDivision,
          incallsAvailable,
          outcallsAvailable,
          incallRate: incallRate.trim(),
          outcallRate: outcallRate.trim(),
          incallCurrency,
          outcallCurrency,
          hasVerifiedPhone,
          showContactForm,
          websiteUrl: normalizedWebsite,
          creatorUrl: normalizedCreator,
          xHandle: xHandle.replace(/^@+/, '').trim(),
          hiddenCountries,
          videoUrls,
          languageLevels: cleanLanguageRows,
          details: {
            clientFocus,
            ethnicity: ethnicity && ethnicity !== 'Prefer not to say' ? ethnicity : undefined,
            heightCm: heightCm.trim() ? Number(heightCm) : undefined,
            age: parsedAge,
            bodyStyle: bodyStyle || undefined,
            hairColor: hairColor || undefined,
            nationality: nationality && nationality !== 'Prefer not to say' ? nationality : undefined,
            attireStyle,
            smoker,
          },
        },
        editingProfile ?? undefined,
        isAdmin
      );

      await refreshDirectory();
      notify(
        editingProfile
          ? 'Profile changes saved successfully.'
          : 'Profile submitted for moderation & verification!',
        'success'
      );
      navigate(
        editingProfile
          ? `/dashboard?updated=1&profile=${encodeURIComponent(savedId)}`
          : `/dashboard?submitted=1&profile=${encodeURIComponent(savedId)}`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#B3B3B3]">
        Loading listing editor...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="bg-[#1B1B1B] min-h-[70vh] py-16 px-4">
        <div className="max-w-xl mx-auto bg-[#232323] border border-[#343434] rounded p-8 text-center">
          <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-2">Listings Panel</p>
          <h1 className="font-display text-4xl font-semibold text-white">Add your profile</h1>
          <p className="mt-3 text-sm text-[#D4D4D4] leading-relaxed">
            Sign in or register an Advertiser account to publish an independent specialist or agency
            listing. Only adults 18+ acting voluntarily may advertise.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth?mode=register&role=advertiser&redirect=/add-profile"
              className="px-6 py-3 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-sm font-semibold"
            >
              Sign in or Register
            </Link>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-5 py-3 border border-[#3E3E3E] hover:border-[#F2B705] bg-[#1E1E1E] text-white rounded text-sm font-medium cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!firebaseUser.emailVerified) {
    return (
      <div className="bg-[#1B1B1B] min-h-[70vh] py-16 px-4">
        <div className="max-w-xl mx-auto bg-[#232323] border border-[#343434] rounded p-8 text-center">
          <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-2">Email Verification Required</p>
          <h1 className="font-display text-3xl font-semibold text-white">Confirm your email first</h1>
          <p className="mt-3 text-sm text-[#D4D4D4] leading-relaxed">
            Please verify your email address ({firebaseUser.email}) before creating or editing a public listing.
          </p>
          <Link
            to="/auth?redirect=/add-profile"
            className="mt-6 inline-block px-6 py-3 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-sm font-semibold"
          >
            Open Verification Screen
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#2B2B2B] text-[#F5F5F4] min-h-screen pb-16">
      {/* Top Strip: "Add your profile" */}
      <div className="bg-[#212121] border-b border-[#333333] py-2.5 px-4 text-center">
        <h1 className="text-sm sm:text-base font-medium text-white">
          {editingProfile ? `Edit profile · ${editingProfile.displayName}` : 'Add your profile'}
        </h1>
      </div>

      {loadingEdit ? (
        <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#B3B3B3]">
          Loading profile settings...
        </div>
      ) : (
        <form
          onSubmit={handleSubmitProfile}
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6"
        >
          {/* Optional Agency Link Bar when user manages an agency */}
          {myAgencies.length > 0 && (
            <div className="bg-[#222222] border border-[#383838] rounded p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-[#D4D4D4] font-medium">Listing Ownership:</span>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as 'individual' | 'agency')}
                  className="bg-white text-[#141414] px-2.5 py-1 rounded text-xs font-medium"
                >
                  <option value="individual">Independent Specialist</option>
                  <option value="agency">Agency Roster Member</option>
                </select>
                {accountType === 'agency' && (
                  <select
                    value={agencyId}
                    onChange={(e) => setAgencyId(e.target.value)}
                    className="bg-white text-[#141414] px-2.5 py-1 rounded text-xs font-medium"
                  >
                    {myAgencies.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <Link to="/dashboard" className="text-[#F2B705] hover:underline">
                Back to Dashboard
              </Link>
            </div>
          )}

          {/* Section 1: Name, Division, City, Ask for it, About me */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-start gap-3">
              {/* Name field */}
              <div className="flex-1 min-w-[210px]">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Name"
                  required
                  minLength={2}
                  maxLength={80}
                  aria-label="Profile Name"
                  className="w-full h-12 px-3.5 bg-[#4B4B4B] border-b-2 border-dashed border-[#A3A3A3] text-white placeholder:text-[#A3A3A3] text-xl sm:text-2xl focus:outline-none focus:border-[#F2B705]"
                />
              </div>

              {/* Escort / Dance / Wellness dropdown */}
              <div className="w-full sm:w-48">
                <select
                  value={primaryDivision}
                  onChange={(e) => setPrimaryDivision(e.target.value as PrimaryDivision)}
                  aria-label="Primary category"
                  className="w-full h-12 px-3.5 bg-[#4B4B4B] border-b-2 border-dashed border-[#A3A3A3] text-white text-lg sm:text-xl focus:outline-none focus:border-[#F2B705] cursor-pointer"
                >
                  <option value="Escort" className="bg-[#2B2B2B] text-white">
                    escort
                  </option>
                  <option value="Dance" className="bg-[#2B2B2B] text-white">
                    dance
                  </option>
                  <option value="Wellness" className="bg-[#2B2B2B] text-white">
                    spa service
                  </option>
                </select>
              </div>

              <span className="self-center text-lg font-medium text-white px-1">in</span>

              {/* City Autocomplete + Ask for it */}
              <div className="relative flex-1 min-w-[230px]">
                <div className="flex items-center h-12 px-3.5 bg-[#4B4B4B] border-b-2 border-dashed border-[#A3A3A3] focus-within:border-[#F2B705]">
                  <MapPin className="w-5 h-5 text-[#D4D4D4] mr-2 shrink-0" />
                  <input
                    type="text"
                    value={cityQuery}
                    aria-label="City"
                    onFocus={() => setShowCityDropdown(true)}
                    onBlur={() => setTimeout(() => setShowCityDropdown(false), 180)}
                    onChange={(e) => {
                      setCityQuery(e.target.value);
                      setShowCityDropdown(true);
                    }}
                    placeholder="Select city..."
                    className="w-full bg-transparent text-white placeholder:text-[#A3A3A3] text-lg sm:text-xl focus:outline-none"
                  />
                </div>

                {showCityDropdown && citySuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-13 z-30 bg-[#1F1F1F] border border-[#444444] rounded shadow-2xl max-h-56 overflow-y-auto divide-y divide-[#333333]">
                    {citySuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={() => {
                          setCityQuery(c.name);
                          setSelectedCitySlug(c.slug);
                          setSelectedCountrySlug(c.countrySlug);
                          setShowCityDropdown(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-sm text-white hover:bg-[#2F2F2F] flex items-center justify-between"
                      >
                        <span>{c.name}</span>
                        <span className="text-xs text-[#F2B705]">{c.countryName}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-1.5 text-right text-xs text-[#D4D4D4]">
                  Your city not available?{' '}
                  <button
                    type="button"
                    onClick={() => setCityModalOpen(true)}
                    className="text-[#F2B705] hover:underline font-medium cursor-pointer"
                  >
                    Ask for it
                  </button>
                </div>
              </div>
            </div>

            {/* Tagline Headline */}
            <div className="max-w-3xl">
              <label htmlFor="prof-headline" className="block text-xs font-semibold text-[#E5E5E5] mb-1">
                Short Headline (optional — shown on search cards)
              </label>
              <input
                id="prof-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={140}
                placeholder={`e.g. Verified ${primaryDivision} Specialist in ${cityQuery || 'your city'}`}
                className="w-full h-10 px-3 bg-white text-[#141414] placeholder:text-[#737373] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
              />
            </div>

            {/* White About me textarea */}
            <div className="max-w-3xl">
              <label htmlFor="prof-about" className="block text-xs font-bold text-white mb-1.5">
                About me
              </label>
              <textarea
                id="prof-about"
                rows={8}
                value={aboutMe}
                onChange={(e) => setAboutMe(e.target.value)}
                required
                minLength={20}
                maxLength={2000}
                placeholder="Introduce yourself, your hospitality approach, availability window, and ideal dining or wellness settings (minimum 20 characters)..."
                className="w-full p-3.5 bg-white text-[#141414] placeholder:text-[#737373] rounded text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#F2B705] resize-y"
              />
            </div>
          </div>

          {/* Section 2: Upload photos */}
          <section className="space-y-4">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">Upload photos</h2>
            </div>

            <div className="text-xs sm:text-sm text-[#E5E5E5] space-y-1 leading-relaxed">
              <p>
                Please upload high quality images only. Only post pictures of yourself or of a person
                who has given you explicit permission to do so. If you post fake photos, your profile
                will be deleted and your account blocked -{' '}
                <Link to="/safety" className="text-[#F2B705] hover:underline">
                  more information
                </Link>
                .
              </p>
              <p>Photos with full nudity or sexually explicit content are prohibited.</p>
            </div>

            {/* White Drag & Drop Upload Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.length) {
                  void processAndUploadFiles(e.dataTransfer.files);
                }
              }}
              className={`bg-white border-2 border-dashed rounded p-8 sm:p-10 text-center transition-colors ${
                dragActive ? 'border-[#F2B705] bg-[#FFFBEB]' : 'border-[#A3A3A3]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void processAndUploadFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <div className="w-12 h-12 mx-auto rounded-full bg-[#ECECEC] flex items-center justify-center text-[#525252] mb-3">
                <ImageIcon className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-[#333333]">Drop files here</p>
              <p className="text-xs text-[#737373] my-1.5">or</p>
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-sm font-medium cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Choose Files'}</span>
              </button>
              <p className="mt-4 text-xs text-[#737373]">
                Pick a file up to 8MB and at least 400&times;400 px
              </p>
              <p className="mt-0.5 text-xs text-[#737373]">
                Allowed file formats: jpg, jpeg, png, webp
              </p>
            </div>

            {/* Uploaded Photos Preview Grid */}
            {photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {photos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className={`relative bg-[#1E1E1E] border rounded overflow-hidden ${
                      idx === 0 ? 'border-[#F2B705]' : 'border-[#404040]'
                    }`}
                  >
                    <div className="aspect-[3/4]">
                      <SafeImage
                        src={url}
                        alt={`Uploaded preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#F2B705] text-[#141414] text-[10px] font-bold rounded">
                        MAIN
                      </span>
                    )}
                    <div className="p-1.5 flex items-center justify-between gap-1 bg-[#1A1A1A] text-[11px]">
                      {idx > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [url, ...photos.filter((_, i) => i !== idx)];
                            setPhotos(next);
                          }}
                          className="text-[#F2B705] hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Star className="w-3 h-3" /> Main
                        </button>
                      ) : (
                        <span className="text-[#9E9E9E]">Cover</span>
                      )}
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#F87171] hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Studio Presets & External HTTPS Photo Option */}
            <div>
              <button
                type="button"
                onClick={() => setShowPresetTools((v) => !v)}
                className="text-xs text-[#F2B705] hover:underline cursor-pointer"
              >
                {showPresetTools
                  ? 'Hide studio portrait presets & image URL tools'
                  : '+ Or add from verified studio presets / HTTPS URL'}
              </button>

              {showPresetTools && (
                <div className="mt-3 p-4 bg-[#232323] border border-[#3A3A3A] rounded space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {CURATED_STUDIO_PORTRAITS.map((preset) => {
                      const active = photos.includes(preset.url);
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() =>
                            setPhotos((prev) =>
                              active
                                ? prev.filter((u) => u !== preset.url)
                                : prev.length < 12
                                ? [...prev, preset.url]
                                : prev
                            )
                          }
                          className={`border rounded overflow-hidden text-left cursor-pointer ${
                            active ? 'border-[#F2B705] ring-1 ring-[#F2B705]' : 'border-[#3A3A3A]'
                          }`}
                        >
                          <div className="aspect-square">
                            <SafeImage
                              src={preset.url}
                              alt={preset.label}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="p-1.5 text-[11px] text-[#D4D4D4] truncate">{preset.label}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={customPhotoUrl}
                      onChange={(e) => setCustomPhotoUrl(e.target.value)}
                      placeholder="https://... authorized image URL"
                      className="flex-1 h-9 px-3 bg-white text-[#141414] rounded text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customPhotoUrl.startsWith('https://') && photos.length < 12) {
                          setPhotos((prev) => [...prev, customPhotoUrl.trim()]);
                          setCustomPhotoUrl('');
                        } else {
                          notify('Please enter a valid https:// image URL.', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-[#3A3A3A] text-[#F2B705] hover:bg-[#4A4A4A] rounded text-xs font-medium cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Hide photos from visitors in: new! */}
            <div className="max-w-md pt-1">
              <label className="block text-xs font-bold text-white mb-1.5">
                Hide photos from visitors in:
                <sup className="ml-1 text-[#EF4444] font-semibold text-[11px]">new!</sup>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={hideCountryInput}
                  onFocus={() => setShowHideCountryDropdown(true)}
                  onBlur={() => setTimeout(() => setShowHideCountryDropdown(false), 180)}
                  onChange={(e) => {
                    setHideCountryInput(e.target.value);
                    setShowHideCountryDropdown(true);
                  }}
                  placeholder="Add countries"
                  className="w-full h-10 px-3 bg-white text-[#141414] placeholder:text-[#8E8E8E] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                />
                {showHideCountryDropdown && countryFilterSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-11 z-30 bg-white border border-[#D4D4D4] rounded shadow-xl max-h-48 overflow-y-auto divide-y divide-[#E5E5E5]">
                    {countryFilterSuggestions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={() => {
                          setHiddenCountries((prev) => [...prev, c.code]);
                          setHideCountryInput('');
                          setShowHideCountryDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#141414] hover:bg-[#F5F5F4] flex items-center justify-between"
                      >
                        <span>{c.name}</span>
                        <span className="text-[11px] font-mono text-[#737373]">{c.code}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {hiddenCountries.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hiddenCountries.map((code) => {
                    const label = countries.find((c) => c.code === code)?.name || code;
                    return (
                      <span
                        key={code}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1F1F1F] border border-[#444444] text-xs text-[#F2B705] rounded"
                      >
                        <span>{label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setHiddenCountries((prev) => prev.filter((item) => item !== code))
                          }
                          aria-label={`Remove ${label}`}
                          className="text-[#D4D4D4] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Section 3: Contact information */}
          <section className="space-y-4">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">Contact information</h2>
            </div>

            {/* Add & verify phone number */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPhoneBox((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-sm font-medium cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>
                    {hasVerifiedPhone
                      ? 'Phone verified ✓ (Update number)'
                      : 'Add & verify phone number'}
                  </span>
                </button>
                {hasVerifiedPhone && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#86EFAC]">
                    <CheckCircle2 className="w-4 h-4" />
                    Verified number linked privately ({phoneInput})
                  </span>
                )}
              </div>

              {showPhoneBox && (
                <div className="max-w-lg p-4 bg-[#222222] border border-[#3E3E3E] rounded space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+971 50 123 4567"
                      className="flex-1 min-w-[180px] h-9 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleRequestPhoneOtp}
                      className="px-3.5 py-2 bg-[#3B3B3B] hover:bg-[#4A4A4A] text-[#F2B705] rounded text-xs font-medium cursor-pointer"
                    >
                      Send Code
                    </button>
                  </div>

                  {otpSentCode && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="6-digit code"
                        maxLength={6}
                        className="w-36 h-9 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        className="px-4 py-2 bg-[#E8B117] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                      >
                        Verify Phone
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Show contact form and send messages to: */}
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={showContactForm}
                  onChange={(e) => setShowContactForm(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB] rounded"
                />
                <span>Show contact form and send messages to:</span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5 max-w-xl">
                <input
                  type="email"
                  value={contactEmail}
                  readOnly={!editingEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={`flex-1 min-w-[230px] h-10 px-3 rounded text-sm focus:outline-none ${
                    editingEmail
                      ? 'bg-white text-[#141414] ring-2 ring-[#F2B705]'
                      : 'bg-[#F5F5F4] text-[#333333]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setEditingEmail((v) => !v)}
                  className="h-10 px-4 bg-[#3B3B3B] hover:bg-[#494949] border border-[#525252] text-[#F2B705] rounded text-xs font-medium cursor-pointer"
                >
                  {editingEmail ? 'Done editing email' : '+ Change profile email'}
                </button>
              </div>
            </div>

            {/* Website */}
            <div className="max-w-md">
              <label htmlFor="prof-website" className="block text-xs font-bold text-white mb-1.5">
                Website
              </label>
              <input
                id="prof-website"
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 bg-white text-[#141414] placeholder:text-[#8E8E8E] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
              />
            </div>

            {/* Creator / Social Showcase Link */}
            <div className="max-w-md">
              <label htmlFor="prof-creator" className="block text-xs font-bold text-white mb-1.5">
                Portfolio / Creator Link
              </label>
              <div className="flex items-stretch h-10 rounded overflow-hidden">
                <span className="inline-flex items-center px-3 bg-[#E5E5E5] text-[#525252] text-sm border-r border-[#CCCCCC]">
                  https://
                </span>
                <input
                  id="prof-creator"
                  type="text"
                  value={creatorUrl.replace(/^https?:\/\//i, '')}
                  onChange={(e) => setCreatorUrl(e.target.value)}
                  placeholder="your-portfolio-or-link"
                  className="flex-1 px-3 bg-white text-[#141414] placeholder:text-[#8E8E8E] text-sm focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 4: Services (Grouped by Escort, Dance & Spa) */}
          <section className="space-y-5">
            <div className="bg-[#232323] rounded px-4 py-2.5 flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-normal text-white">Services</h2>
              <span className="text-xs text-[#A3A3A3]">
                {selectedServices.length} selected
              </span>
            </div>

            <div className="space-y-6">
              {groupedServices.map((group, idx) => (
                <div key={group.id} className="space-y-2.5">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#F2B705]">
                    {group.title}
                    {idx === 0 ? ' (Primary)' : ''}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2.5">
                    {group.items.map((serviceName) => {
                      const checked = selectedServices.includes(serviceName);
                      return (
                        <label
                          key={serviceName}
                          className="inline-flex items-center gap-2 text-xs sm:text-sm text-white cursor-pointer select-none hover:text-[#F2B705]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedServices((prev) =>
                                checked
                                  ? prev.filter((s) => s !== serviceName)
                                  : [...prev, serviceName]
                              )
                            }
                            className="w-3.5 h-3.5 rounded-none accent-[#F2B705] bg-white"
                          />
                          <span>{serviceName}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Prices & Availability */}
          <section className="space-y-4">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">Prices</h2>
            </div>

            <div className="space-y-4 max-w-2xl">
              {/* Incalls Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
                <label className="sm:col-span-3 inline-flex items-center gap-2 text-sm font-semibold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={incallsAvailable}
                    onChange={(e) => setIncallsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                  <span>Incalls</span>
                </label>

                <div className="sm:col-span-9 flex flex-col gap-1">
                  <span className="text-xs font-bold text-white">Per hour from:</span>
                  <div className="inline-flex items-stretch w-56 h-10 rounded overflow-hidden">
                    <input
                      type="number"
                      min={0}
                      disabled={!incallsAvailable}
                      value={incallRate}
                      onChange={(e) => setIncallRate(e.target.value)}
                      placeholder="1200"
                      className="w-28 px-3 bg-white text-[#141414] text-sm border-r border-[#D4D4D4] focus:outline-none disabled:opacity-60"
                    />
                    <select
                      disabled={!incallsAvailable}
                      value={incallCurrency}
                      onChange={(e) => setIncallCurrency(e.target.value)}
                      className="flex-1 px-2.5 bg-white text-[#141414] text-sm focus:outline-none disabled:opacity-60"
                    >
                      {CURRENCIES.map((curr) => (
                        <option key={curr} value={curr}>
                          {curr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Outcalls Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
                <label className="sm:col-span-3 inline-flex items-center gap-2 text-sm font-semibold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={outcallsAvailable}
                    onChange={(e) => setOutcallsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                  <span>Outcalls</span>
                </label>

                <div className="sm:col-span-9 flex flex-col gap-1">
                  <span className="text-xs font-bold text-white">Per hour from:</span>
                  <div className="inline-flex items-stretch w-56 h-10 rounded overflow-hidden">
                    <input
                      type="number"
                      min={0}
                      disabled={!outcallsAvailable}
                      value={outcallRate}
                      onChange={(e) => setOutcallRate(e.target.value)}
                      placeholder="1500"
                      className="w-28 px-3 bg-white text-[#141414] text-sm border-r border-[#D4D4D4] focus:outline-none disabled:opacity-60"
                    />
                    <select
                      disabled={!outcallsAvailable}
                      value={outcallCurrency}
                      onChange={(e) => setOutcallCurrency(e.target.value)}
                      className="flex-1 px-2.5 bg-white text-[#141414] text-sm focus:outline-none disabled:opacity-60"
                    >
                      {CURRENCIES.map((curr) => (
                        <option key={curr} value={curr}>
                          {curr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Availability Status */}
              <div className="pt-2">
                <label
                  htmlFor="prof-availability"
                  className="block text-xs font-bold text-white mb-1.5"
                >
                  Current Availability
                </label>
                <select
                  id="prof-availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                  className="w-56 h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                >
                  <option value="available_now">Available Today</option>
                  <option value="by_appointment">By Appointment</option>
                  <option value="traveling">Traveling / Touring</option>
                  <option value="offline">Temporarily Offline</option>
                </select>
              </div>
            </div>
          </section>

          {/* Section 6: About me Details */}
          <section className="space-y-5">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">About me</h2>
            </div>

            {/* Your gender (cannot be changed later) */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-white">
                Your gender (cannot be changed later)
              </p>
              <div className="flex flex-wrap items-center gap-5 text-sm text-white">
                {(['Female', 'Male', 'Transgender'] as ProfileGender[]).map((g) => {
                  const locked = Boolean(editingProfile?.gender);
                  return (
                    <label
                      key={g}
                      className={`inline-flex items-center gap-2 ${
                        locked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="profile-gender"
                        value={g}
                        checked={gender === g}
                        disabled={locked}
                        onChange={() => setGender(g)}
                        className="w-4 h-4 accent-[#2563EB]"
                      />
                      <span>{g}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Client Focus */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-white">Client Focus</p>
              <div className="flex flex-wrap items-center gap-5 text-sm text-white">
                {['All Adults', 'Men', 'Women', 'Couples', 'LGBTQ+ Friendly'].map((focus) => (
                  <label key={focus} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="client-focus"
                      value={focus}
                      checked={clientFocus === focus}
                      onChange={() => setClientFocus(focus)}
                      className="w-4 h-4 accent-[#2563EB]"
                    />
                    <span>{focus}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 2x3 Grid: Ethnicity, Height (cm), Age, Body style, Hair color, Nationality */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="det-eth" className="block text-xs font-bold text-white mb-1.5">
                  Ethnicity
                </label>
                <select
                  id="det-eth"
                  value={ethnicity}
                  onChange={(e) => setEthnicity(e.target.value)}
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                >
                  <option value="">Select...</option>
                  {ETHNICITIES.map((eth) => (
                    <option key={eth} value={eth}>
                      {eth}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="det-height" className="block text-xs font-bold text-white mb-1.5">
                  Height (cm)
                </label>
                <input
                  id="det-height"
                  type="number"
                  min={120}
                  max={230}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="e.g. 170"
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="det-age" className="block text-xs font-bold text-white mb-1.5">
                  Age (18+)
                </label>
                <input
                  id="det-age"
                  type="number"
                  min={18}
                  max={99}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="24"
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="det-style" className="block text-xs font-bold text-white mb-1.5">
                  Body style
                </label>
                <select
                  id="det-style"
                  value={bodyStyle}
                  onChange={(e) => setBodyStyle(e.target.value)}
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                >
                  <option value="">Select...</option>
                  {BODY_STYLES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="det-hair" className="block text-xs font-bold text-white mb-1.5">
                  Hair color
                </label>
                <select
                  id="det-hair"
                  value={hairColor}
                  onChange={(e) => setHairColor(e.target.value)}
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                >
                  <option value="">Select...</option>
                  {HAIR_COLORS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="det-nat" className="block text-xs font-bold text-white mb-1.5">
                  Nationality
                </label>
                <select
                  id="det-nat"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                >
                  <option value="">Select...</option>
                  {NATIONALITIES.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Languages I speak */}
            <div className="space-y-3">
              <p className="text-xs font-bold text-white">Languages I speak</p>
              <div className="space-y-2.5">
                {languageRows.map((row, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      aria-label="Remove language"
                      onClick={() =>
                        setLanguageRows((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ language: '', level: 'Fluent' }]
                        )
                      }
                      className="text-[#D4D4D4] hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <select
                      value={row.language}
                      onChange={(e) =>
                        setLanguageRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, language: e.target.value } : item
                          )
                        )
                      }
                      className="w-64 h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                    >
                      <option value="">Select language...</option>
                      {LANGUAGES_LIST.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-4 text-sm text-white">
                      {(['Fluent', 'Good', 'Basic'] as LanguageProficiency[]).map((lvl) => (
                        <label key={lvl} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name={`lang-level-${idx}`}
                            checked={row.level === lvl}
                            onChange={() =>
                              setLanguageRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, level: lvl } : item))
                              )
                            }
                            className="w-4 h-4 accent-[#2563EB]"
                          />
                          <span>{lvl}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {languageRows.length < 8 && (
                <button
                  type="button"
                  onClick={() =>
                    setLanguageRows((prev) => [...prev, { language: '', level: 'Good' }])
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#3B3B3B] hover:bg-[#494949] border border-[#525252] text-[#F2B705] rounded text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add language</span>
                </button>
              )}
            </div>

            {/* Attire & Studio Style + I smoke */}
            <div className="space-y-3 pt-1">
              <div>
                <p className="text-xs font-bold text-white mb-2">Studio &amp; Dress Style</p>
                <div className="flex flex-wrap items-center gap-5 text-sm text-white">
                  {['Classic / Formal', 'Tailored Lounge', 'Modern Casual'].map((styleOpt) => (
                    <label key={styleOpt} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="attire-style"
                        checked={attireStyle === styleOpt}
                        onChange={() => setAttireStyle(styleOpt)}
                        className="w-4 h-4 accent-[#2563EB]"
                      />
                      <span>{styleOpt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-bold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={smoker}
                  onChange={(e) => setSmoker(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB]"
                />
                <span>I smoke</span>
              </label>
            </div>
          </section>

          {/* Section 7: Add video, Show your X posts, Add profile > */}
          <section className="space-y-4">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">Add video</h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-stretch max-w-md w-full">
                <input
                  type="text"
                  value={videoInput}
                  onChange={(e) => setVideoInput(e.target.value)}
                  placeholder="Video URL"
                  className="flex-1 h-10 px-3 bg-white text-[#141414] placeholder:text-[#8E8E8E] rounded-l text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddVideo}
                  className="h-10 px-4 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded-r text-sm font-medium shrink-0 cursor-pointer"
                >
                  Add Video
                </button>
              </div>

              <div className="flex items-center gap-4 select-none">
                <span className="text-xl font-bold italic tracking-tight text-[#38BDF8]">
                  vimeo
                </span>
                <span className="text-base font-extrabold tracking-wide italic text-white">
                  DAILYMOTION
                </span>
              </div>
            </div>

            {videoUrls.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {videoUrls.map((vUrl, idx) => (
                  <span
                    key={`${vUrl}-${idx}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#1F1F1F] border border-[#444444] rounded text-xs text-[#D4D4D4]"
                  >
                    <span className="max-w-[260px] truncate">{vUrl}</span>
                    <button
                      type="button"
                      onClick={() => setVideoUrls((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove video"
                      className="text-[#F87171] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="bg-[#232323] rounded px-4 py-2.5">
              <h2 className="text-lg sm:text-xl font-normal text-white">Show your X posts</h2>
            </div>

            <div className="flex items-center gap-4 max-w-xl">
              <input
                type="text"
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                maxLength={60}
                placeholder="Put your X name here to show your recent posts"
                className="flex-1 h-10 px-3 bg-white text-[#141414] placeholder:text-[#8E8E8E] rounded text-sm focus:outline-none"
              />
              <span className="text-2xl font-bold text-white select-none" aria-hidden="true">
                &#120143;
              </span>
            </div>
          </section>

          {/* Mandatory 18+ Consent Gate if not yet registered */}
          {!publicUser && (
            <div className="p-4 bg-[#222222] border border-[#3E3E3E] rounded space-y-2.5 max-w-3xl">
              <p className="text-xs font-semibold text-[#F2B705] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Mandatory 18+ &amp; Voluntary Consent Confirmation
              </p>
              <label className="flex items-start gap-2.5 text-xs text-[#D4D4D4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => setAgeConfirmed(e.target.checked)}
                  required
                  className="mt-0.5 w-4 h-4 accent-[#F2B705]"
                />
                <span>
                  I confirm I am at least 18 years of age (or the age of majority in my location).
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#D4D4D4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  required
                  className="mt-0.5 w-4 h-4 accent-[#F2B705]"
                />
                <span>
                  I confirm I am voluntarily creating my own authorized listing and own full rights to all uploaded photos.
                </span>
              </label>
            </div>
          )}

          {/* Edit Mode Visibility Control */}
          {editingProfile && (
            <div className="max-w-xs">
              <label htmlFor="prof-status" className="block text-xs font-bold text-white mb-1.5">
                Listing Visibility
              </label>
              <select
                id="prof-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProfileItem['status'])}
                className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm"
              >
                {editingProfile.verified || isAdmin ? (
                  <option value="published">Published (Visible in Directory)</option>
                ) : (
                  <option value="pending_review">Pending Moderation Review</option>
                )}
                <option value="paused">Paused (Hidden)</option>
              </select>
            </div>
          )}

          {/* Final Gold CTA: "Add profile >" */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="inline-flex items-center gap-1.5 px-5 py-3 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-base font-medium shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Saving profile...'
                  : editingProfile
                  ? 'Save profile changes'
                  : 'Add profile'}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Modal: Request Unlisted City ("Ask for it") */}
      {cityModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request a new city"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#232323] border border-[#3F3F3F] rounded-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#343434] pb-3">
              <h3 className="text-lg font-medium text-white">Request a Directory City</h3>
              <button
                type="button"
                onClick={() => setCityModalOpen(false)}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCityRequestSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">City Name</label>
                <input
                  type="text"
                  value={reqCityName}
                  onChange={(e) => setReqCityName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. Doha"
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">Country Name</label>
                <input
                  type="text"
                  value={reqCountryName}
                  onChange={(e) => setReqCountryName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. Qatar"
                  className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4D4D4] mb-1">
                  Optional Note
                </label>
                <textarea
                  rows={2}
                  value={reqCityNote}
                  onChange={(e) => setReqCityNote(e.target.value)}
                  maxLength={300}
                  placeholder="Region or launch details..."
                  className="w-full p-2.5 bg-white text-[#141414] rounded text-sm focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCityModalOpen(false)}
                  className="px-4 py-2 border border-[#444444] text-[#D4D4D4] rounded text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCityReq}
                  className="px-5 py-2 bg-[#E8B117] hover:bg-[#D4A010] text-[#141414] rounded text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submittingCityReq ? 'Sending...' : 'Submit City Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
