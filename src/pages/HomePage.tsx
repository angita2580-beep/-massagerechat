import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  Globe2,
  Lock,
  MapPin,
  Newspaper,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { type DirectoryDivision, useApp } from '../context/AppContext';
import {
  AGENCY_SUITE_IMAGE,
  COUNTRY_FLAGS,
  HERO_IMAGE,
} from '../data/catalogSeed';
import { downloadLocationsCsv, downloadLocationsTxt } from '../lib/exportLocations';
import { getCreatedTimestampMs, getDivisionDisplayLabel, matchesCategoryOrDivision } from '../lib/filters';
import { LocationDirectoryView } from '../components/LocationDirectoryView';
import { ProfileCard } from '../components/ProfileCard';
import { SafeImage } from '../components/SafeImage';
import { getSavedSubscriptions, SubscribeModal } from '../components/SubscribeModal';
import {
  DEFAULT_EXTRA_FILTERS,
  TopDirectoryBar,
  type TopBarExtraFilters,
} from '../components/TopDirectoryBar';

export function HomePage() {
  const {
    settings,
    profiles,
    countries,
    cities,
    reviews,
    agencies,
    selectedLocation,
    setSelectedLocation,
    preferredDivision,
    setPreferredDivision,
    uiLanguage,
  } = useApp();
  const isEs = uiLanguage === 'es';
  const navigate = useNavigate();

  const [homeDivision, setHomeDivision] = useState<DirectoryDivision>(preferredDivision || 'escort:female');
  useEffect(() => {
    setHomeDivision(preferredDivision);
  }, [preferredDivision]);
  const [quickFilter, setQuickFilter] = useState<
    'all' | 'verified' | 'available' | 'individual' | 'agency'
  >('all');

  // Top compact bar state
  const [topCountrySlug, setTopCountrySlug] = useState('');
  const [topCitySlug, setTopCitySlug] = useState('');
  const [topAreaSlug, setTopAreaSlug] = useState('');
  const [topService, setTopService] = useState('');
  const [topExtraFilters, setTopExtraFilters] = useState<TopBarExtraFilters>(DEFAULT_EXTRA_FILTERS);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [isSubscribedGlobal, setIsSubscribedGlobal] = useState(() =>
    getSavedSubscriptions().some((s) => s.key === 'global')
  );

  const [cityQuery, setCityQuery] = useState('');
  const [selectedCitySlug, setSelectedCitySlug] = useState('');
  const [selectedCountrySlug, setSelectedCountrySlug] = useState('');
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);

  useEffect(() => {
    document.title = settings.seoTitle;
  }, [settings.seoTitle]);

  const featuredCity = useMemo(() => {
    return (
      cities.find((c) => c.slug === 'dubai') ||
      cities.find((c) => c.popular) ||
      cities[0] || {
        id: 'dubai',
        slug: 'dubai',
        name: 'Dubai',
        countrySlug: 'united-arab-emirates',
        countryName: 'United Arab Emirates',
      }
    );
  }, [cities]);

  const popularCities = useMemo(() => {
    const list = cities.filter((c) => c.popular);
    return (list.length > 0 ? list : cities)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 15);
  }, [cities]);

  const sortedCountriesWithCities = useMemo(() => {
    return [...countries]
      .filter((c) => c.active)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((country) => ({
        country,
        countryCities: cities
          .filter((city) => city.active && city.countrySlug === country.slug)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [countries, cities]);

  const citySuggestions = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const pool = q
      ? cities.filter(
          (c) => c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q)
        )
      : popularCities;
    return pool.slice(0, 7);
  }, [cityQuery, cities, popularCities]);

  const escortCount = profiles.filter((p) => matchesCategoryOrDivision(p, 'Escort')).length;
  const danceCount = profiles.filter((p) => matchesCategoryOrDivision(p, 'Dance')).length;
  const spaCount = profiles.filter((p) => matchesCategoryOrDivision(p, 'spa')).length;

  const featuredProfiles = profiles
    .filter((p) => {
      if (homeDivision !== 'all' && !matchesCategoryOrDivision(p, homeDivision)) {
        return false;
      }
      if (quickFilter === 'verified' && !p.verified) return false;
      if (quickFilter === 'available' && p.availability !== 'available_now') return false;
      if (quickFilter === 'individual' && p.accountType !== 'individual') return false;
      if (quickFilter === 'agency' && p.accountType !== 'agency') return false;
      return true;
    })
    .slice(0, 6);

  const recentProfiles = [...profiles]
    .sort((a, b) => getCreatedTimestampMs(b) - getCreatedTimestampMs(a))
    .slice(0, 3);
  const recentReviews = reviews.slice(0, 3);

  const handleCitySearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowCitySuggestions(false);

    if (selectedCountrySlug && selectedCitySlug) {
      navigate(`/country/${selectedCountrySlug}/${selectedCitySlug}`);
      return;
    }
    const q = cityQuery.trim().toLowerCase();
    if (q) {
      const exactCity = cities.find((c) => c.name.toLowerCase() === q);
      if (exactCity) {
        navigate(`/country/${exactCity.countrySlug}/${exactCity.slug}`);
        return;
      }
      const exactCountry = countries.find((c) => c.name.toLowerCase() === q);
      if (exactCountry) {
        navigate(`/country/${exactCountry.slug}`);
        return;
      }
      navigate(`/search?q=${encodeURIComponent(cityQuery.trim())}`);
      return;
    }
    navigate('/search');
  };

  if (
    selectedLocation &&
    countries.some((c) => c.slug === selectedLocation.countrySlug)
  ) {
    return (
      <LocationDirectoryView
        countrySlug={selectedLocation.countrySlug}
        citySlug={selectedLocation.citySlug}
      />
    );
  }

  const buildTopSearchUrl = (override?: {
    countrySlug?: string;
    citySlug?: string;
    areaSlug?: string;
    division?: DirectoryDivision;
  }) => {
    const params = new URLSearchParams();
    const cSlug = override?.countrySlug ?? topCountrySlug;
    const ctSlug = override?.citySlug ?? topCitySlug;
    const aSlug = override?.areaSlug ?? topAreaSlug;
    const div = override?.division ?? homeDivision;

    if (topExtraFilters.nameQuery.trim()) params.set('q', topExtraFilters.nameQuery.trim());
    if (cSlug) params.set('country', cSlug);
    if (ctSlug) params.set('city', ctSlug);
    if (aSlug) params.set('area', aSlug);
    if (topService) params.set('category', topService);
    else if (div !== 'all' && div !== 'individual' && div !== 'agency') {
      params.set('category', div);
    }
    if (div === 'individual' || div === 'agency') {
      params.set('type', div);
    }
    if (topExtraFilters.verifiedOnly) params.set('verified', 'true');
    if (topExtraFilters.language) params.set('lang', topExtraFilters.language);
    if (topExtraFilters.availability !== 'all') params.set('avail', topExtraFilters.availability);
    if (topExtraFilters.minRating > 0) params.set('rating', String(topExtraFilters.minRating));
    if (topExtraFilters.currency && topExtraFilters.currency !== 'ALL') {
      params.set('currency', topExtraFilters.currency);
    }
    if (topExtraFilters.maxPrice.trim()) {
      params.set('maxPrice', topExtraFilters.maxPrice.trim());
    }
    const qs = params.toString();
    return qs ? `/search?${qs}` : '/search';
  };

  const handleSelectCountryFromBar = (nextCountrySlug: string) => {
    setTopCountrySlug(nextCountrySlug);
    setTopCitySlug('');
    setTopAreaSlug('');
    if (nextCountrySlug) {
      const nextDiv =
        homeDivision.startsWith('escort') ||
        homeDivision.includes('Escorts') ||
        homeDivision.startsWith('dance') ||
        homeDivision === 'Dance' ||
        homeDivision.startsWith('spa') ||
        homeDivision === 'Spa'
          ? homeDivision
          : 'escort:female';
      setPreferredDivision(nextDiv);
      setSelectedLocation({ countrySlug: nextCountrySlug });
      navigate(`/country/${nextCountrySlug}`);
    }
  };

  const handleSelectAreaFromBar = (
    nextCountrySlug: string,
    nextCitySlug: string,
    nextAreaSlug: string
  ) => {
    setTopCountrySlug(nextCountrySlug);
    setTopCitySlug(nextCitySlug);
    setTopAreaSlug(nextAreaSlug);
    if (nextCountrySlug) {
      const targetDiv = homeDivision === 'all' ? 'escort' : homeDivision;
      setPreferredDivision(targetDiv);
      setSelectedLocation({
        countrySlug: nextCountrySlug,
        citySlug: nextCitySlug || undefined,
        areaSlug: nextAreaSlug || undefined,
      });
      const base = nextCitySlug
        ? `/country/${nextCountrySlug}/${nextCitySlug}`
        : `/country/${nextCountrySlug}`;
      navigate(
        nextCitySlug && nextAreaSlug
          ? `${base}?area=${encodeURIComponent(nextAreaSlug)}`
          : base
      );
    }
  };

  const handleTopSearchSubmit = (override?: {
    countrySlug?: string;
    citySlug?: string;
    areaSlug?: string;
    division?: DirectoryDivision;
  }) => {
    const cSlug = override?.countrySlug ?? topCountrySlug;
    const ctSlug = override?.citySlug ?? topCitySlug;
    const aSlug = override?.areaSlug ?? topAreaSlug;

    const hasSearchPageOnlyFilters =
      Boolean(topService) ||
      topExtraFilters.verifiedOnly ||
      topExtraFilters.incallsOnly ||
      topExtraFilters.outcallsOnly ||
      topExtraFilters.featuredOnly ||
      topExtraFilters.withReviewsOnly ||
      Boolean(topExtraFilters.nameQuery.trim()) ||
      Boolean(topExtraFilters.minPrice.trim()) ||
      Boolean(topExtraFilters.maxPrice.trim()) ||
      topExtraFilters.currency !== 'ALL' ||
      topExtraFilters.minRating > 0 ||
      topExtraFilters.availability !== 'all' ||
      Boolean(topExtraFilters.language);

    if (cSlug && !hasSearchPageOnlyFilters) {
      setPreferredDivision(homeDivision === 'all' ? 'escort' : homeDivision);
      setSelectedLocation({
        countrySlug: cSlug,
        citySlug: ctSlug || undefined,
        areaSlug: aSlug || undefined,
      });
      const base = ctSlug ? `/country/${cSlug}/${ctSlug}` : `/country/${cSlug}`;
      navigate(ctSlug && aSlug ? `${base}?area=${encodeURIComponent(aSlug)}` : base);
      return;
    }

    navigate(buildTopSearchUrl(override));
  };

  return (
    <div className="text-[#F5F5F4]">
      {/* Unified Top Directory Bar: Escort ▾ | Dancer ▾ | Country ▾ | Area ▾ | All Services ▾ | + | Search > */}
      <TopDirectoryBar
        division={homeDivision}
        onChangeDivision={(div) => {
          setHomeDivision(div);
          setPreferredDivision(div);
        }}
        countrySlug={topCountrySlug}
        citySlug={topCitySlug}
        areaSlug={topAreaSlug}
        onSelectCountry={handleSelectCountryFromBar}
        onSelectArea={handleSelectAreaFromBar}
        serviceFilter={topService}
        onChangeService={setTopService}
        extraFilters={topExtraFilters}
        onChangeExtraFilters={setTopExtraFilters}
        onResetAll={() => {
          setHomeDivision('escort:female');
          setPreferredDivision('escort:female');
          setTopCountrySlug('');
          setTopCitySlug('');
          setTopAreaSlug('');
          setTopService('');
          setTopExtraFilters(DEFAULT_EXTRA_FILTERS);
        }}
        onSubmitSearch={handleTopSearchSubmit}
        globalPageLink={buildTopSearchUrl()}
      />

      {/* Clean Heading & What's new? | Subscribe Strip */}
      <div className="bg-[#181818] border-b border-[#262626]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm sm:text-base font-normal text-[#E5E5E5]">
            {isEs ? 'Especialistas verificados en ' : 'Verified specialists in '}
            <Link
              to={`/country/${featuredCity.countrySlug}/${featuredCity.slug}`}
              onClick={() =>
                setSelectedLocation({
                  countrySlug: featuredCity.countrySlug,
                  citySlug: featuredCity.slug,
                })
              }
              className="text-[#F2B705] hover:underline font-medium"
            >
              {featuredCity.name}
            </Link>
            {isEs ? ' y todo el mundo' : ' and worldwide'}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 sm:border-l sm:border-[#3A3A3A] sm:pl-5 shrink-0">
            <Link
              to="/search?sort=newest"
              className="text-sm sm:text-base font-normal text-[#F2B705] hover:underline whitespace-nowrap"
            >
              {isEs ? '¿Novedades?' : "What's new?"}
            </Link>
            <button
              type="button"
              onClick={() => setSubscribeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E5A910] hover:bg-[#F2B705] text-[#141414] rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>{isSubscribedGlobal ? (isEs ? 'Suscrito' : 'Subscribed') : isEs ? 'Suscribirse' : 'Subscribe'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-8">
        {/* 1. Gold Hero Location Banner (matching reference screenshots) */}
        <section className="relative bg-[#F2B705] text-[#141414] rounded-lg overflow-hidden shadow-lg">
          <div className="absolute inset-0 pointer-events-none opacity-15 mix-blend-multiply">
            <SafeImage
              src={HERO_IMAGE}
              alt="SereneSpace international lounge atmosphere"
              priority
              className="w-full h-full object-cover"
            />
          </div>

          <div className="relative p-6 sm:p-8 lg:p-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0D0D0D]">
                  {isEs
                    ? `Explora los últimos perfiles en ${featuredCity.name}`
                    : `See the latest listings in ${featuredCity.name}`}
                </h1>
                <ArrowRight className="w-7 h-7 text-[#0D0D0D] shrink-0 hidden sm:inline" />
              </div>

              <Link
                to={`/country/${featuredCity.countrySlug}/${featuredCity.slug}`}
                onClick={() =>
                  setSelectedLocation({
                    countrySlug: featuredCity.countrySlug,
                    citySlug: featuredCity.slug,
                  })
                }
                className="inline-flex items-center justify-center px-6 py-3 bg-[#0D0D0D] hover:bg-black text-white text-sm font-semibold rounded shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                {isEs ? `Especialistas en ${featuredCity.name}` : `Specialists in ${featuredCity.name}`}
              </Link>
            </div>

            <div className="my-6 border-t border-[#C99600]" />

            <div>
              <p className="text-sm font-medium text-[#141414] mb-3">
                {isEs
                  ? '¿Buscas otros destinos populares?'
                  : 'Interested in other popular locations?'}
              </p>
              <div className="flex flex-wrap gap-2">
                {popularCities.map((city) => (
                  <Link
                    key={city.id}
                    to={`/country/${city.countrySlug}/${city.slug}`}
                    className="px-3.5 py-1.5 bg-white hover:bg-[#141414] text-[#141414] hover:text-white text-xs sm:text-sm font-medium rounded shadow-xs transition-colors"
                  >
                    {city.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Two-Column Dark Action Cards ("Find a specialist" & "Individual or agency?") */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Card: Find a specialist */}
          <div className="bg-[#222222] border border-[#333333] rounded-lg p-6 sm:p-7">
            <h2 className="text-2xl font-bold text-white mb-4">
              {isEs ? 'Encuentra un especialista' : 'Find a specialist'}
            </h2>

            <form onSubmit={handleCitySearchSubmit} className="relative">
              <div className="flex items-stretch">
                <div className="relative flex-1">
                  <label htmlFor="home-city-input" className="sr-only">
                    Your City
                  </label>
                  <div className="flex items-center h-11 px-3 bg-white rounded-l border border-r-0 border-white">
                    <MapPin className="w-4 h-4 text-[#525252] mr-2 shrink-0" />
                    <input
                      id="home-city-input"
                      type="text"
                      value={cityQuery}
                      onFocus={() => setShowCitySuggestions(true)}
                      onBlur={() => setTimeout(() => setShowCitySuggestions(false), 180)}
                      onChange={(e) => {
                        setCityQuery(e.target.value);
                        setSelectedCitySlug('');
                        setSelectedCountrySlug('');
                        setShowCitySuggestions(true);
                      }}
                      placeholder="Your City"
                      className="w-full bg-transparent text-sm text-[#141414] placeholder:text-[#737373] focus:outline-none"
                    />
                  </div>

                  {showCitySuggestions && citySuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-12 z-30 bg-[#1B1B1B] border border-[#3A3A3A] rounded shadow-xl max-h-60 overflow-y-auto">
                      {citySuggestions.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={() => {
                            setCityQuery(`${c.name}, ${c.countryName}`);
                            setSelectedCitySlug(c.slug);
                            setSelectedCountrySlug(c.countrySlug);
                            setShowCitySuggestions(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-xs sm:text-sm text-white hover:bg-[#2A2A2A] flex items-center justify-between border-b border-[#2B2B2B] last:border-b-0"
                        >
                          <span>{c.name}</span>
                          <span className="text-xs text-[#F2B705]">{c.countryName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="h-11 px-5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] text-sm font-semibold rounded-r inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                >
                  <span>Go</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            <p className="mt-4 text-xs sm:text-sm text-[#D4D4D4] leading-relaxed">
              Our goal is to connect consenting adults with verified independent specialists and accredited agencies worldwide. Browse directly by division:{' '}
              <Link to="/search?category=escort%3Afemale" className="text-[#F2B705] hover:underline font-medium">
                Female escort
              </Link>
              ,{' '}
              <Link to="/search?category=dance%3Afemale" className="text-[#F2B705] hover:underline font-medium">
                Female dancer
              </Link>
              ,{' '}
              <Link to="/search?category=spa" className="text-[#F2B705] hover:underline font-medium">
                Spa service
              </Link>
              , or{' '}
              <Link to="/agencies" className="text-[#F2B705] hover:underline font-medium">
                verified agencies
              </Link>
              .
            </p>
          </div>

          {/* Right Card: Individual or agency? */}
          <div className="bg-[#222222] border border-[#333333] rounded-lg p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white mb-3">
                {isEs ? '¿Especialista independiente o agencia?' : 'Individual specialist or agency?'}
              </h2>
              <p className="text-xs sm:text-sm text-[#D4D4D4] leading-relaxed">
                {isEs
                  ? '¡Publicar un perfil básico en el directorio es gratis! Completa la verificación 18+ y consentimiento para activar tu perfil o cartera de agencia.'
                  : "A basic listing on the directory is free! Complete 18+ age and consent verification to unlock your profile or agency roster. Don't worry if you don't see your city on the left or below — admins and verified listings expand destinations worldwide."}
              </p>
            </div>

            <div className="mt-5">
              <Link
                to="/add-profile"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] text-sm font-semibold rounded transition-colors"
              >
                <span>{isEs ? 'Publicar ahora' : 'List now'}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 3. Three Primary Homepage Options: Female Escort, Female Dancer & Spa Service */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/search?category=escort%3Afemale"
            className="group bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] rounded-lg p-6 sm:p-7 flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#F2B705] mb-2">
                <span className="uppercase tracking-wider font-semibold">Option 01 &middot; Escort</span>
                <span className="font-mono-tabular text-[#9E9E9E]">
                  {escortCount} verified listings
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white group-hover:text-[#F2B705] transition-colors">
                Female Escort
              </h2>
              <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
                Explore verified independent companions and concierge agencies for fine dining, private events, and luxury city companionship.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#2C2C2C] flex items-center justify-between text-xs font-semibold text-white">
              <span>Browse Escort Profiles</span>
              <ArrowRight className="w-4 h-4 text-[#F2B705] transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            to="/search?category=dance%3Afemale"
            className="group bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] rounded-lg p-6 sm:p-7 flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#F2B705] mb-2">
                <span className="uppercase tracking-wider font-semibold">Option 02 &middot; Dance</span>
                <span className="font-mono-tabular text-[#9E9E9E]">
                  {danceCount} verified listings
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white group-hover:text-[#F2B705] transition-colors">
                Female Dancer
              </h2>
              <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
                Discover private cabaret dancers, contemporary stage performers, and artistic hospitality hosts available across global capitals.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#2C2C2C] flex items-center justify-between text-xs font-semibold text-white">
              <span>Browse Dance Profiles</span>
              <ArrowRight className="w-4 h-4 text-[#F2B705] transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            to="/search?category=spa"
            className="group bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] rounded-lg p-6 sm:p-7 flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#F2B705] mb-2">
                <span className="uppercase tracking-wider font-semibold">Option 03 &middot; Spa</span>
                <span className="font-mono-tabular text-[#9E9E9E]">
                  {spaCount} verified listings
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white group-hover:text-[#F2B705] transition-colors">
                Spa Service
              </h2>
              <p className="mt-2 text-sm text-[#B3B3B3] leading-relaxed">
                Book holistic massage therapists, aromatherapy suites, Thai bodywork, and restorative wellness practitioners worldwide.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#2C2C2C] flex items-center justify-between text-xs font-semibold text-white">
              <span>Browse Spa Services</span>
              <ArrowRight className="w-4 h-4 text-[#F2B705] transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </section>

        {/* 4. Featured & Verified Specialists Grid */}
        <section className="pt-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#2B2B2B]">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1">
                Verified Directory Grid
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Featured &amp; Verified Specialists
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex flex-wrap items-center p-1 bg-[#1E1E1E] border border-[#2E2E2E] rounded">
                {(
                  [
                    { id: 'all', label: 'All Divisions' },
                    { id: 'escort:female', label: 'Female escort' },
                    { id: 'dance:female', label: 'Female dancer' },
                    { id: 'spa', label: 'Spa service' },
                  ] as const
                ).map((item) => {
                  const isActiveTab =
                    item.id === 'all'
                      ? homeDivision === 'all'
                      : item.id === 'escort:female'
                      ? homeDivision.startsWith('escort') || homeDivision.includes('Escorts')
                      : item.id === 'dance:female'
                      ? homeDivision.startsWith('dance') || homeDivision === 'Dance'
                      : homeDivision.startsWith('spa') || homeDivision === 'Spa';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setHomeDivision(item.id);
                        setPreferredDivision(item.id);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                        isActiveTab
                          ? 'bg-[#F2B705] text-[#141414]'
                          : 'text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <Link
                to={
                  homeDivision === 'all'
                    ? '/search?verified=true'
                    : `/search?category=${encodeURIComponent(homeDivision)}`
                }
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#F2B705] hover:underline whitespace-nowrap"
              >
                <span>View all {getDivisionDisplayLabel(homeDivision).toLowerCase()}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Profiles' },
                { id: 'verified', label: 'Verified Photos' },
                { id: 'available', label: 'Available Today' },
                { id: 'individual', label: 'Independent' },
                { id: 'agency', label: 'Agencies' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  quickFilter === f.id
                    ? 'bg-[#F2B705] text-[#141414] border-[#F2B705] font-semibold'
                    : 'bg-[#1E1E1E] text-[#D4D4D4] border-[#333333] hover:border-[#F2B705]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProfiles.length === 0 ? (
              <div className="col-span-full bg-[#1E1E1E] border border-[#2E2E2E] rounded p-10 text-center text-sm text-[#B3B3B3]">
                No listings match this quick filter combination.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setHomeDivision('all');
                    setQuickFilter('all');
                  }}
                  className="text-[#F2B705] underline font-medium ml-1"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              featuredProfiles.map((profile) => <ProfileCard key={profile.id} profile={profile} />)
            )}
          </div>
        </section>

        {/* 5. Editorial Welcome Prose & Full A–Z Country/City Index (matching Screenshots 4–6) */}
        <section className="pt-6 border-t border-[#2B2B2B] space-y-6">
          <div className="space-y-3 text-sm text-[#D4D4D4] leading-relaxed">
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Welcome to SereneSpace, your premier international destination for verified Escort, Dance, and luxury hospitality specialists.
            </h2>
            <p>
              Our platform showcases a curated global directory of independent practitioners and boutique concierge agencies, each vetted for 18+ adulthood and voluntary personal consent. Whether you are arranging an executive dinner date, private cultural dance performance, or restorative wellness session in {featuredCity.name} or another international capital, you can browse transparently by city, language, and verified reviews.
            </p>
            <p>
              Use the interactive search bar or select any destination below to explore active listings across Asia-Pacific, the Middle East, Europe, and North America.
            </p>
          </div>

          {/* A-Z Country & Cities Index matching reference layout */}
          <div className="pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F2B705]">
                Full Index — {countries.length} Countries &amp; {cities.length} Cities
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadLocationsCsv(countries, cities)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F2B705] hover:bg-[#ffca2c] text-[#141414] rounded text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadLocationsTxt(countries, cities)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-[#F5F5F4] border border-[#383838] hover:border-[#F2B705] rounded text-xs font-medium transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#F2B705]" />
                  <span>Download TXT</span>
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-5 text-sm leading-relaxed">
              {sortedCountriesWithCities.map(({ country, countryCities }) => (
                <div
                  key={country.id}
                  className={countryCities.length > 4 ? 'w-full' : 'inline-block max-w-xl'}
                >
                  <Link
                    to={`/country/${country.slug}`}
                    onClick={() => {
                      setPreferredDivision('escort');
                      setSelectedLocation({ countrySlug: country.slug });
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-white hover:text-[#F2B705] mr-2"
                  >
                    <span aria-hidden="true">{COUNTRY_FLAGS[country.code] || '🌍'}</span>
                    <span>{country.name}</span>
                  </Link>
                  <span className="text-[#9E9E9E]">
                    {countryCities.map((city, idx) => (
                      <React.Fragment key={city.id}>
                        <Link
                          to={`/country/${country.slug}/${city.slug}`}
                          className="text-[#F2B705] hover:underline"
                        >
                          {city.name}
                        </Link>
                        {idx < countryCities.length - 1 && ', '}
                      </React.Fragment>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Recently Added, Agency Showcase & Moderated Reviews */}
        <section className="pt-8 border-t border-[#2B2B2B] grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#F2B705]">Freshly Updated</p>
                <h2 className="font-display text-3xl font-semibold text-white">
                  Recently Added Listings
                </h2>
              </div>
              <Link to="/agencies" className="text-xs font-medium text-[#F2B705] hover:underline">
                View Accredited Agencies ({agencies.length})
              </Link>
            </div>

            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded divide-y divide-[#2B2B2B]">
              {recentProfiles.map((p) => (
                <Link
                  key={p.id}
                  to={`/profile/${p.slug}`}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#252525] transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-18 bg-[#2A2A2A] rounded shrink-0 overflow-hidden">
                      <SafeImage
                        src={p.photos[0]}
                        alt={p.displayName}
                        fallbackTitle={p.displayName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-semibold text-white truncate">
                          {p.displayName}
                        </h3>
                        {p.verified && <ShieldCheck className="w-4 h-4 text-[#F2B705] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#B3B3B3] truncate">{p.headline}</p>
                      <p className="text-xs text-[#8E8E8E] mt-1">
                        {p.cityName}, {p.countryName} &middot; {p.languages.slice(0, 2).join(', ')}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-[#F2B705] shrink-0">
                    {p.hourlyRateLabel}
                  </span>
                </Link>
              ))}
            </div>

            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded overflow-hidden grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-5 h-44 sm:h-auto bg-[#262626]">
                <SafeImage
                  src={AGENCY_SUITE_IMAGE}
                  alt="Partner concierge hospitality suite"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#F2B705]">Boutique Houses</p>
                  <h3 className="font-display text-2xl font-semibold text-white mt-1">
                    Verified Partner Agencies
                  </h3>
                  <p className="mt-1.5 text-xs text-[#B3B3B3] leading-relaxed">
                    Authorized agencies represent multilingual escorts, dance performers, and wellness practitioners with central desk verification.
                  </p>
                </div>
                <Link
                  to="/agencies"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2B705] hover:underline"
                >
                  Explore Agencies <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#F2B705]">Moderated Feedback</p>
              <h2 className="font-display text-3xl font-semibold text-white">Recently Reviewed</h2>
            </div>
            <div className="space-y-4">
              {recentReviews.map((rev) => {
                const matchedProfile = profiles.find((p) => p.id === rev.profileId);
                return (
                <div
                  key={rev.id}
                  className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-5"
                >
                  <div className="flex items-center justify-between text-xs text-[#9E9E9E] mb-2">
                    <Link
                      to={`/profile/${matchedProfile?.slug || rev.profileId}`}
                      className="font-semibold text-white hover:text-[#F2B705]"
                    >
                      {rev.profileName}
                    </Link>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[#F2B705]">
                      <Star className="w-3.5 h-3.5 fill-[#F2B705] text-[#F2B705]" />
                      {rev.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white">{rev.title}</p>
                  <p className="mt-1.5 text-xs text-[#B3B3B3] leading-relaxed line-clamp-3">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <p className="mt-3 text-xs text-[#8E8E8E]">
                    {rev.authorName} {rev.authorVerified ? '· Verified Reviewer' : ''}
                  </p>
                </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. How It Works & Registration CTA */}
        <section className="pt-10 pb-14 border-t border-[#2B2B2B] space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6">
              <CheckCircle2 className="w-6 h-6 text-[#F2B705] mb-3" strokeWidth={1.75} />
              <h3 className="font-display text-2xl font-semibold text-white">
                01. 18+ Age &amp; Consent Screening
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#B3B3B3] leading-relaxed">
                Every profile requires confirmed adulthood (18+), personal consent attestation, and compliance review before verification.
              </p>
            </div>
            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6">
              <Globe2 className="w-6 h-6 text-[#F2B705] mb-3" strokeWidth={1.75} />
              <h3 className="font-display text-2xl font-semibold text-white">
                02. Direct Global Discovery
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#B3B3B3] leading-relaxed">
                Search across global capitals by Escort, Dance, availability, spoken languages, and moderated community reviews.
              </p>
            </div>
            <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-6">
              <Lock className="w-6 h-6 text-[#F2B705] mb-3" strokeWidth={1.75} />
              <h3 className="font-display text-2xl font-semibold text-white">
                03. Privacy &amp; Instant Reporting
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#B3B3B3] leading-relaxed">
                Private account identity records stay isolated from public pages, with rapid takedown reporting across all listings.
              </p>
            </div>
          </div>

          <div className="bg-[#1E1E1E] border border-[#3A3A3A] rounded-lg p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1.5">
                Join SereneSpace
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Create Your Verified Independent or Agency Listing
              </h2>
              <p className="mt-2.5 text-sm text-[#B3B3B3] leading-relaxed">
                {settings.safetyNotice}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/add-profile"
                className="px-6 py-3 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] text-sm font-semibold rounded transition-colors whitespace-nowrap"
              >
                List Now &gt;
              </Link>
              <Link
                to="/safety"
                className="px-6 py-3 border border-[#404040] hover:border-[#F2B705] text-white text-sm font-medium rounded transition-colors whitespace-nowrap"
              >
                Safety Standards
              </Link>
            </div>
          </div>
        </section>
      </div>

      <SubscribeModal
        open={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
        locationKey="global"
        locationLabel="Worldwide Directory Updates"
        onSubscribedChange={setIsSubscribedGlobal}
      />
    </div>
  );
}
