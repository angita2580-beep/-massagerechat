import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HorizontalListingCard } from '../components/HorizontalListingCard';
import { ProfileCard } from '../components/ProfileCard';
import { SearchBar } from '../components/SearchBar';
import { SEED_CATEGORIES } from '../data/catalogSeed';
import { getAreasForCity, matchesProfileArea } from '../data/cityAreas';
import { getCategoryDivision, getCreatedTimestampMs, matchesCategoryOrDivision } from '../lib/filters';
import type { AvailabilityStatus, CategoryItem } from '../types/directory';

const SEARCH_PAGE_SIZE = 37;

export function SearchPage() {
  const { profiles, countries, cities, categories } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [currentPage, setCurrentPage] = useState(1);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const q = searchParams.get('q') ?? '';
  const countrySlug = searchParams.get('country') ?? '';
  const citySlug = searchParams.get('city') ?? '';
  const areaSlug = searchParams.get('area') ?? '';
  const accountType = (searchParams.get('type') ?? 'all') as 'all' | 'individual' | 'agency';
  const category = searchParams.get('category') ?? '';
  const verifiedOnly = searchParams.get('verified') === 'true';
  const language = searchParams.get('lang') ?? '';
  const minRating = Number(searchParams.get('rating') ?? '0');
  const availability = (searchParams.get('avail') ?? 'all') as 'all' | AvailabilityStatus;
  const currencyFilter = searchParams.get('currency') ?? 'ALL';
  const maxPrice = Number(searchParams.get('maxPrice') ?? '0');
  const sortBy = (searchParams.get('sort') ?? 'popular') as 'popular' | 'newest' | 'rating';

  useEffect(() => {
    document.title = 'Search Verified Directory — SereneSpace';
  }, []);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === '0' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key === 'country') {
      next.delete('city');
      next.delete('area');
    }
    if (key === 'city') {
      next.delete('area');
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const availableCities = useMemo(() => {
    if (!countrySlug) return cities;
    return cities.filter((c) => c.countrySlug === countrySlug);
  }, [cities, countrySlug]);

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    profiles.forEach((p) => p.languages.forEach((l) => set.add(l)));
    return Array.from(set).sort();
  }, [profiles]);

  const sortedCategories = useMemo(() => {
    const merged = new Map<string, CategoryItem>();
    [...SEED_CATEGORIES, ...categories].forEach((cat) => {
      if (!cat.active) return;
      merged.set(cat.name.trim().toLowerCase(), cat);
    });
    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [categories]);

  const groupedCategories = useMemo(() => {
    return {
      escort: sortedCategories.filter(
        (c) => getCategoryDivision(c) === 'escort' && c.name.toLowerCase() !== 'escort'
      ),
      dance: sortedCategories.filter(
        (c) => getCategoryDivision(c) === 'dance' && c.name.toLowerCase() !== 'dance'
      ),
      spa: sortedCategories.filter((c) => getCategoryDivision(c) === 'spa'),
    };
  }, [sortedCategories]);

  const filteredProfiles = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = profiles.filter((p) => {
      if (countrySlug && p.countrySlug !== countrySlug) return false;
      if (citySlug && p.citySlug !== citySlug) return false;
      if (areaSlug && !matchesProfileArea(p, areaSlug)) return false;
      if (accountType !== 'all' && p.accountType !== accountType) return false;
      if (category && !matchesCategoryOrDivision(p, category)) {
        return false;
      }
      if (verifiedOnly && !p.verified) return false;
      if (language && !p.languages.some((l) => l.toLowerCase() === language.toLowerCase())) {
        return false;
      }
      if (minRating > 0 && p.ratingAvg < minRating) return false;
      if (availability !== 'all' && p.availability !== availability) return false;
      if (
        currencyFilter &&
        currencyFilter !== 'ALL' &&
        !p.hourlyRateLabel.toUpperCase().includes(currencyFilter.toUpperCase())
      ) {
        return false;
      }
      if (maxPrice > 0) {
        const extracted = Number(p.hourlyRateLabel.replace(/[^0-9]/g, ''));
        if (extracted > 0 && extracted > maxPrice) return false;
      }
      if (needle) {
        const hay = `${p.displayName} ${p.headline} ${p.cityName} ${p.countryName} ${p.categories.join(' ')} ${p.languages.join(' ')}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount;
      if (sortBy === 'newest') {
        return (
          getCreatedTimestampMs(b) - getCreatedTimestampMs(a) ||
          b.id.localeCompare(a.id)
        );
      }
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.viewCount - a.viewCount;
    });
  }, [
    profiles,
    q,
    countrySlug,
    citySlug,
    areaSlug,
    accountType,
    category,
    verifiedOnly,
    language,
    minRating,
    availability,
    currencyFilter,
    maxPrice,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProfiles.length / SEARCH_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * SEARCH_PAGE_SIZE;
  const paginatedProfiles = useMemo(
    () => filteredProfiles.slice(startIdx, startIdx + SEARCH_PAGE_SIZE),
    [filteredProfiles, startIdx]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [q, countrySlug, citySlug, accountType, category, verifiedOnly, language, minRating, availability, sortBy]);

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const inputClass =
    'w-full h-10 px-3 bg-[#262626] border border-[#3A3A3A] text-white rounded text-sm focus:outline-none focus:border-[#F2B705]';

  const FilterControls = () => (
    <div className="space-y-5">
      <div>
        <label htmlFor="filter-country" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
          Country
        </label>
        <select
          id="filter-country"
          value={countrySlug}
          onChange={(e) => updateParam('country', e.target.value)}
          className={inputClass}
        >
          <option value="">All Countries</option>
          {countries.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-city" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
          City
        </label>
        <select
          id="filter-city"
          value={citySlug}
          onChange={(e) => updateParam('city', e.target.value)}
          className={inputClass}
        >
          <option value="">All Cities</option>
          {availableCities.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {citySlug && (
        <div>
          <label htmlFor="filter-area" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
            Area / District
          </label>
          <select
            id="filter-area"
            value={areaSlug}
            onChange={(e) => updateParam('area', e.target.value)}
            className={inputClass}
          >
            <option value="">All Areas</option>
            {getAreasForCity(citySlug).map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className="block text-xs font-medium text-[#D4D4D4] mb-1.5">Listing Type</span>
        <div className="grid grid-cols-3 border border-[#3A3A3A] bg-[#262626] rounded p-1 gap-1">
          {(['all', 'individual', 'agency'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => updateParam('type', t)}
              className={`py-1.5 text-xs font-medium capitalize rounded transition-colors cursor-pointer ${
                accountType === t
                  ? 'bg-[#F2B705] text-[#141414] font-semibold'
                  : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              {t === 'all' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="filter-category" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
          Category / Division
        </label>
        <select
          id="filter-category"
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
          className={inputClass}
        >
          <option value="">All Categories</option>
          <optgroup label="Divisions">
            <option value="escort">Escort (All)</option>
            <option value="escort:female">Escort Girl (Female)</option>
            <option value="escort:male">Escort Male</option>
            <option value="escort:transgender">Escort Shemale</option>
            <option value="dance:female">Female dancer</option>
            <option value="dance:male">Male dancer</option>
            <option value="dance:transgender">Shemale dancer</option>
            <option value="dance">Dancers (All)</option>
            <option value="spa">Spa service (All)</option>
            <option value="spa:female">Female spa</option>
            <option value="spa:male">Male spa</option>
            <option value="spa:transgender">Shemale spa</option>
          </optgroup>
          <optgroup label="Escort Services">
            {groupedCategories.escort.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Dance Styles">
            {groupedCategories.dance.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Spa &amp; Massage Services">
            {groupedCategories.spa.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div>
        <label htmlFor="filter-language" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
          Language Spoken
        </label>
        <select
          id="filter-language"
          value={language}
          onChange={(e) => updateParam('lang', e.target.value)}
          className={inputClass}
        >
          <option value="">Any Language</option>
          {allLanguages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-availability"
          className="block text-xs font-medium text-[#D4D4D4] mb-1.5"
        >
          Availability
        </label>
        <select
          id="filter-availability"
          value={availability}
          onChange={(e) => updateParam('avail', e.target.value)}
          className={inputClass}
        >
          <option value="all">Any Availability</option>
          <option value="available_now">Available Today</option>
          <option value="by_appointment">By Appointment</option>
          <option value="traveling">Traveling</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-rating" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
          Minimum Rating
        </label>
        <select
          id="filter-rating"
          value={String(minRating)}
          onChange={(e) => updateParam('rating', e.target.value)}
          className={inputClass}
        >
          <option value="0">Any Rating</option>
          <option value="4">4.0+ Stars</option>
          <option value="4.5">4.5+ Stars</option>
          <option value="4.8">4.8+ Stars</option>
        </select>
      </div>

      <label className="flex items-center gap-2.5 pt-1 cursor-pointer text-sm text-white">
        <input
          type="checkbox"
          checked={verifiedOnly}
          onChange={(e) => updateParam('verified', e.target.checked ? 'true' : 'false')}
          className="w-4 h-4 accent-[#F2B705]"
        />
        <span>Verified profiles only</span>
      </label>

      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full py-2.5 text-xs font-medium border border-[#3A3A3A] rounded text-[#D4D4D4] hover:text-[#F2B705] hover:border-[#F2B705] transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-8 border-b border-[#2B2B2B]">
        <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1.5">
          International Directory
        </p>
        <h1 className="font-display text-4xl font-semibold text-white">
          Search Verified Profiles
        </h1>
        <div className="mt-6">
          <SearchBar
            compact
            initialQuery={q}
            initialCountry={countrySlug}
            initialCategory={category}
            initialType={accountType}
            onSearchSubmit={({ q: nextQ, country, city, category: nextCat, type }) => {
              const next = new URLSearchParams(searchParams);
              if (nextQ.trim()) next.set('q', nextQ.trim());
              else next.delete('q');
              if (country) next.set('country', country);
              else next.delete('country');
              if (city) next.set('city', city);
              else next.delete('city');
              if (nextCat) next.set('category', nextCat);
              else next.delete('category');
              if (type && type !== 'all') next.set('type', type);
              else next.delete('type');
              setSearchParams(next);
            }}
          />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6 sticky top-24">
            <h2 className="text-sm font-semibold text-white pb-3 mb-5 border-b border-[#2E2E2E]">
              Refine Directory
            </h2>
            <FilterControls />
          </div>
        </aside>

        <div ref={resultsTopRef} className="lg:col-span-9 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
            <p className="text-sm text-[#B3B3B3]">
              Showing{' '}
              <span className="font-mono-tabular font-semibold text-[#F2B705]">
                {filteredProfiles.length}
              </span>{' '}
              {filteredProfiles.length === 1 ? 'listing' : 'listings'}
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 border border-[#3A3A3A] bg-[#1E1E1E] text-white rounded text-xs font-medium"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#F2B705]" />
                Filters
              </button>

              <label htmlFor="sort-select" className="sr-only">
                Sort profiles
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="h-9 px-3 bg-[#1E1E1E] border border-[#3A3A3A] rounded text-xs font-medium text-white focus:outline-none focus:border-[#F2B705]"
              >
                <option value="popular">Sort: Popular &amp; Featured</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="newest">Sort: Newest Added</option>
              </select>

              <div className="inline-flex items-center p-0.5 bg-[#1E1E1E] border border-[#3A3A3A] rounded">
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded cursor-pointer transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#F2B705] text-[#141414]'
                      : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#F2B705] text-[#141414]'
                      : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {filteredProfiles.length === 0 ? (
            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-12 text-center">
              <h2 className="font-display text-2xl font-semibold text-white">
                No matching listings found
              </h2>
              <p className="mt-2 text-sm text-[#B3B3B3] max-w-md mx-auto">
                Try broadening your destination, category, language, or rating criteria to explore more verified specialists.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-6 px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-xs font-semibold cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {viewMode === 'list' ? (
                <div className="space-y-4">
                  {paginatedProfiles.map((profile) => (
                    <HorizontalListingCard key={profile.id} profile={profile} />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {paginatedProfiles.map((profile) => (
                    <ProfileCard key={profile.id} profile={profile} />
                  ))}
                </div>
              )}

              <div className="pt-5 border-t border-[#2E2E2E] flex flex-wrap items-center justify-between gap-4">
                <nav
                  aria-label="Search results pagination"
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
                  Showing {startIdx + 1}&ndash;{Math.min(startIdx + SEARCH_PAGE_SIZE, filteredProfiles.length)} of{' '}
                  {filteredProfiles.length} ({SEARCH_PAGE_SIZE} per page)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 lg:hidden flex justify-end">
          <div className="bg-[#1E1E1E] border-l border-[#2E2E2E] w-full max-w-xs h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#2E2E2E]">
              <h2 className="text-sm font-semibold text-white">Refine Results</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 inline-flex items-center justify-center border border-[#3A3A3A] text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <FilterControls />
          </div>
        </div>
      )}
    </div>
  );
}
