import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Globe2, Newspaper } from 'lucide-react';
import { COUNTRY_FLAGS, SEED_CATEGORIES } from '../data/catalogSeed';
import { findAreaOption, getAreasForCity, matchesProfileArea } from '../data/cityAreas';
import { type DirectoryDivision, useApp } from '../context/AppContext';
import { getActiveDivisionGroup, getCategoryDivision, matchesCategoryOrDivision } from '../lib/filters';
import { HorizontalListingCard } from './HorizontalListingCard';
import { getSavedSubscriptions, SubscribeModal } from './SubscribeModal';
import {
  DEFAULT_EXTRA_FILTERS,
  TopDirectoryBar,
  type TopBarExtraFilters,
} from './TopDirectoryBar';
import type { CategoryItem } from '../types/directory';

const PAGE_SIZE = 37;

interface LocationDirectoryViewProps {
  countrySlug: string;
  citySlug?: string;
}

export function LocationDirectoryView({ countrySlug, citySlug = '' }: LocationDirectoryViewProps) {
  const {
    countries,
    cities,
    categories,
    profiles,
    agencies,
    selectedLocation,
    setSelectedLocation,
    preferredDivision: divisionFilter,
    setPreferredDivision: setDivisionFilter,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const areaSlugFromUrl = searchParams.get('area') ?? '';
  const areaSlug = areaSlugFromUrl || (selectedLocation?.citySlug === citySlug ? selectedLocation?.areaSlug ?? '' : '');

  const country = countries.find((c) => c.slug === countrySlug);
  const countryCities = useMemo(
    () => cities.filter((c) => c.active && c.countrySlug === countrySlug),
    [cities, countrySlug]
  );
  const city = citySlug ? countryCities.find((c) => c.slug === citySlug) : undefined;
  const cityAreas = useMemo(
    () => (city ? getAreasForCity(city.slug, city.name) : []),
    [city]
  );
  const activeArea = useMemo(
    () => (city && areaSlug ? findAreaOption(city.slug, areaSlug, city.name) : undefined),
    [city, areaSlug]
  );

  const [serviceFilter, setServiceFilter] = useState(() => searchParams.get('service') ?? '');
  const [extraFilters, setExtraFilters] = useState<TopBarExtraFilters>(DEFAULT_EXTRA_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  const locationKey = areaSlug
    ? `${countrySlug}/${citySlug}/${areaSlug}`
    : citySlug
    ? `${countrySlug}/${citySlug}`
    : countrySlug;
  const [isSubscribed, setIsSubscribed] = useState(() =>
    getSavedSubscriptions().some((s) => s.key === locationKey)
  );
  const listingsTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsSubscribed(getSavedSubscriptions().some((s) => s.key === locationKey));
  }, [locationKey]);

  // Persist user's selected country/city/area so refreshes remember this location
  useEffect(() => {
    if (country) {
      setSelectedLocation({
        countrySlug: country.slug,
        citySlug: city?.slug || undefined,
        areaSlug: city && areaSlug ? areaSlug : undefined,
      });
    }
  }, [country, city, areaSlug, setSelectedLocation]);

  useEffect(() => {
    if (country) {
      const titlePrefix = activeArea && city
        ? `${activeArea.name}, ${city.name}, ${country.name}`
        : city
        ? `${city.name}, ${country.name}`
        : country.name;
      document.title = `Specialists in ${titlePrefix} — SereneSpace`;
    }
  }, [country, city, activeArea]);

  const sortedCategories = useMemo(() => {
    const merged = new Map<string, CategoryItem>();
    [...SEED_CATEGORIES, ...categories].forEach((cat) => {
      if (!cat.active) return;
      merged.set(cat.name.trim().toLowerCase(), cat);
    });
    const all = Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
    const group = getActiveDivisionGroup(divisionFilter);
    if (group === 'all') return all;
    return all.filter((cat) => {
      if (getCategoryDivision(cat) !== group) return false;
      const lower = cat.name.trim().toLowerCase();
      if (group === 'escort' && lower === 'escort') return false;
      if (group === 'dance' && lower === 'dance') return false;
      return true;
    });
  }, [categories, divisionFilter]);

  const cityLevelProfiles = useMemo(
    () =>
      profiles.filter((p) => {
        if (p.countrySlug !== countrySlug) return false;
        if (citySlug && p.citySlug !== citySlug) return false;
        return true;
      }),
    [profiles, countrySlug, citySlug]
  );

  const baseLocationProfiles = useMemo(() => {
    if (!areaSlug) return cityLevelProfiles;
    return cityLevelProfiles.filter((p) => matchesProfileArea(p, areaSlug, city?.name));
  }, [cityLevelProfiles, areaSlug, city?.name]);

  const filteredProfiles = useMemo(() => {
    const minNum = Number(extraFilters.minPrice);
    const maxNum = Number(extraFilters.maxPrice);
    const needle = extraFilters.nameQuery.trim().toLowerCase();
    return baseLocationProfiles.filter((p) => {
      if (
        divisionFilter !== 'all' &&
        !matchesCategoryOrDivision(p, divisionFilter)
      ) {
        return false;
      }
      if (
        serviceFilter &&
        !p.categories.some((c) => c.toLowerCase() === serviceFilter.toLowerCase())
      ) {
        return false;
      }
      if (extraFilters.verifiedOnly && !p.verified) return false;
      if (extraFilters.featuredOnly && !p.featured) return false;
      if (extraFilters.withReviewsOnly && p.reviewCount <= 0) return false;
      if (extraFilters.incallsOnly) {
        if (typeof p.incallsAvailable === 'boolean') {
          if (!p.incallsAvailable) return false;
        } else {
          const hay = `${p.headline} ${p.description} ${p.contactPreference}`.toLowerCase();
          if (!/(incall|studio|suite|apartment|salon|lounge)/.test(hay)) return false;
        }
      }
      if (extraFilters.outcallsOnly) {
        if (typeof p.outcallsAvailable === 'boolean') {
          if (!p.outcallsAvailable) return false;
        } else {
          const hay = `${p.headline} ${p.description} ${p.contactPreference}`.toLowerCase();
          if (!/(outcall|hotel|travel|resort|yacht)/.test(hay)) return false;
        }
      }
      if (
        extraFilters.availability !== 'all' &&
        p.availability !== extraFilters.availability
      ) {
        return false;
      }
      if (
        extraFilters.language &&
        !p.languages.some((l) => l.toLowerCase() === extraFilters.language.toLowerCase())
      ) {
        return false;
      }
      if (extraFilters.minRating > 0 && p.ratingAvg < extraFilters.minRating) return false;
      if (
        extraFilters.currency !== 'ALL' &&
        !p.hourlyRateLabel.toUpperCase().includes(extraFilters.currency)
      ) {
        return false;
      }
      const extracted = Number(p.hourlyRateLabel.replace(/[^0-9]/g, ''));
      if (
        extraFilters.minPrice.trim() &&
        !Number.isNaN(minNum) &&
        minNum > 0 &&
        extracted > 0 &&
        extracted < minNum
      ) {
        return false;
      }
      if (
        extraFilters.maxPrice.trim() &&
        !Number.isNaN(maxNum) &&
        maxNum > 0 &&
        extracted > 0 &&
        extracted > maxNum
      ) {
        return false;
      }
      if (needle) {
        const hay = `${p.displayName} ${p.headline} ${p.description}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [baseLocationProfiles, divisionFilter, serviceFilter, extraFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredProfiles.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedProfiles = useMemo(
    () => filteredProfiles.slice(startIdx, startIdx + PAGE_SIZE),
    [filteredProfiles, startIdx]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [countrySlug, citySlug, areaSlug, divisionFilter, serviceFilter, extraFilters]);

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    listingsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const matchingAgencies = useMemo(
    () =>
      agencies.filter((a) => {
        if (a.countrySlug !== countrySlug) return false;
        if (citySlug && a.citySlug !== citySlug) return false;
        return true;
      }),
    [agencies, countrySlug, citySlug]
  );

  const switchToLocation = (
    nextCountrySlug: string,
    nextCitySlug?: string,
    nextAreaSlug?: string
  ) => {
    if (!nextCountrySlug) {
      setSelectedLocation(null);
      navigate('/');
      return;
    }
    setSelectedLocation({
      countrySlug: nextCountrySlug,
      citySlug: nextCitySlug || undefined,
      areaSlug: nextCitySlug && nextAreaSlug ? nextAreaSlug : undefined,
    });
    const basePath = nextCitySlug
      ? `/country/${nextCountrySlug}/${nextCitySlug}`
      : `/country/${nextCountrySlug}`;
    const url = nextCitySlug && nextAreaSlug
      ? `${basePath}?area=${encodeURIComponent(nextAreaSlug)}`
      : basePath;
    navigate(url);
  };

  const handleSelectCountryFromBar = (nextCountrySlug: string) => {
    if (!nextCountrySlug) {
      setSelectedLocation(null);
      navigate('/');
      return;
    }
    // Preserve chosen Escort / Dancer / Spa division when switching country
    if (
      !(
        divisionFilter.startsWith('escort') ||
        divisionFilter.includes('Escorts') ||
        divisionFilter.startsWith('dance') ||
        divisionFilter === 'Dance' ||
        divisionFilter.startsWith('spa') ||
        divisionFilter === 'Spa'
      )
    ) {
      setDivisionFilter('escort:female');
    }
    switchToLocation(nextCountrySlug, '', '');
  };

  const handleSelectAreaFromBar = (
    nextCountrySlug: string,
    nextCitySlug: string,
    nextAreaSlug: string
  ) => {
    const targetCountry = nextCountrySlug || countrySlug;
    if (
      targetCountry === countrySlug &&
      nextCitySlug === citySlug
    ) {
      const next = new URLSearchParams(searchParams);
      if (nextAreaSlug) next.set('area', nextAreaSlug);
      else next.delete('area');
      setSearchParams(next);
      setSelectedLocation({
        countrySlug: targetCountry,
        citySlug: nextCitySlug || undefined,
        areaSlug: nextAreaSlug || undefined,
      });
      return;
    }
    switchToLocation(targetCountry, nextCitySlug, nextAreaSlug);
  };

  const handleClearSavedLocation = () => {
    setSelectedLocation(null);
    navigate('/');
  };

  if (!country) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-white">Destination Not Found</h1>
        <p className="mt-2 text-sm text-[#B3B3B3]">
          This destination is not currently active in the directory.
        </p>
        <button
          type="button"
          onClick={handleClearSavedLocation}
          className="mt-6 px-5 py-2.5 bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
        >
          View All Countries
        </button>
      </div>
    );
  }

  const verifiedCount = baseLocationProfiles.filter((p) => p.verified).length;
  const locationLabel =
    activeArea && city
      ? `${activeArea.name}, ${city.name}, ${country.name}`
      : city
      ? `${city.name}, ${country.name}`
      : country.name;

  const headingPrefix = (() => {
    switch (divisionFilter) {
      case 'escort':
        return 'Escorts';
      case 'escort:female':
      case 'Female Escorts':
        return 'Female Escorts';
      case 'escort:male':
      case 'Male Escorts':
        return 'Male Escorts';
      case 'escort:transgender':
      case 'Transgender Escorts':
        return 'Shemale Escorts';
      case 'dance:female':
        return 'Female Dancers';
      case 'dance:male':
        return 'Male Dancers';
      case 'dance:transgender':
        return 'Shemale Dancers';
      case 'dance':
      case 'Dance':
        return 'Dancers';
      case 'spa':
      case 'Spa':
        return 'Spa Services';
      case 'spa:female':
        return 'Female Spa Services';
      case 'spa:male':
        return 'Male Spa Services';
      case 'spa:transgender':
        return 'Shemale Spa Services';
      case 'individual':
        return 'Independent Specialists';
      case 'agency':
        return 'Agency Listings';
      default:
        return 'Escorts & Specialists';
    }
  })();

  const priceStats = useMemo(() => {
    const usdRates: Record<string, number> = {
      USD: 1,
      AED: 0.2723,
      QAR: 0.2747,
      SAR: 0.2666,
      JOD: 1.41,
      KWD: 3.25,
      BHD: 2.65,
      OMR: 2.6,
      EUR: 1.08,
      CHF: 1.13,
      GBP: 1.27,
      PLN: 0.244,
      RON: 0.217,
      GEL: 0.37,
      AZN: 0.588,
      ILS: 0.295,
      BSD: 1,
      KYD: 1.2,
      MYR: 0.23,
      CZK: 0.043,
      HUF: 0.0028,
      TRY: 0.029,
      IDR: 0.000063,
      PHP: 0.017,
      KRW: 0.00072,
      HKD: 0.128,
      VND: 0.000039,
      SEK: 0.095,
      NOK: 0.093,
      DKK: 0.145,
      RUB: 0.0103,
      UAH: 0.024,
      BRL: 0.175,
      COP: 0.00023,
      MXN: 0.05,
      MAD: 0.1,
      ZAR: 0.055,
      KES: 0.0077,
      JPY: 0.0067,
      AUD: 0.65,
      NZD: 0.59,
      CAD: 0.73,
      INR: 0.012,
      THB: 0.029,
      SGD: 0.74,
    };
    const parsed = baseLocationProfiles
      .map((p) => {
        const num = Number(p.hourlyRateLabel.replace(/[^0-9]/g, ''));
        if (!num || Number.isNaN(num)) return null;
        const upper = p.hourlyRateLabel.toUpperCase();
        let code = 'USD';
        if (upper.includes('AED')) code = 'AED';
        else if (upper.includes('QAR')) code = 'QAR';
        else if (upper.includes('SAR')) code = 'SAR';
        else if (upper.includes('JOD')) code = 'JOD';
        else if (upper.includes('KWD')) code = 'KWD';
        else if (upper.includes('BHD')) code = 'BHD';
        else if (upper.includes('OMR')) code = 'OMR';
        else if (upper.includes('PLN')) code = 'PLN';
        else if (upper.includes('RON')) code = 'RON';
        else if (upper.includes('GEL')) code = 'GEL';
        else if (upper.includes('AZN')) code = 'AZN';
        else if (upper.includes('ILS')) code = 'ILS';
        else if (upper.includes('BSD')) code = 'BSD';
        else if (upper.includes('KYD')) code = 'KYD';
        else if (upper.includes('MYR')) code = 'MYR';
        else if (upper.includes('CZK')) code = 'CZK';
        else if (upper.includes('HUF')) code = 'HUF';
        else if (upper.includes('TRY')) code = 'TRY';
        else if (upper.includes('IDR')) code = 'IDR';
        else if (upper.includes('PHP')) code = 'PHP';
        else if (upper.includes('KRW')) code = 'KRW';
        else if (upper.includes('HKD')) code = 'HKD';
        else if (upper.includes('VND')) code = 'VND';
        else if (upper.includes('SEK')) code = 'SEK';
        else if (upper.includes('NOK')) code = 'NOK';
        else if (upper.includes('DKK')) code = 'DKK';
        else if (upper.includes('RUB')) code = 'RUB';
        else if (upper.includes('UAH')) code = 'UAH';
        else if (upper.includes('BRL')) code = 'BRL';
        else if (upper.includes('COP')) code = 'COP';
        else if (upper.includes('MXN')) code = 'MXN';
        else if (upper.includes('MAD')) code = 'MAD';
        else if (upper.includes('ZAR')) code = 'ZAR';
        else if (upper.includes('KES')) code = 'KES';
        else if (upper.includes('NZD')) code = 'NZD';
        else if (upper.includes('CHF')) code = 'CHF';
        else if (upper.includes('GBP') || upper.includes('£')) code = 'GBP';
        else if (upper.includes('EUR') || upper.includes('€')) code = 'EUR';
        else if (upper.includes('JPY') || upper.includes('¥')) code = 'JPY';
        else if (upper.includes('AUD')) code = 'AUD';
        else if (upper.includes('CAD')) code = 'CAD';
        else if (upper.includes('INR') || upper.includes('₹')) code = 'INR';
        else if (upper.includes('THB')) code = 'THB';
        else if (upper.includes('SGD')) code = 'SGD';
        return { num, code };
      })
      .filter((x): x is { num: number; code: string } => x !== null);

    if (parsed.length === 0) return null;
    const dominantCode = parsed[0].code;
    const nums = parsed.filter((x) => x.code === dominantCode).map((x) => x.num);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const avg = Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
    const mult = usdRates[dominantCode] ?? 1;
    const fmt = (val: number) => `${val.toLocaleString('en-US')} ${dominantCode}`;
    const fmtUsd = (val: number) => `US$${Math.round(val * mult).toLocaleString('en-US')}`;
    return {
      minLabel: fmt(min),
      maxLabel: fmt(max),
      avgLabel: fmt(avg),
      rangeUsd: `${fmtUsd(min)} to ${fmtUsd(max)}`,
      avgUsd: fmtUsd(avg),
    };
  }, [baseLocationProfiles]);

  const nearbyCities = useMemo(
    () => countryCities.filter((c) => c.slug !== city?.slug),
    [countryCities, city]
  );

  const resetLocalFilters = () => {
    setDivisionFilter('escort:female');
    setServiceFilter('');
    setExtraFilters(DEFAULT_EXTRA_FILTERS);
    if (areaSlug) {
      handleSelectAreaFromBar(countrySlug, citySlug, '');
    }
  };

  return (
    <div className="bg-[#141414] text-[#F5F5F4] pb-16">
      {/* Unified Top Directory Filter Bar: Escort ▾ | Dancer ▾ | Country ▾ | Area ▾ | All Services ▾ | + | Search > */}
      <TopDirectoryBar
        division={divisionFilter}
        onChangeDivision={(div: DirectoryDivision) => setDivisionFilter(div)}
        countrySlug={countrySlug}
        citySlug={citySlug}
        areaSlug={areaSlug}
        onSelectCountry={handleSelectCountryFromBar}
        onSelectArea={handleSelectAreaFromBar}
        serviceFilter={serviceFilter}
        onChangeService={setServiceFilter}
        extraFilters={extraFilters}
        onChangeExtraFilters={setExtraFilters}
        onResetAll={resetLocalFilters}
        onSubmitSearch={() => {
          listingsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        globalPageLink={`/search?country=${encodeURIComponent(country.slug)}${
          city ? `&city=${encodeURIComponent(city.slug)}` : ''
        }${areaSlug ? `&area=${encodeURIComponent(areaSlug)}` : ''}`}
      />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Heading + Right Utility ("What's new? | Subscribe") */}
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-white flex items-center gap-2.5 flex-wrap">
              <span>{COUNTRY_FLAGS[country.code] || '🌍'}</span>
              <span>
                {headingPrefix} in {locationLabel}
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-3.5 md:border-l md:border-[#3A3A3A] md:pl-5 shrink-0">
              <Link
                to={`/search?sort=newest&country=${encodeURIComponent(country.slug)}${
                  city ? `&city=${encodeURIComponent(city.slug)}` : ''
                }`}
                className="text-base font-normal text-[#F2B705] hover:underline whitespace-nowrap"
              >
                What&apos;s new?
              </Link>

              <button
                type="button"
                onClick={() => setSubscribeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Newspaper className="w-3.5 h-3.5" />
                <span>{isSubscribed ? 'Subscribed' : 'Subscribe'}</span>
              </button>
            </div>
          </div>

          {/* City & Neighborhood Quick Area Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleClearSavedLocation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1E1E1E] border border-[#383838] hover:border-[#F2B705] rounded text-xs font-medium text-[#F2B705] cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>All Countries</span>
            </button>

            {countryCities.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectAreaFromBar(country.slug, '', '')}
                  className={`px-2.5 py-1 rounded border text-xs transition-colors cursor-pointer ${
                    !citySlug
                      ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                      : 'bg-[#1E1E1E] text-[#D4D4D4] border-[#333333] hover:border-[#F2B705]'
                  }`}
                >
                  All {country.name} Areas
                </button>
                {countryCities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectAreaFromBar(country.slug, c.slug, '')}
                    className={`px-2.5 py-1 rounded border text-xs transition-colors cursor-pointer ${
                      citySlug === c.slug && !areaSlug
                        ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                        : citySlug === c.slug
                        ? 'bg-[#2C2512] text-[#F2B705] border-[#F2B705]'
                        : 'bg-[#1E1E1E] text-[#D4D4D4] border-[#333333] hover:border-[#F2B705]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Neighborhood District Chips inside Selected City (e.g., Dubai Marina, JBR, Downtown Dubai) */}
          {city && cityAreas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] uppercase tracking-wider text-[#9E9E9E] mr-1">
                {city.name} Areas:
              </span>
              <button
                type="button"
                onClick={() => handleSelectAreaFromBar(country.slug, city.slug, '')}
                className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                  !areaSlug
                    ? 'bg-[#E5A910] text-[#141414] font-semibold'
                    : 'bg-[#222222] text-[#D4D4D4] border border-[#383838] hover:border-[#F2B705]'
                }`}
              >
                All Areas
              </button>
              {cityAreas.map((area) => (
                <button
                  key={area.slug}
                  type="button"
                  onClick={() => handleSelectAreaFromBar(country.slug, city.slug, area.slug)}
                  className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                    areaSlug === area.slug
                      ? 'bg-[#E5A910] text-[#141414] font-semibold'
                      : 'bg-[#222222] text-[#D4D4D4] border border-[#383838] hover:border-[#F2B705]'
                  }`}
                >
                  {area.name}
                </button>
              ))}
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#D4D4D4] leading-relaxed max-w-6xl">
            We have{' '}
            <span className="font-semibold text-white">{baseLocationProfiles.length}</span>{' '}
            {activeArea ? activeArea.name : city ? city.name : country.name} listings on
            SereneSpace, {verifiedCount} profiles have verified photos. The most popular services
            offered are:{' '}
            {sortedCategories.slice(0, 10).map((cat, idx, arr) => (
              <React.Fragment key={cat.id}>
                <button
                  type="button"
                  onClick={() =>
                    setServiceFilter((prev) => (prev === cat.name ? '' : cat.name))
                  }
                  className={`hover:underline cursor-pointer ${
                    serviceFilter === cat.name
                      ? 'text-white font-semibold underline'
                      : 'text-[#F2B705]'
                  }`}
                >
                  {cat.name}
                </button>
                {idx < arr.length - 1 && ', '}
              </React.Fragment>
            ))}
            .{' '}
            {priceStats && (
              <>
                Prices range from {priceStats.minLabel} to {priceStats.maxLabel}{' '}
                <span className="text-[#9E9E9E]">({priceStats.rangeUsd})</span>, the average cost
                advertised is {priceStats.avgLabel}{' '}
                <span className="text-[#9E9E9E]">({priceStats.avgUsd})</span>.{' '}
              </>
            )}
            {nearbyCities.length > 0 && (
              <>
                We also have listings nearby in{' '}
                {nearbyCities.map((c, idx) => (
                  <React.Fragment key={c.id}>
                    <Link
                      to={`/country/${country.slug}/${c.slug}`}
                      onClick={() =>
                        setSelectedLocation({ countrySlug: country.slug, citySlug: c.slug })
                      }
                      className="text-[#F2B705] hover:underline"
                    >
                      {c.name}
                    </Link>
                    {idx < nearbyCities.length - 1 && ', '}
                  </React.Fragment>
                ))}
                .
              </>
            )}
            {city && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={() => switchToLocation(country.slug)}
                  className="text-[#F2B705] hover:underline cursor-pointer"
                >
                  View all cities in {country.name}
                </button>
                .
              </>
            )}
          </p>
        </div>

        {/* Horizontal Listings Stack */}
        <div ref={listingsTopRef} className="scroll-mt-4">
          {filteredProfiles.length === 0 ? (
            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-10 text-center space-y-4">
              <p className="text-sm text-[#D4D4D4]">
                {baseLocationProfiles.length === 0
                  ? `No listings published directly in ${locationLabel} yet.`
                  : 'No listings match the selected category, area, or service filter in this destination.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(baseLocationProfiles.length > 0 || areaSlug || divisionFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={resetLocalFilters}
                    className="px-4 py-2 bg-[#F2B705] text-[#141414] rounded text-xs font-semibold cursor-pointer"
                  >
                    {areaSlug && city
                      ? `Show All Areas in ${city.name}`
                      : 'Reset Filters'}
                  </button>
                )}
                {divisionFilter !== 'all' && baseLocationProfiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDivisionFilter('all')}
                    className="px-4 py-2 border border-[#F2B705] text-[#F2B705] hover:bg-[#F2B705] hover:text-[#141414] rounded text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Show All Profiles
                  </button>
                )}
                <Link
                  to="/add-profile"
                  className="px-4 py-2 bg-[#262626] border border-[#404040] hover:border-[#F2B705] text-white rounded text-xs font-semibold"
                >
                  List Your Profile in {city ? city.name : country.name}
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedProfiles.map((p) => (
                <HorizontalListingCard key={p.id} profile={p} />
              ))}

              <div className="pt-5 border-t border-[#2E2E2E] flex flex-wrap items-center justify-between gap-4">
                <nav
                  aria-label="Listings pagination"
                  className="inline-flex items-stretch rounded overflow-hidden border border-[#3E3E3E] bg-[#262626]"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => handlePageChange(safePage - 1)}
                    className={`px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                      safePage <= 1
                        ? 'text-[#666666] bg-[#222222] cursor-not-allowed'
                        : 'text-[#F2B705] bg-[#2B2B2B] hover:bg-[#383838] cursor-pointer'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <span className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4A4A4A] border-x border-[#3E3E3E] font-mono-tabular inline-flex items-center">
                    {safePage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => handlePageChange(safePage + 1)}
                    className={`px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                      safePage >= totalPages
                        ? 'text-[#666666] bg-[#222222] cursor-not-allowed'
                        : 'text-[#F2B705] bg-[#2B2B2B] hover:bg-[#383838] cursor-pointer'
                    }`}
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </nav>

                <span className="text-xs text-[#9E9E9E]">
                  Showing {startIdx + 1}&ndash;
                  {Math.min(startIdx + PAGE_SIZE, filteredProfiles.length)} of{' '}
                  {filteredProfiles.length} listings ({PAGE_SIZE} per page)
                </span>
              </div>
            </div>
          )}
        </div>

        {matchingAgencies.length > 0 && (
          <div className="pt-8 border-t border-[#2B2B2B]">
            <h2 className="font-display text-2xl font-semibold text-white mb-5">
              Partner Agencies in {city ? city.name : country.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matchingAgencies.map((ag) => (
                <Link
                  key={ag.id}
                  to={`/agency/${ag.slug}`}
                  className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-5 hover:border-[#F2B705] transition-colors"
                >
                  <h3 className="font-display text-2xl font-semibold text-white">{ag.name}</h3>
                  <p className="mt-1.5 text-sm text-[#B3B3B3] line-clamp-2">{ag.description}</p>
                  <p className="mt-3 text-xs text-[#F2B705]">
                    Languages: {ag.languages.join(', ')} &middot; Roster: {ag.rosterCount}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <SubscribeModal
        open={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
        locationKey={locationKey}
        locationLabel={locationLabel}
        onSubscribedChange={setIsSubscribed}
      />
    </div>
  );
}
