import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, EyeOff, Heart, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage } from './SafeImage';
import type { ProfileItem } from '../types/directory';

export function HorizontalListingCard({ profile }: { profile: ProfileItem }) {
  const { countries, selectedLocation, isFavorite, toggleFavorite } = useApp();
  const visitorCountryCode = selectedLocation?.countrySlug
    ? countries.find((c) => c.slug === selectedLocation.countrySlug)?.code
    : undefined;
  const isPhotosHiddenForVisitor = Boolean(
    visitorCountryCode && profile.hiddenCountries?.includes(visitorCountryCode)
  );
  const favorited = isFavorite(profile.id);

  const photos = profile.photos.length > 0 ? profile.photos : [''];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const mainPhoto = photos[selectedIdx] ?? photos[0];
  const sideThumbs = photos.slice(0, 3);

  return (
    <article
      className={`rounded border p-4 sm:p-5 transition-colors ${
        profile.featured
          ? 'bg-[#262114] border-[#4B3D1A] hover:border-[#F2B705]'
          : 'bg-[#1E1E1E] border-[#2E2E2E] hover:border-[#F2B705]'
      }`}
    >
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start">
        {/* Left: Main Gold-Framed Photo + Vertical 3-Thumbnail Strip */}
        <div className="flex items-start gap-2 shrink-0 w-full sm:w-auto">
          <Link
            to={`/profile/${profile.slug}`}
            className="relative block w-40 sm:w-44 h-48 sm:h-52 border-2 border-[#F2B705] bg-[#141414] overflow-hidden shrink-0"
          >
            <SafeImage
              src={mainPhoto}
              alt={`${profile.displayName} in ${profile.cityName}`}
              fallbackTitle={profile.displayName}
              className={`w-full h-full object-cover ${isPhotosHiddenForVisitor ? 'blur-xl scale-110 opacity-40' : ''}`}
            />
            {isPhotosHiddenForVisitor && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center bg-black/55 text-[#F5F5F4]">
                <EyeOff className="w-5 h-5 text-[#F2B705] mb-1" />
                <span className="text-[11px] font-medium leading-tight">
                  Photos private in this region
                </span>
              </div>
            )}
            {profile.verified && (
              <span
                title="Verified Photo"
                className="absolute bottom-0 left-0 w-7 h-7 bg-[#141414]/85 border-t border-r border-[#F2B705]/40 text-[#F2B705] inline-flex items-center justify-center"
              >
                <Check className="w-4 h-4" strokeWidth={3} />
              </span>
            )}
          </Link>

          {sideThumbs.length > 0 && (
            <div className="flex flex-col gap-2 shrink-0">
              {sideThumbs.map((thumb, idx) => (
                <button
                  key={`${thumb}-${idx}`}
                  type="button"
                  disabled={isPhotosHiddenForVisitor}
                  onClick={() => {
                    if (!isPhotosHiddenForVisitor) setSelectedIdx(idx);
                  }}
                  aria-label={
                    isPhotosHiddenForVisitor
                      ? `Private photo ${idx + 1} of ${profile.displayName}`
                      : `Preview photo ${idx + 1} of ${profile.displayName}`
                  }
                  className={`relative w-14 h-14 sm:w-[62px] sm:h-[62px] border overflow-hidden bg-[#141414] transition-opacity ${
                    isPhotosHiddenForVisitor
                      ? 'border-[#333333] cursor-not-allowed opacity-70'
                      : selectedIdx === idx
                      ? 'border-[#F2B705] ring-1 ring-[#F2B705] cursor-pointer'
                      : 'border-[#9B7A19] opacity-80 hover:opacity-100 cursor-pointer'
                  }`}
                >
                  <SafeImage
                    src={thumb}
                    alt={`${profile.displayName} thumbnail ${idx + 1}`}
                    fallbackTitle={profile.displayName}
                    className={`w-full h-full object-cover ${
                      isPhotosHiddenForVisitor ? 'blur-lg scale-110 opacity-35' : ''
                    }`}
                  />
                  {isPhotosHiddenForVisitor && (
                    <span className="absolute inset-0 bg-black/50 inline-flex items-center justify-center">
                      <EyeOff className="w-3.5 h-3.5 text-[#F2B705]" />
                    </span>
                  )}
                  {!isPhotosHiddenForVisitor && profile.verified && (
                    <span
                      title="Verified Photo"
                      className="absolute bottom-0 left-0 w-4 h-4 bg-[#141414]/85 text-[#F2B705] inline-flex items-center justify-center"
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Title, Badges, Description & CTA */}
        <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/profile/${profile.slug}`}
                className="text-xl sm:text-2xl font-semibold text-white hover:text-[#F2B705] transition-colors truncate"
              >
                {profile.displayName}
              </Link>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#35322A] text-xs text-white font-mono-tabular">
                <Heart className="w-3 h-3 fill-white text-white" />
                {profile.reviewCount}
              </span>

              {profile.verified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#35322A] text-xs text-[#F2B705] font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#35322A] text-xs text-white font-mono-tabular">
                <Star className="w-3 h-3 fill-[#F2B705] text-[#F2B705]" />
                {profile.ratingAvg > 0 ? profile.ratingAvg.toFixed(1) : 'New'}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D4D4D4]">
              <span className="text-[#F2B705] font-medium">
                {profile.cityName}, {profile.countryName}
              </span>
              <span>&middot;</span>
              <span>{profile.accountType === 'agency' ? 'Agency' : 'Independent'}</span>
              <span>&middot;</span>
              <span className="font-mono-tabular text-white font-medium">
                {profile.hourlyRateLabel}
              </span>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-[#E5E5E5] leading-relaxed line-clamp-3">
              {profile.headline}. {profile.description}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B3B3B3]">
              <span className="text-[#9E9E9E]">Services:</span>
              {profile.categories.slice(0, 4).map((cat, idx) => (
                <span key={cat} className="text-[#F2B705]">
                  {cat}
                  {idx < Math.min(profile.categories.length, 4) - 1 ? ',' : ''}
                </span>
              ))}
              <span className="text-[#6B6B6B]">|</span>
              <span>Languages: {profile.languages.join(', ')}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              to={`/profile/${profile.slug}`}
              className="inline-flex items-center justify-center px-4 py-2 bg-[#3A3936] hover:bg-[#F2B705] text-[#F2B705] hover:text-[#141414] border border-[#52504A] hover:border-[#F2B705] rounded text-xs sm:text-sm font-semibold transition-colors"
            >
              See more &amp; contact
            </Link>
            <button
              type="button"
              onClick={() => toggleFavorite(profile.id, profile.displayName)}
              aria-pressed={favorited}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                favorited
                  ? 'bg-[#2D2614] border-[#F2B705] text-[#F2B705]'
                  : 'bg-[#191919] border-[#333333] text-[#D4D4D4] hover:border-[#F2B705] hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favorited ? 'fill-[#F2B705] text-[#F2B705]' : ''}`} />
              <span>{favorited ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
