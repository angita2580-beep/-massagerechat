import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SEED_CATEGORIES } from '../data/catalogSeed';
import { getCategoryDivision } from '../lib/filters';
import type { CategoryItem } from '../types/directory';

interface SearchBarProps {
  compact?: boolean;
  initialQuery?: string;
  initialCountry?: string;
  initialCategory?: string;
  initialType?: string;
  onSearchSubmit?: (params: {
    q: string;
    country: string;
    city: string;
    category: string;
    type: string;
  }) => void;
}

export function SearchBar({
  compact = false,
  initialQuery = '',
  initialCountry = '',
  initialCategory = '',
  initialType = 'all',
  onSearchSubmit,
}: SearchBarProps) {
  const { countries, cities, categories } = useApp();
  const navigate = useNavigate();

  const [locationText, setLocationText] = useState(initialQuery);
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [selectedCity, setSelectedCity] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [accountType, setAccountType] = useState(initialType);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setLocationText(initialQuery);
    setSelectedCountry(initialCountry);
    setSelectedCity('');
    setCategory(initialCategory);
    setAccountType(initialType || 'all');
  }, [initialQuery, initialCountry, initialCategory, initialType]);

  const groupedCategories = useMemo(() => {
    const merged = new Map<string, CategoryItem>();
    [...SEED_CATEGORIES, ...categories].forEach((cat) => {
      if (!cat.active) return;
      merged.set(cat.name.trim().toLowerCase(), cat);
    });
    const all = Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
    return {
      escort: all.filter((c) => getCategoryDivision(c) === 'escort' && c.name.toLowerCase() !== 'escort'),
      dance: all.filter((c) => getCategoryDivision(c) === 'dance' && c.name.toLowerCase() !== 'dance'),
      spa: all.filter((c) => getCategoryDivision(c) === 'spa'),
    };
  }, [categories]);

  const suggestions = useMemo(() => {
    const q = locationText.trim().toLowerCase();
    if (!q) {
      return [
        ...cities.filter((c) => c.popular).slice(0, 5).map((c) => ({
          label: `${c.name}, ${c.countryName}`,
          countrySlug: c.countrySlug,
          citySlug: c.slug,
          kind: 'City',
        })),
        ...countries.slice(0, 3).map((c) => ({
          label: c.name,
          countrySlug: c.slug,
          citySlug: '',
          kind: 'Country',
        })),
      ];
    }
    const matchedCities = cities
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((c) => ({
        label: `${c.name}, ${c.countryName}`,
        countrySlug: c.countrySlug,
        citySlug: c.slug,
        kind: 'City',
      }));
    const matchedCountries = countries
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({
        label: c.name,
        countrySlug: c.slug,
        citySlug: '',
        kind: 'Country',
      }));
    return [...matchedCities, ...matchedCountries];
  }, [locationText, cities, countries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (onSearchSubmit) {
      onSearchSubmit({
        q: locationText,
        country: selectedCountry,
        city: selectedCity,
        category,
        type: accountType,
      });
      return;
    }
    const params = new URLSearchParams();
    if (locationText.trim()) params.set('q', locationText.trim());
    if (selectedCountry) params.set('country', selectedCountry);
    if (selectedCity) params.set('city', selectedCity);
    if (category) params.set('category', category);
    if (accountType && accountType !== 'all') params.set('type', accountType);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-[#1E1E1E] border border-[#333333] rounded ${
        compact ? 'p-2' : 'p-2.5'
      } relative`}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
        <div className="md:col-span-5 relative">
          <label className="sr-only" htmlFor="hero-location-search">
            Search city, country, or specialist
          </label>
          <div className="flex items-center h-11 px-3 bg-white border border-[#D4D4D4] rounded focus-within:border-[#F2B705]">
            <MapPin className="w-4 h-4 text-[#525252] shrink-0 mr-2" />
            <input
              id="hero-location-search"
              type="text"
              value={locationText}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setLocationText(e.target.value);
                setSelectedCity('');
                setSelectedCountry('');
                setShowSuggestions(true);
              }}
              placeholder="Your City, Country, or Name..."
              className="w-full bg-transparent text-sm text-[#141414] placeholder:text-[#737373] focus:outline-none"
            />
          </div>

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-30 bg-[#1E1E1E] border border-[#3A3A3A] shadow-xl max-h-64 overflow-y-auto rounded">
              {suggestions.map((item) => (
                <button
                  key={`${item.kind}-${item.countrySlug}-${item.citySlug}`}
                  type="button"
                  onMouseDown={() => {
                    setLocationText(item.label);
                    setSelectedCountry(item.countrySlug);
                    setSelectedCity(item.citySlug);
                    setShowSuggestions(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#2A2A2A] text-white border-b border-[#2B2B2B] last:border-b-0"
                >
                  <span>{item.label}</span>
                  <span className="text-xs text-[#F2B705]">{item.kind}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-3">
          <label className="sr-only" htmlFor="hero-category-select">
            Category
          </label>
          <select
            id="hero-category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3 bg-[#262626] border border-[#3A3A3A] rounded text-sm text-white focus:outline-none focus:border-[#F2B705]"
          >
            <option value="">All Categories</option>
            <optgroup label="Escort Services">
              <option value="escort">Escort (All)</option>
              {groupedCategories.escort.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Dance Styles">
              <option value="dance">Dance (All)</option>
              {groupedCategories.dance.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Spa &amp; Massage Services">
              <option value="spa">Spa service (All)</option>
              {groupedCategories.spa.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="sr-only" htmlFor="hero-type-select">
            Account Type
          </label>
          <select
            id="hero-type-select"
            value={accountType}
            onChange={(e) => setAccountType(e.target.value)}
            className="w-full h-11 px-3 bg-[#262626] border border-[#3A3A3A] rounded text-sm text-white focus:outline-none focus:border-[#F2B705]"
          >
            <option value="all">All Listings</option>
            <option value="individual">Individual</option>
            <option value="agency">Agency</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full h-11 px-4 bg-[#F2B705] hover:bg-[#DDA600] text-[#141414] text-sm font-semibold rounded inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Go &gt;</span>
          </button>
        </div>
      </div>
    </form>
  );
}
