import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, MapPin, Search } from 'lucide-react';
import { COUNTRY_FLAGS } from '../data/catalogSeed';
import { useApp } from '../context/AppContext';
import { downloadLocationsCsv, downloadLocationsTxt } from '../lib/exportLocations';

export function DestinationsPage() {
  const { countries, cities, profiles } = useApp();
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    document.title = 'International Countries & Cities Directory — SereneSpace';
  }, []);

  const regions = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const map = new Map<string, typeof countries>();

    for (const country of countries) {
      const countryCities = cities.filter((c) => c.countrySlug === country.slug);
      const matchesCountry =
        !q ||
        country.name.toLowerCase().includes(q) ||
        country.region.toLowerCase().includes(q) ||
        countryCities.some((city) => city.name.toLowerCase().includes(q));

      if (!matchesCountry) continue;
      const list = map.get(country.region) ?? [];
      list.push(country);
      map.set(country.region, list);
    }

    return Array.from(map.entries());
  }, [countries, cities, filterText]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-10 border-b border-[#2B2B2B] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#F2B705] mb-1.5">
            Global Location Index
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white">
            Countries &amp; Cities Directory
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#B3B3B3] max-w-2xl">
            Browse verified independent specialists and partner concierge agencies organized by country and metropolitan center.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
          <div className="w-full sm:w-64 md:w-72">
            <label htmlFor="dest-quick-filter" className="sr-only">
              Filter destinations
            </label>
            <div className="flex items-center h-11 px-3 bg-white border border-white rounded">
              <Search className="w-4 h-4 text-[#525252] mr-2 shrink-0" />
              <input
                id="dest-quick-filter"
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter country or city..."
                className="w-full text-sm text-[#141414] placeholder:text-[#737373] bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadLocationsCsv(countries, cities)}
              className="inline-flex items-center gap-1.5 h-11 px-3.5 bg-[#F2B705] hover:bg-[#ffca2c] text-[#141414] rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV ({countries.length}/{cities.length})</span>
            </button>
            <button
              type="button"
              onClick={() => downloadLocationsTxt(countries, cities)}
              className="inline-flex items-center gap-1.5 h-11 px-3.5 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-[#F5F5F4] border border-[#383838] hover:border-[#F2B705] rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#F2B705]" />
              <span>TXT</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-12 space-y-14">
        {regions.length === 0 ? (
          <div className="bg-[#1E1E1E] border border-[#2E2E2E] rounded p-10 text-center text-sm text-[#B3B3B3]">
            No destinations match &ldquo;{filterText}&rdquo;.
          </div>
        ) : (
          regions.map(([region, regionCountries]) => (
            <section key={region}>
              <h2 className="font-display text-3xl font-semibold text-white pb-4 border-b border-[#2B2B2B]">
                {region}
              </h2>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {regionCountries.map((country) => {
                  const countryCities = cities.filter((c) => c.countrySlug === country.slug);
                  const liveCount = profiles.filter((p) => p.countrySlug === country.slug).length;
                  return (
                    <div
                      key={country.id}
                      className="bg-[#1E1E1E] border border-[#2E2E2E] hover:border-[#F2B705] transition-colors rounded p-6"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <Link
                          to={`/country/${country.slug}`}
                          className="font-display text-2xl font-semibold text-white hover:text-[#F2B705] inline-flex items-center gap-2"
                        >
                          <span aria-hidden="true">{COUNTRY_FLAGS[country.code] || '🌍'}</span>
                          <span>{country.name}</span>
                        </Link>
                        <span className="font-mono-tabular text-xs text-[#F2B705]">
                          {Math.max(liveCount, country.listingCount)} listings
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#B3B3B3] leading-relaxed">
                        {country.heroSummary}
                      </p>

                      <div className="mt-5 pt-4 border-t border-[#2B2B2B] space-y-2">
                        {countryCities.map((city) => (
                          <Link
                            key={city.id}
                            to={`/country/${country.slug}/${city.slug}`}
                            className="flex items-center justify-between text-sm text-[#D4D4D4] hover:text-[#F2B705] py-1"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#F2B705]" />
                              {city.name}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
