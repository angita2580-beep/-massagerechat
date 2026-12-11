import type { CategoryItem, ProfileItem, ServiceDivisionGroup } from '../types/directory';

export function getCreatedTimestampMs(item: {
  createdAt?: unknown;
  updatedAt?: unknown;
}): number {
  const extract = (val: unknown): number => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const parsed = Date.parse(val);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    if (typeof val === 'object') {
      const obj = val as { toMillis?: () => number; seconds?: number };
      if (typeof obj.toMillis === 'function') {
        try {
          return obj.toMillis();
        } catch {
          return 0;
        }
      }
      if (typeof obj.seconds === 'number') {
        return obj.seconds * 1000;
      }
    }
    return 0;
  };

  return extract(item.createdAt) || extract(item.updatedAt);
}

export function getEffectiveGender(profile: ProfileItem): 'Female' | 'Male' | 'Transgender' {
  if (profile.gender === 'Male' || profile.gender === 'Transgender' || profile.gender === 'Female') {
    return profile.gender;
  }
  const cats = profile.categories.map((c) => c.trim().toLowerCase());
  if (cats.some((c) => c.includes('transgender') || c.includes('shemale'))) return 'Transgender';
  if (cats.some((c) => c === 'male escorts' || c === 'male' || c.startsWith('male '))) return 'Male';
  return 'Female';
}

export function isEscortProfile(profile: ProfileItem): boolean {
  const cats = profile.categories.map((c) => c.toLowerCase());
  return (
    profile.primaryDivision === 'Escort' ||
    cats.some(
      (c) =>
        c.includes('escort') ||
        c.includes('companionship') ||
        c.includes('dinner') ||
        c.includes('concierge') ||
        c.includes('gfe') ||
        c.includes('girlfriend experience') ||
        c.includes('hospitality') ||
        c.includes('hosting') ||
        c.includes('travel companion') ||
        c.includes('yacht companion')
    )
  );
}

export function isDanceProfile(profile: ProfileItem): boolean {
  const cats = profile.categories.map((c) => c.toLowerCase());
  return (
    profile.primaryDivision === 'Dance' ||
    cats.some(
      (c) =>
        c.includes('dance') ||
        c.includes('cabaret') ||
        c.includes('burlesque') ||
        c.includes('pole') ||
        c.includes('floorwork') ||
        c.includes('striptease') ||
        c.includes('belly') ||
        c.includes('go-go') ||
        c.includes('salsa') ||
        c.includes('tango') ||
        c.includes('bollywood')
    )
  );
}

export function isSpaProfile(profile: ProfileItem): boolean {
  const cats = profile.categories.map((c) => c.toLowerCase());
  return (
    profile.primaryDivision === 'Wellness' ||
    cats.some(
      (c) =>
        c.includes('spa') ||
        c.includes('massage') ||
        c.includes('bodywork') ||
        c.includes('wellness') ||
        c.includes('aromatherapy') ||
        c.includes('tantric') ||
        c.includes('hammam') ||
        c.includes('moroccan bath') ||
        c.includes('reflexology') ||
        c.includes('scrub') ||
        c.includes('exfoliation') ||
        c.includes('shiatsu') ||
        c.includes('hot stone') ||
        c.includes('balinese') ||
        c.includes('lomi') ||
        c.includes('lymphatic') ||
        c.includes('nuru') ||
        c.includes('four-hands')
    )
  );
}

export function getActiveDivisionGroup(division: string): ServiceDivisionGroup | 'all' {
  const d = division.trim().toLowerCase();
  if (
    d === 'escort' ||
    d === 'escort:female' ||
    d === 'escort:male' ||
    d === 'escort:transgender' ||
    d === 'female escorts' ||
    d === 'male escorts' ||
    d === 'transgender escorts'
  ) {
    return 'escort';
  }
  if (
    d === 'dance' ||
    d === 'dance:female' ||
    d === 'dance:male' ||
    d === 'dance:transgender'
  ) {
    return 'dance';
  }
  if (
    d === 'spa' ||
    d === 'spa:female' ||
    d === 'spa:male' ||
    d === 'spa:transgender' ||
    d === 'spa service' ||
    d === 'wellness'
  ) {
    return 'spa';
  }
  return 'all';
}

export function getCategoryDivision(
  item: string | Pick<CategoryItem, 'name' | 'division'>
): ServiceDivisionGroup {
  if (typeof item !== 'string' && item.division) {
    return item.division;
  }
  const lower = (typeof item === 'string' ? item : item.name).trim().toLowerCase();
  if (
    lower.includes('spa') ||
    lower.includes('massage') ||
    lower.includes('bodywork') ||
    lower.includes('wellness') ||
    lower.includes('aromatherapy') ||
    lower.includes('tantric') ||
    lower.includes('hammam') ||
    lower.includes('moroccan bath') ||
    lower.includes('reflexology') ||
    lower.includes('scrub') ||
    lower.includes('exfoliation') ||
    lower.includes('shiatsu') ||
    lower.includes('hot stone') ||
    lower.includes('balinese') ||
    lower.includes('lomi') ||
    lower.includes('lymphatic') ||
    lower.includes('nuru') ||
    lower.includes('four-hands')
  ) {
    return 'spa';
  }
  if (
    lower.includes('dance') ||
    lower.includes('cabaret') ||
    lower.includes('burlesque') ||
    lower.includes('pole') ||
    lower.includes('floorwork') ||
    lower.includes('striptease') ||
    lower.includes('belly') ||
    lower.includes('go-go') ||
    lower.includes('salsa') ||
    lower.includes('tango') ||
    lower.includes('bollywood')
  ) {
    return 'dance';
  }
  return 'escort';
}

export function matchesCategoryOrDivision(profile: ProfileItem, filter: string): boolean {
  const f = filter.trim().toLowerCase();
  if (!f || f === 'all') return true;
  if (f === 'individual' || f === 'agency') {
    return profile.accountType === f;
  }

  const gender = getEffectiveGender(profile);
  const cats = profile.categories.map((c) => c.toLowerCase());

  if (f === 'escort') {
    return isEscortProfile(profile);
  }
  if (f === 'escort:female' || f === 'female escorts' || f === 'female') {
    return isEscortProfile(profile) && gender === 'Female';
  }
  if (f === 'escort:male' || f === 'male escorts' || f === 'male') {
    return isEscortProfile(profile) && gender === 'Male';
  }
  if (f === 'escort:transgender' || f === 'transgender escorts' || f === 'transgender') {
    return isEscortProfile(profile) && gender === 'Transgender';
  }

  if (f === 'dance') {
    return isDanceProfile(profile);
  }
  if (f === 'dance:female' || f === 'dancer girls') {
    return isDanceProfile(profile) && gender === 'Female';
  }
  if (f === 'dance:male' || f === 'dancer male') {
    return isDanceProfile(profile) && gender === 'Male';
  }
  if (f === 'dance:transgender' || f === 'dancer shemale') {
    return isDanceProfile(profile) && gender === 'Transgender';
  }

  if (f === 'spa' || f === 'spa service' || f === 'wellness') {
    return isSpaProfile(profile);
  }
  if (f === 'spa:female' || f === 'female spa') {
    return isSpaProfile(profile) && gender === 'Female';
  }
  if (f === 'spa:male' || f === 'male spa') {
    return isSpaProfile(profile) && gender === 'Male';
  }
  if (f === 'spa:transgender' || f === 'shemale spa') {
    return isSpaProfile(profile) && gender === 'Transgender';
  }

  return (
    cats.includes(f) ||
    Boolean(profile.primaryDivision && profile.primaryDivision.toLowerCase() === f)
  );
}

export function getDivisionDisplayLabel(division: string): string {
  switch (division) {
    case 'escort':
      return 'All escorts';
    case 'escort:female':
    case 'Female Escorts':
      return 'Female escorts';
    case 'escort:male':
    case 'Male Escorts':
      return 'Male escorts';
    case 'escort:transgender':
    case 'Transgender Escorts':
      return 'Shemale escorts';
    case 'dance':
    case 'Dance':
      return 'All dancers';
    case 'dance:female':
      return 'Female dancer';
    case 'dance:male':
      return 'Male dancer';
    case 'dance:transgender':
      return 'Shemale dancer';
    case 'spa':
    case 'Spa':
      return 'Spa service';
    case 'spa:female':
      return 'Female spa';
    case 'spa:male':
      return 'Male spa';
    case 'spa:transgender':
      return 'Shemale spa';
    case 'individual':
      return 'Independent Only';
    case 'agency':
      return 'Agencies Only';
    default:
      return 'All Specialists';
  }
}
