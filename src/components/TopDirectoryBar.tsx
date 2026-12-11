import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { COUNTRY_FLAGS, SEED_CATEGORIES } from '../data/catalogSeed';
import { findAreaOption, getAreasForCity } from '../data/cityAreas';
import { type DirectoryDivision, useApp } from '../context/AppContext';
import { getActiveDivisionGroup, getCategoryDivision, getDivisionDisplayLabel } from '../lib/filters';
import type { AvailabilityStatus, CategoryItem } from '../types/directory';

export interface TopBarExtraFilters {
  verifiedOnly: boolean;
  incallsOnly: boolean;
  outcallsOnly: boolean;
  featuredOnly: boolean;
  withReviewsOnly: boolean;
  nameQuery: string;
  minPrice: string;
  maxPrice: string;
  currency: string;
  minRating: number;
  availability: 'all' | AvailabilityStatus;
  language: string;
}

export const DEFAULT_EXTRA_FILTERS: TopBarExtraFilters = {
  verifiedOnly: false,
  incallsOnly: false,
  outcallsOnly: false,
  featuredOnly: false,
  withReviewsOnly: false,
  nameQuery: '',
  minPrice: '',
  maxPrice: '',
  currency: 'ALL',
  minRating: 0,
  availability: 'all',
  language: '',
};

interface TopDirectoryBarProps {
  division: DirectoryDivision;
  onChangeDivision: (div: DirectoryDivision) => void;
  countrySlug: string;
  citySlug: string;
  areaSlug: string;
  onSelectCountry: (countrySlug: string) => void;
  onSelectArea: (countrySlug: string, citySlug: string, areaSlug: string) => void;
  serviceFilter: string;
  onChangeService: (service: string) => void;
  extraFilters: TopBarExtraFilters;
  onChangeExtraFilters: (next: TopBarExtraFilters) => void;
  onResetAll: () => void;
  onSubmitSearch: (override?: {
    countrySlug?: string;
    citySlug?: string;
    areaSlug?: string;
    division?: DirectoryDivision;
  }) => void;
  globalPageLink?: string;
}

const ESCORT_SUB_OPTIONS: { id: DirectoryDivision; label: string; hint: string }[] = [
  { id: 'escort:female', label: 'Female escorts', hint: 'Escort Girl' },
  { id: 'escort:male', label: 'Male escorts', hint: 'Escort Male' },
  { id: 'escort:transgender', label: 'Shemale escorts', hint: 'Transgender' },
];

const DANCER_SUB_OPTIONS: { id: DirectoryDivision; label: string; hint: string }[] = [
  { id: 'dance:female', label: 'Female dancer', hint: 'Female dancers' },
  { id: 'dance:male', label: 'Male dancer', hint: 'Male dancers' },
  { id: 'dance:transgender', label: 'Shemale dancer', hint: 'Transgender dancers' },
];

const SPA_SUB_OPTIONS: { id: DirectoryDivision; label: string }[] = [
  { id: 'spa:female', label: 'Female' },
  { id: 'spa:male', label: 'Male' },
  { id: 'spa:transgender', label: 'Shemale' },
];

export function TopDirectoryBar({
  division,
  onChangeDivision,
  countrySlug,
  citySlug,
  areaSlug,
  onSelectCountry,
  onSelectArea,
  serviceFilter,
  onChangeService,
  extraFilters,
  onChangeExtraFilters,
  onResetAll,
  onSubmitSearch,
  globalPageLink = '/search',
}: TopDirectoryBarProps) {
  const { countries, cities, categories, profiles } = useApp();

  const [escortMenuOpen, setEscortMenuOpen] = useState(false);
  const [dancerMenuOpen, setDancerMenuOpen] = useState(false);
  const [spaMenuOpen, setSpaMenuOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [areaMenuOpen, setAreaMenuOpen] = useState(false);
  const [serviceMenuOpen, setServiceMenuOpen] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [areaQuery, setAreaQuery] = useState('');
  const [serviceQuery, setServiceQuery] = useState('');

  const [showAdvancedModal, setShowAdvancedModal] = useState(false);
  const [modalCountrySlug, setModalCountrySlug] = useState(countrySlug);
  const [modalCitySlug, setModalCitySlug] = useState(citySlug);
  const [modalAreaSlug, setModalAreaSlug] = useState(areaSlug);

  const escortRef = useRef<HTMLDivElement>(null);
  const dancerRef = useRef<HTMLDivElement>(null);
  const spaRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<HTMLDivElement>(null);
  const citySearchRef = useRef<HTMLInputElement>(null);
  const areaSearchRef = useRef<HTMLInputElement>(null);
  const serviceSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setModalCountrySlug(countrySlug);
    setModalCitySlug(citySlug);
    setModalAreaSlug(areaSlug);
  }, [countrySlug, citySlug, areaSlug]);

  const closeAllDropdowns = () => {
    setEscortMenuOpen(false);
    setDancerMenuOpen(false);
    setSpaMenuOpen(false);
    setCityMenuOpen(false);
    setAreaMenuOpen(false);
    setServiceMenuOpen(false);
    setCityQuery('');
    setAreaQuery('');
    setServiceQuery('');
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (escortRef.current && !escortRef.current.contains(target)) {
        setEscortMenuOpen(false);
      }
      if (dancerRef.current && !dancerRef.current.contains(target)) {
        setDancerMenuOpen(false);
      }
      if (spaRef.current && !spaRef.current.contains(target)) {
        setSpaMenuOpen(false);
      }
      if (cityRef.current && !cityRef.current.contains(target)) {
        setCityMenuOpen(false);
        setCityQuery('');
      }
      if (areaRef.current && !areaRef.current.contains(target)) {
        setAreaMenuOpen(false);
        setAreaQuery('');
      }
      if (serviceRef.current && !serviceRef.current.contains(target)) {
        setServiceMenuOpen(false);
        setServiceQuery('');
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        setShowAdvancedModal(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (cityMenuOpen) setTimeout(() => citySearchRef.current?.focus(), 0);
  }, [cityMenuOpen]);
  useEffect(() => {
    if (areaMenuOpen) setTimeout(() => areaSearchRef.current?.focus(), 0);
  }, [areaMenuOpen]);
  useEffect(() => {
    if (serviceMenuOpen) setTimeout(() => serviceSearchRef.current?.focus(), 0);
  }, [serviceMenuOpen]);

  const activeCountries = useMemo(
    () =>
      countries
        .filter((c) => c.active)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name)),
    [countries]
  );

  const selectedCountry = useMemo(
    () => countries.find((c) => c.slug === countrySlug),
    [countries, countrySlug]
  );

  const activeCities = useMemo(() => {
    const base = cities.filter((c) => c.active);
    if (countrySlug) {
      return base
        .filter((c) => c.countrySlug === countrySlug)
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    const popular = base.filter((c) => c.popular);
    return (popular.length > 0 ? popular : base).slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [cities, countrySlug]);

  const filteredCities = useMemo(() => {
    const active = cities.filter((c) => c.active);
    const q = cityQuery.trim().toLowerCase();
    const sorted = active.slice().sort((a, b) => {
      if (countrySlug) {
        const aInCountry = a.countrySlug === countrySlug ? 0 : 1;
        const bInCountry = b.countrySlug === countrySlug ? 0 : 1;
        if (aInCountry !== bInCountry) return aInCountry - bInCountry;
      }
      return a.name.localeCompare(b.name);
    });
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q)
    );
  }, [cities, countrySlug, cityQuery]);

  const areaMenuEntries = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    const pool = countrySlug
      ? activeCities
      : cities.filter((c) => c.active).sort((a, b) => a.name.localeCompare(b.name));
    return pool
      .map((cityItem) => {
        const allAreas = getAreasForCity(cityItem.slug, cityItem.name);
        if (!q) {
          return { cityItem, areas: allAreas, cityMatched: true };
        }
        const cityMatched =
          cityItem.name.toLowerCase().includes(q) ||
          cityItem.countryName.toLowerCase().includes(q);
        const matchingAreas = cityMatched
          ? allAreas
          : allAreas.filter((a) => a.name.toLowerCase().includes(q));
        if (!cityMatched && matchingAreas.length === 0) return null;
        return { cityItem, areas: matchingAreas, cityMatched };
      })
      .filter(
        (x): x is { cityItem: (typeof pool)[number]; areas: ReturnType<typeof getAreasForCity>; cityMatched: boolean } =>
          x !== null
      );
  }, [activeCities, cities, countrySlug, areaQuery]);

  const activeDivisionGroup = getActiveDivisionGroup(division);

  const handleDivisionSelect = (nextDiv: DirectoryDivision) => {
    onChangeDivision(nextDiv);
    const nextGroup = getActiveDivisionGroup(nextDiv);
    if (serviceFilter && nextGroup !== 'all' && getCategoryDivision(serviceFilter) !== nextGroup) {
      onChangeService('');
    }
  };

  const sortedCategories = useMemo(() => {
    const merged = new Map<string, CategoryItem>();
    [...SEED_CATEGORIES, ...categories].forEach((cat) => {
      if (!cat.active) return;
      merged.set(cat.name.trim().toLowerCase(), cat);
    });
    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [categories]);

  const divisionScopedCategories = useMemo(() => {
    if (activeDivisionGroup === 'all') {
      return sortedCategories;
    }
    return sortedCategories.filter((cat) => {
      const catDiv = getCategoryDivision(cat);
      if (catDiv !== activeDivisionGroup) return false;
      const lowerName = cat.name.trim().toLowerCase();
      if (activeDivisionGroup === 'escort' && lowerName === 'escort') return false;
      if (activeDivisionGroup === 'dance' && lowerName === 'dance') return false;
      return true;
    });
  }, [sortedCategories, activeDivisionGroup]);

  const filteredServiceOptions = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return divisionScopedCategories;
    return divisionScopedCategories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [divisionScopedCategories, serviceQuery]);

  const serviceMenuMeta = useMemo(() => {
    if (activeDivisionGroup === 'spa') {
      return {
        headerLabel: 'Spa & Massage Services',
        allOptionLabel: 'All Spa Services',
        searchPlaceholder: 'Search spa & massage...',
      };
    }
    if (activeDivisionGroup === 'dance') {
      return {
        headerLabel: 'Dance Styles & Performances',
        allOptionLabel: 'All Dance Styles',
        searchPlaceholder: 'Search dance style...',
      };
    }
    if (activeDivisionGroup === 'escort') {
      return {
        headerLabel: 'Escort & Companionship Services',
        allOptionLabel: 'All Escort Services',
        searchPlaceholder: 'Search escort service...',
      };
    }
    return {
      headerLabel: 'All Directory Services',
      allOptionLabel: 'All Services',
      searchPlaceholder: 'Type a service...',
    };
  }, [activeDivisionGroup]);

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    profiles.forEach((p) => p.languages.forEach((l) => set.add(l)));
    return Array.from(set).sort();
  }, [profiles]);

  const isEscortActive =
    division === 'escort' ||
    division === 'escort:female' ||
    division === 'escort:male' ||
    division === 'escort:transgender' ||
    division === 'Female Escorts' ||
    division === 'Male Escorts' ||
    division === 'Transgender Escorts';

  const isDancerActive =
    division === 'dance' ||
    division === 'dance:female' ||
    division === 'dance:male' ||
    division === 'dance:transgender' ||
    division === 'Dance';

  const isSpaActive =
    division === 'spa' ||
    division === 'spa:female' ||
    division === 'spa:male' ||
    division === 'spa:transgender' ||
    division === 'Spa';

  const escortButtonText =
    division === 'escort:male' || division === 'Male Escorts'
      ? 'Male escorts'
      : division === 'escort:transgender' || division === 'Transgender Escorts'
      ? 'Shemale escorts'
      : 'Female escorts';

  const dancerButtonText =
    division === 'dance:male'
      ? 'Male dancer'
      : division === 'dance:transgender'
      ? 'Shemale dancer'
      : 'Female dancer';

  const selectedCityObj = useMemo(
    () => cities.find((c) => c.slug === citySlug),
    [cities, citySlug]
  );
  const selectedAreaObj = useMemo(
    () => (citySlug && areaSlug ? findAreaOption(citySlug, areaSlug, selectedCityObj?.name) : undefined),
    [citySlug, areaSlug, selectedCityObj]
  );

  const selectedCityAreas = useMemo(() => {
    if (!selectedCityObj) return [];
    const allAreas = getAreasForCity(selectedCityObj.slug, selectedCityObj.name);
    const q = areaQuery.trim().toLowerCase();
    if (!q) return allAreas;
    return allAreas.filter((a) => a.name.toLowerCase().includes(q));
  }, [selectedCityObj, areaQuery]);

  const cityButtonLabel = selectedCityObj
    ? selectedCityObj.name
    : selectedCountry
    ? 'All Cities'
    : 'City';

  const areaButtonLabel = selectedAreaObj ? selectedAreaObj.name : 'All Areas';

  const hasActiveExtraFilters =
    extraFilters.verifiedOnly ||
    extraFilters.incallsOnly ||
    extraFilters.outcallsOnly ||
    extraFilters.featuredOnly ||
    extraFilters.withReviewsOnly ||
    Boolean(extraFilters.nameQuery.trim()) ||
    Boolean(extraFilters.minPrice.trim()) ||
    Boolean(extraFilters.maxPrice.trim()) ||
    extraFilters.currency !== 'ALL' ||
    extraFilters.minRating > 0 ||
    extraFilters.availability !== 'all' ||
    Boolean(extraFilters.language);

  const modalCities = useMemo(
    () =>
      modalCountrySlug
        ? cities.filter((c) => c.active && c.countrySlug === modalCountrySlug)
        : cities.filter((c) => c.active),
    [cities, modalCountrySlug]
  );
  const modalAreas = useMemo(
    () => (modalCitySlug ? getAreasForCity(modalCitySlug) : []),
    [modalCitySlug]
  );

  return (
    <>
      <div className="bg-[#1C1C1C] border-b border-[#2C2C2C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              closeAllDropdowns();
              onSubmitSearch();
            }}
            className="flex flex-wrap items-center gap-2"
          >
            {/* 1. Unified Dark Dropdown Button (Female escorts ▾) */}
            <div ref={escortRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={escortMenuOpen}
                aria-label="Escort category: Female escorts, Male escorts, Shemale escorts"
                onClick={() => {
                  const next = !escortMenuOpen;
                  closeAllDropdowns();
                  setEscortMenuOpen(next);
                }}
                className={`h-9 px-3.5 rounded-[4px] border text-xs sm:text-[13px] font-normal whitespace-nowrap inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  escortMenuOpen
                    ? 'bg-[#333333] border-[#6E6E6E] text-white'
                    : isEscortActive
                    ? 'bg-[#2B2B2B] border-[#F2B705]/80 hover:border-[#F2B705] hover:bg-[#333333] text-white'
                    : 'bg-[#2B2B2B] border-[#4E4E4E] hover:border-[#6A6A6A] hover:bg-[#333333] text-[#EDEDED]'
                }`}
              >
                <span>{escortButtonText}</span>
                <svg
                  viewBox="0 0 10 6"
                  aria-hidden="true"
                  className="w-2.5 h-1.5 text-[#9A9A9A] shrink-0"
                  fill="currentColor"
                >
                  <path d="M0 0h10L5 6z" />
                </svg>
              </button>

              {escortMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-10 z-50 w-56 bg-[#2E2E2E] border border-[#4D4D4D] rounded shadow-2xl divide-y divide-[#424242] overflow-hidden"
                >
                  {ESCORT_SUB_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        handleDivisionSelect(opt.id);
                        setEscortMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between ${
                        division === opt.id ||
                        (opt.id === 'escort:female' && division === 'Female Escorts') ||
                        (opt.id === 'escort:male' && division === 'Male Escorts') ||
                        (opt.id === 'escort:transgender' && division === 'Transgender Escorts')
                          ? 'bg-[#464646] text-[#F2B705] font-semibold'
                          : 'text-white hover:bg-[#3D3D3D]'
                      }`}
                    >
                      <span className="text-xs sm:text-sm">{opt.label}</span>
                      <span className="text-[10px] text-[#A3A3A3]">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Unified Dark Dropdown Button (Female dancer ▾) */}
            <div ref={dancerRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={dancerMenuOpen}
                aria-label="Dancer category: Female dancer, Male dancer, Shemale dancer"
                onClick={() => {
                  const next = !dancerMenuOpen;
                  closeAllDropdowns();
                  setDancerMenuOpen(next);
                }}
                className={`h-9 px-3.5 rounded-[4px] border text-xs sm:text-[13px] font-normal whitespace-nowrap inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  dancerMenuOpen
                    ? 'bg-[#333333] border-[#6E6E6E] text-white'
                    : isDancerActive
                    ? 'bg-[#2B2B2B] border-[#F2B705]/80 hover:border-[#F2B705] hover:bg-[#333333] text-white'
                    : 'bg-[#2B2B2B] border-[#4E4E4E] hover:border-[#6A6A6A] hover:bg-[#333333] text-[#EDEDED]'
                }`}
              >
                <span>{dancerButtonText}</span>
                <svg
                  viewBox="0 0 10 6"
                  aria-hidden="true"
                  className="w-2.5 h-1.5 text-[#9A9A9A] shrink-0"
                  fill="currentColor"
                >
                  <path d="M0 0h10L5 6z" />
                </svg>
              </button>

              {dancerMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-10 z-50 w-56 bg-[#2E2E2E] border border-[#4D4D4D] rounded shadow-2xl divide-y divide-[#424242] overflow-hidden"
                >
                  {DANCER_SUB_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        handleDivisionSelect(opt.id);
                        setDancerMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between ${
                        division === opt.id || (opt.id === 'dance' && division === 'Dance')
                          ? 'bg-[#464646] text-[#F2B705] font-semibold'
                          : 'text-white hover:bg-[#3D3D3D]'
                      }`}
                    >
                      <span className="text-xs sm:text-sm">{opt.label}</span>
                      <span className="text-[10px] text-[#A3A3A3]">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Unified Dark Dropdown Button (Spa service ▾ -> Female / Male / Shemale) */}
            <div ref={spaRef} className="relative">
              <div
                className={`h-9 rounded-[4px] border text-xs sm:text-[13px] font-normal whitespace-nowrap inline-flex items-center transition-colors ${
                  spaMenuOpen
                    ? 'bg-[#333333] border-[#6E6E6E] text-white'
                    : isSpaActive
                    ? 'bg-[#2B2B2B] border-[#F2B705]/80 hover:border-[#F2B705] hover:bg-[#333333] text-white'
                    : 'bg-[#2B2B2B] border-[#4E4E4E] hover:border-[#6A6A6A] hover:bg-[#333333] text-[#EDEDED]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    closeAllDropdowns();
                    handleDivisionSelect('spa');
                  }}
                  className="h-full pl-3.5 pr-1.5 inline-flex items-center cursor-pointer"
                >
                  <span>Spa service</span>
                </button>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={spaMenuOpen}
                  aria-label="Choose Female, Male, or Shemale spa service"
                  onClick={() => {
                    const next = !spaMenuOpen;
                    closeAllDropdowns();
                    setSpaMenuOpen(next);
                  }}
                  className="h-full pl-1 pr-3 inline-flex items-center cursor-pointer"
                >
                  <svg
                    viewBox="0 0 10 6"
                    aria-hidden="true"
                    className="w-2.5 h-1.5 text-[#9A9A9A] shrink-0"
                    fill="currentColor"
                  >
                    <path d="M0 0h10L5 6z" />
                  </svg>
                </button>
              </div>

              {spaMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-10 z-50 w-44 bg-[#2E2E2E] border border-[#4D4D4D] rounded shadow-2xl divide-y divide-[#424242] overflow-hidden"
                >
                  {SPA_SUB_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        handleDivisionSelect(opt.id);
                        setSpaMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between ${
                        division === opt.id
                          ? 'bg-[#464646] text-[#F2B705] font-semibold'
                          : 'text-white hover:bg-[#3D3D3D]'
                      }`}
                    >
                      <span className="text-xs sm:text-sm">{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. City Selector Button (solid white pin + city name, e.g. Dubai / Abu Dhabi) */}
            <div ref={cityRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={cityMenuOpen}
                aria-label="Select city"
                onClick={() => {
                  const next = !cityMenuOpen;
                  closeAllDropdowns();
                  setCityMenuOpen(next);
                }}
                className={`h-9 px-3.5 rounded-[4px] border text-xs sm:text-[13px] font-normal whitespace-nowrap inline-flex items-center justify-between gap-2 min-w-[120px] max-w-[210px] cursor-pointer transition-colors ${
                  cityMenuOpen
                    ? 'bg-[#333333] border-[#6E6E6E] text-white'
                    : citySlug
                    ? 'bg-[#2B2B2B] border-[#F2B705]/80 hover:border-[#F2B705] hover:bg-[#333333] text-white'
                    : 'bg-[#2B2B2B] border-[#4E4E4E] hover:border-[#6A6A6A] hover:bg-[#333333] text-[#EDEDED]'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <svg
                    viewBox="0 0 16 20"
                    aria-hidden="true"
                    className="w-3.5 h-4 text-[#EDEDED] shrink-0"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M8 0C3.86 0 0.5 3.36 0.5 7.5c0 5.18 6.48 11.55 6.76 11.82a1.05 1.05 0 0 0 1.48 0C9.02 19.05 15.5 12.68 15.5 7.5 15.5 3.36 12.14 0 8 0Zm0 10.25a2.75 2.75 0 1 1 0-5.5 2.75 2.75 0 0 1 0 5.5Z"
                    />
                  </svg>
                  <span className="truncate">{cityButtonLabel}</span>
                </span>
                <svg
                  viewBox="0 0 10 6"
                  aria-hidden="true"
                  className="w-2.5 h-1.5 text-[#9A9A9A] shrink-0"
                  fill="currentColor"
                >
                  <path d="M0 0h10L5 6z" />
                </svg>
              </button>

              {cityMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-10 z-50 w-64 bg-[#2E2E2E] border border-[#4D4D4D] rounded shadow-2xl overflow-hidden"
                >
                  <div className="p-2 border-b border-[#424242] bg-[#242424]">
                    <input
                      ref={citySearchRef}
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder="Search any city..."
                      className="w-full h-8 px-2.5 bg-[#1B1B1B] border border-[#404040] rounded text-xs text-white placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#F2B705]"
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#424242]">
                    {selectedCountry && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectArea(selectedCountry.slug, '', '');
                          closeAllDropdowns();
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between cursor-pointer transition-colors ${
                          !citySlug
                            ? 'bg-[#464646] text-[#F2B705] font-semibold'
                            : 'text-white hover:bg-[#3D3D3D]'
                        }`}
                      >
                        <span>All Cities in {selectedCountry.name}</span>
                      </button>
                    )}
                    {filteredCities.length === 0 ? (
                      <div className="px-3.5 py-3 text-xs text-[#B3B3B3]">No cities found.</div>
                    ) : (
                      filteredCities.map((c, idx) => {
                        const prev = idx > 0 ? filteredCities[idx - 1] : null;
                        const showOtherDivider =
                          Boolean(countrySlug) &&
                          c.countrySlug !== countrySlug &&
                          (!prev || prev.countrySlug === countrySlug);
                        return (
                          <React.Fragment key={c.id}>
                            {showOtherDivider && (
                              <div className="px-3.5 py-1.5 bg-[#232323] text-[10px] uppercase tracking-wider font-semibold text-[#9E9E9E]">
                                Other Cities
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onSelectArea(c.countrySlug, c.slug, '');
                                closeAllDropdowns();
                              }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                citySlug === c.slug
                                  ? 'bg-[#464646] text-[#F2B705] font-semibold'
                                  : 'text-white hover:bg-[#3D3D3D]'
                              }`}
                            >
                              <span className="truncate">
                                {c.name}
                                {c.countrySlug !== countrySlug ? `, ${c.countryName}` : ''}
                              </span>
                              {c.countrySlug !== countrySlug && (
                                <span className="text-[11px] shrink-0">
                                  {COUNTRY_FLAGS[
                                    countries.find((cn) => cn.slug === c.countrySlug)?.code || ''
                                  ] || ''}
                                </span>
                              )}
                            </button>
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Area Selector (All Areas + District Areas inside selected city) */}
            <div ref={areaRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={areaMenuOpen}
                aria-label="Select area"
                onClick={() => {
                  const next = !areaMenuOpen;
                  closeAllDropdowns();
                  setAreaMenuOpen(next);
                }}
                className={`h-9 px-3.5 rounded-[4px] border text-xs sm:text-[13px] font-normal whitespace-nowrap inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  areaMenuOpen
                    ? 'bg-[#333333] border-[#6E6E6E] text-white'
                    : areaSlug
                    ? 'bg-[#2B2B2B] border-[#F2B705]/80 hover:border-[#F2B705] hover:bg-[#333333] text-white'
                    : 'bg-[#2B2B2B] border-[#4E4E4E] hover:border-[#6A6A6A] hover:bg-[#333333] text-[#EDEDED]'
                }`}
              >
                <span className="truncate max-w-[160px]">{areaButtonLabel}</span>
                <svg
                  viewBox="0 0 10 6"
                  aria-hidden="true"
                  className="w-2.5 h-1.5 text-[#9A9A9A] shrink-0"
                  fill="currentColor"
                >
                  <path d="M0 0h10L5 6z" />
                </svg>
              </button>

              {areaMenuOpen && (
                <div className="absolute left-0 top-10 z-50 w-72 sm:w-80 bg-[#2B2B2B] border border-[#4D4D4D] rounded shadow-2xl overflow-hidden">
                  <div className="p-2.5 border-b border-[#404040] bg-[#222222]">
                    <input
                      ref={areaSearchRef}
                      type="text"
                      value={areaQuery}
                      onChange={(e) => setAreaQuery(e.target.value)}
                      placeholder={
                        selectedCityObj
                          ? `Filter areas in ${selectedCityObj.name}...`
                          : 'Filter city or area...'
                      }
                      className="w-full h-8 px-2.5 bg-[#191919] border border-[#404040] rounded text-xs text-white placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#F2B705]"
                    />
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#3D3D3D]">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectArea(countrySlug, citySlug, '');
                        closeAllDropdowns();
                      }}
                      className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between cursor-pointer transition-colors ${
                        !areaSlug
                          ? 'bg-[#464646] text-[#F2B705] font-semibold'
                          : 'text-white hover:bg-[#3A3A3A]'
                      }`}
                    >
                      <span>
                        {selectedCityObj
                          ? `All Areas in ${selectedCityObj.name}`
                          : selectedCountry
                          ? `All Areas in ${selectedCountry.name}`
                          : 'All Areas'}
                      </span>
                      <span className="text-[11px] text-[#F2B705]">All</span>
                    </button>

                    {selectedCityObj ? (
                      selectedCityAreas.length === 0 ? (
                        <div className="px-3.5 py-4 text-xs text-[#B3B3B3]">
                          No area matching &ldquo;{areaQuery}&rdquo;
                        </div>
                      ) : (
                        selectedCityAreas.map((area) => {
                          const isAreaActive = areaSlug === area.slug;
                          return (
                            <button
                              key={area.slug}
                              type="button"
                              onClick={() => {
                                onSelectArea(selectedCityObj.countrySlug, selectedCityObj.slug, area.slug);
                                closeAllDropdowns();
                              }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between cursor-pointer transition-colors ${
                                isAreaActive
                                  ? 'bg-[#464646] text-[#F2B705] font-semibold'
                                  : 'text-white hover:bg-[#3A3A3A]'
                              }`}
                            >
                              <span>{area.name}</span>
                            </button>
                          );
                        })
                      )
                    ) : areaMenuEntries.length === 0 ? (
                      <div className="px-3.5 py-4 text-xs text-[#B3B3B3]">
                        No city or district matching &ldquo;{areaQuery}&rdquo;
                      </div>
                    ) : (
                      areaMenuEntries.map(({ cityItem, areas }) => {
                        const isCitySelected = citySlug === cityItem.slug && !areaSlug;
                        return (
                          <div key={cityItem.id} className="py-2 px-3 bg-[#2B2B2B]">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectArea(cityItem.countrySlug, cityItem.slug, '');
                                closeAllDropdowns();
                              }}
                              className={`w-full px-2 py-1.5 rounded text-left text-xs sm:text-sm flex items-center justify-between cursor-pointer transition-colors ${
                                isCitySelected
                                  ? 'bg-[#E5A910] text-[#141414] font-semibold'
                                  : 'text-white hover:bg-[#3C3C3C] font-medium'
                              }`}
                            >
                              <span>
                                {cityItem.name}
                                {!countrySlug ? `, ${cityItem.countryName}` : ''}
                              </span>
                              <span
                                className={`text-[11px] ${
                                  isCitySelected ? 'text-[#141414]' : 'text-[#F2B705]'
                                }`}
                              >
                                All areas
                              </span>
                            </button>

                            {areas.length > 0 && (
                              <div className="mt-1.5 pl-2 flex flex-wrap gap-1.5">
                                {areas.map((area) => {
                                  const isAreaActive =
                                    citySlug === cityItem.slug && areaSlug === area.slug;
                                  return (
                                    <button
                                      key={area.slug}
                                      type="button"
                                      onClick={() => {
                                        onSelectArea(cityItem.countrySlug, cityItem.slug, area.slug);
                                        closeAllDropdowns();
                                      }}
                                      className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                                        isAreaActive
                                          ? 'bg-[#F2B705] text-[#141414] font-semibold'
                                          : 'bg-[#1F1F1F] text-[#D4D4D4] border border-[#3C3C3C] hover:border-[#F2B705] hover:text-white'
                                      }`}
                                    >
                                      {area.name}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Searchable Division-Aware Services Dropdown */}
            <div ref={serviceRef} className="relative min-w-[180px] flex-1 sm:flex-initial">
              {serviceMenuOpen ? (
                <div className="flex items-center h-9 px-3 bg-[#1F1F1F] border-2 border-[#38BDF8] rounded">
                  <input
                    ref={serviceSearchRef}
                    type="text"
                    aria-label="Filter services"
                    value={serviceQuery}
                    onChange={(e) => setServiceQuery(e.target.value)}
                    placeholder={serviceMenuMeta.searchPlaceholder}
                    className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-[#8E8E8E] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex items-center h-9 bg-[#262626] border border-[#404040] hover:border-[#F2B705] rounded">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={serviceMenuOpen}
                    onClick={() => {
                      closeAllDropdowns();
                      setServiceMenuOpen(true);
                    }}
                    className="flex-1 h-full px-3 text-left text-xs sm:text-sm text-white inline-flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">{serviceFilter || 'All Services'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#B3B3B3] shrink-0" />
                  </button>
                  {serviceFilter && (
                    <button
                      type="button"
                      aria-label="Clear selected service"
                      onClick={() => onChangeService('')}
                      className="px-2 h-full text-[#B3B3B3] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {serviceMenuOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-10 z-50 w-64 sm:w-72 bg-[#2E2E2E] border border-[#4D4D4D] rounded shadow-2xl max-h-80 overflow-y-auto divide-y divide-[#424242]"
                >
                  <div className="px-3.5 py-2 bg-[#232323] text-[10px] uppercase tracking-wider font-semibold text-[#F2B705]">
                    {serviceMenuMeta.headerLabel}
                  </div>
                  <button
                    type="button"
                    role="option"
                    aria-selected={!serviceFilter}
                    onClick={() => {
                      onChangeService('');
                      closeAllDropdowns();
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                      !serviceFilter
                        ? 'bg-[#464646] text-[#F2B705] font-semibold'
                        : 'text-white hover:bg-[#3D3D3D]'
                    }`}
                  >
                    {serviceMenuMeta.allOptionLabel}
                  </button>
                  {filteredServiceOptions.length === 0 ? (
                    <div className="px-3.5 py-3 text-xs text-[#B3B3B3]">
                      No services matching &ldquo;{serviceQuery}&rdquo;
                    </div>
                  ) : (
                    filteredServiceOptions.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        role="option"
                        title={cat.description}
                        aria-selected={serviceFilter === cat.name}
                        onClick={() => {
                          onChangeService(cat.name);
                          closeAllDropdowns();
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                          serviceFilter === cat.name
                            ? 'bg-[#464646] text-[#F2B705] font-semibold'
                            : 'text-white hover:bg-[#3D3D3D]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* 6. + Advanced Search Trigger */}
            <button
              type="button"
              onClick={() => {
                closeAllDropdowns();
                setShowAdvancedModal(true);
              }}
              aria-label="Open Advanced Search"
              title="Advanced filters"
              className={`h-9 w-9 inline-flex items-center justify-center border rounded cursor-pointer transition-colors shrink-0 ${
                showAdvancedModal || hasActiveExtraFilters
                  ? 'bg-[#F2B705] border-[#F2B705] text-[#141414]'
                  : 'bg-[#262626] border-[#404040] text-white hover:border-[#F2B705]'
              }`}
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* 7. Search > Gold Button */}
            <button
              type="submit"
              className="h-9 px-4 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search &gt;</span>
            </button>
          </form>
        </div>
      </div>

      {/* Shared Advanced Search Modal (+ button) */}
      {showAdvancedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="advanced-search-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAdvancedModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-3xl bg-[#2A2A2A] border border-[#444444] rounded shadow-2xl p-6 sm:p-7 space-y-5 my-auto">
            <div className="flex items-center justify-between">
              <h2 id="advanced-search-title" className="text-xl sm:text-2xl font-normal text-white">
                Advanced Search
              </h2>
              <button
                type="button"
                aria-label="Close Advanced Search"
                onClick={() => setShowAdvancedModal(false)}
                className="w-7 h-7 rounded-full bg-[#666666] hover:bg-[#888888] text-[#1A1A1A] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowAdvancedModal(false);
                if (
                  modalCountrySlug !== countrySlug ||
                  modalCitySlug !== citySlug ||
                  modalAreaSlug !== areaSlug
                ) {
                  if (modalCountrySlug && !modalCitySlug) {
                    onSelectCountry(modalCountrySlug);
                  } else {
                    onSelectArea(modalCountrySlug, modalCitySlug, modalAreaSlug);
                  }
                }
                onSubmitSearch({
                  countrySlug: modalCountrySlug,
                  citySlug: modalCitySlug,
                  areaSlug: modalAreaSlug,
                });
              }}
              className="space-y-5"
            >
              {/* Row 1: Category Division, Profile Type, Availability */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Category &amp; Gender
                  </label>
                  <select
                    value={
                      division === 'individual' || division === 'agency' ? 'all' : division
                    }
                    onChange={(e) => handleDivisionSelect(e.target.value as DirectoryDivision)}
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="all">All Specialists</option>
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
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Profile Type
                  </label>
                  <select
                    value={
                      division === 'individual' || division === 'agency' ? division : 'all'
                    }
                    onChange={(e) => onChangeDivision(e.target.value as DirectoryDivision)}
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="all">Any ({getDivisionDisplayLabel(division)})</option>
                    <option value="individual">Independent specialist</option>
                    <option value="agency">Agency roster</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Availability
                  </label>
                  <select
                    value={extraFilters.availability}
                    onChange={(e) =>
                      onChangeExtraFilters({
                        ...extraFilters,
                        availability: e.target.value as 'all' | AvailabilityStatus,
                      })
                    }
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="all">Any</option>
                    <option value="available_now">Available Today</option>
                    <option value="by_appointment">By Appointment</option>
                    <option value="traveling">Traveling</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Checkboxes */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F2B705] text-[#141414] rounded text-xs font-bold tracking-wide cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={extraFilters.verifiedOnly}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, verifiedOnly: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#141414]"
                  />
                  <span>VERIFIED</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={extraFilters.incallsOnly}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, incallsOnly: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#F2B705]"
                  />
                  <span>Incalls</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={extraFilters.outcallsOnly}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, outcallsOnly: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#F2B705]"
                  />
                  <span>Outcalls</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={extraFilters.featuredOnly}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, featuredOnly: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#F2B705]"
                  />
                  <span>Featured VIP</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={extraFilters.withReviewsOnly}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, withReviewsOnly: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#F2B705]"
                  />
                  <span>With reviews</span>
                </label>
              </div>

              {/* Row 3: Country, City, Area, Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">Country</label>
                  <select
                    value={modalCountrySlug}
                    onChange={(e) => {
                      setModalCountrySlug(e.target.value);
                      setModalCitySlug('');
                      setModalAreaSlug('');
                    }}
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="">All Countries</option>
                    {activeCountries.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">City</label>
                  <select
                    value={modalCitySlug}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setModalCitySlug(nextCity);
                      setModalAreaSlug('');
                      if (nextCity && !modalCountrySlug) {
                        const found = cities.find((c) => c.slug === nextCity);
                        if (found) setModalCountrySlug(found.countrySlug);
                      }
                    }}
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="">All Cities</option>
                    {modalCities.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    District / Area
                  </label>
                  <select
                    value={modalAreaSlug}
                    disabled={!modalCitySlug}
                    onChange={(e) => setModalAreaSlug(e.target.value)}
                    className="w-full h-10 px-3 bg-white text-[#141414] disabled:bg-[#E5E5E5] disabled:text-[#737373] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="">All Areas</option>
                    {modalAreas.map((a) => (
                      <option key={a.slug} value={a.slug}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Hourly Rate
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={extraFilters.minPrice}
                      onChange={(e) =>
                        onChangeExtraFilters({ ...extraFilters, minPrice: e.target.value })
                      }
                      placeholder="from"
                      className="w-full h-10 px-2.5 bg-white text-[#141414] placeholder:text-[#737373] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={extraFilters.maxPrice}
                      onChange={(e) =>
                        onChangeExtraFilters({ ...extraFilters, maxPrice: e.target.value })
                      }
                      placeholder="to"
                      className="w-full h-10 px-2.5 bg-white text-[#141414] placeholder:text-[#737373] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                    />
                  </div>
                </div>
              </div>

              {/* Row 4: Name, Languages, Service, Currency & Rating */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">Name</label>
                  <input
                    type="text"
                    value={extraFilters.nameQuery}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, nameQuery: e.target.value })
                    }
                    placeholder="Specialist or agency"
                    className="w-full h-10 px-3 bg-white text-[#141414] placeholder:text-[#737373] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">Languages</label>
                  <select
                    value={extraFilters.language}
                    onChange={(e) =>
                      onChangeExtraFilters({ ...extraFilters, language: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="">Any</option>
                    {allLanguages.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">Service</label>
                  <select
                    value={serviceFilter}
                    onChange={(e) => onChangeService(e.target.value)}
                    className="w-full h-10 px-3 bg-white text-[#141414] rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                  >
                    <option value="">{serviceMenuMeta.allOptionLabel}</option>
                    {divisionScopedCategories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Currency / Rating
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      aria-label="Currency"
                      value={extraFilters.currency}
                      onChange={(e) =>
                        onChangeExtraFilters({ ...extraFilters, currency: e.target.value })
                      }
                      className="w-full h-10 px-2 bg-white text-[#141414] rounded text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                    >
                      <option value="ALL">Any</option>
                      <option value="AED">AED</option>
                      <option value="EUR">EUR</option>
                      <option value="CHF">CHF</option>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                    </select>
                    <select
                      aria-label="Minimum Rating"
                      value={String(extraFilters.minRating)}
                      onChange={(e) =>
                        onChangeExtraFilters({
                          ...extraFilters,
                          minRating: Number(e.target.value),
                        })
                      }
                      className="w-full h-10 px-2 bg-white text-[#141414] rounded text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B705]"
                    >
                      <option value="0">Any ★</option>
                      <option value="4">4.0+</option>
                      <option value="4.5">4.5+</option>
                      <option value="4.8">4.8+</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="text-[#D4D4D4] hover:text-[#F2B705] underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                  <Link
                    to={globalPageLink}
                    onClick={() => setShowAdvancedModal(false)}
                    className="text-[#F2B705] hover:underline"
                  >
                    Global Directory Page
                  </Link>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] rounded text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Search &gt;</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
