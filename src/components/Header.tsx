import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Globe,
  LogIn,
  LogOut,
  Mars,
  Megaphone,
  Menu,
  Music,
  Palette,
  ShieldCheck,
  Sparkles,
  Transgender,
  UserCheck,
  Venus,
  X,
} from 'lucide-react';
import { type DirectoryDivision, useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import {
  applyGreyTheme,
  getSavedGreyThemeId,
  GREY_TEXTURE_THEMES,
} from '../lib/backgroundThemes';

export function Header() {
  const {
    firebaseUser,
    isAdmin,
    selectedLocation,
    preferredDivision,
    setPreferredDivision,
    uiLanguage,
    setUiLanguage,
    logout,
    notify,
  } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [texturesOpen, setTexturesOpen] = useState(false);
  const [activeBgTheme, setActiveBgTheme] = useState(() => getSavedGreyThemeId());
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const syncTheme = () => setActiveBgTheme(getSavedGreyThemeId());
    window.addEventListener('serenespace-bg-theme', syncTheme);
    return () => window.removeEventListener('serenespace-bg-theme', syncTheme);
  }, []);

  const isEs = uiLanguage === 'es';

  const navItems = [
    { label: isEs ? 'Directorio' : 'Directory', to: '/search' },
    { label: isEs ? 'Destinos' : 'Destinations', to: '/destinations' },
    { label: isEs ? 'Agencias' : 'Agencies', to: '/agencies' },
    { label: isEs ? 'Publicar Perfil' : 'Add Profile', to: '/add-profile' },
    { label: isEs ? 'Seguridad' : 'Safety', to: '/safety' },
    { label: isEs ? 'Contacto' : 'Contact & Support', to: '/contact' },
    isAdmin
      ? { label: isEs ? 'Admin' : 'Admin', to: '/admin' }
      : { label: isEs ? 'Panel' : 'Dashboard', to: '/dashboard' },
  ];

  const isActive = (path: string) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSelectDivision = (div: DirectoryDivision) => {
    setPreferredDivision(div);
    setMenuOpen(false);
    const isOnLocationView =
      location.pathname.startsWith('/country/') ||
      (location.pathname === '/' && Boolean(selectedLocation?.countrySlug));

    if (!isOnLocationView) {
      if (selectedLocation?.countrySlug) {
        navigate(
          selectedLocation.citySlug
            ? `/country/${selectedLocation.countrySlug}/${selectedLocation.citySlug}`
            : `/country/${selectedLocation.countrySlug}`
        );
      } else {
        navigate(`/search?category=${encodeURIComponent(div)}`);
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-site-textured border-b border-[#3A3C42]">
      <div className="w-full pl-1 pr-2 sm:pl-3 sm:pr-4 py-1.5 min-h-[74px] sm:min-h-[88px] lg:min-h-[98px] flex items-center justify-between gap-4">
        {/* Left: Wide horizontal Massage ReChat logo */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="inline-flex items-center shrink-0 py-0.5"
        >
          <BrandLogo className="h-[64px] sm:h-[78px] lg:h-[88px] w-auto" />
        </Link>

        {/* Right: Clean Minimal Top-Right Menu Trigger */}
        <div ref={menuContainerRef} className="flex items-center self-stretch shrink-0">
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={`inline-flex items-center justify-center w-11 h-12 sm:h-14 rounded transition-colors cursor-pointer ${
              menuOpen
                ? 'bg-[#232323] text-[#F2B705]'
                : 'text-[#F2B705] hover:bg-[#35373D]'
            }`}
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Right-Side Gold-Accented Dropdown Drawer */}
          {menuOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 top-[74px] sm:top-[88px] lg:top-[98px] bg-black/55 z-40"
              />
              <div
                role="menu"
                aria-label="Quick directory menu"
                className="absolute right-0 top-full z-50 w-72 sm:w-80 bg-[#232323] border-l border-b border-[#343434] shadow-2xl divide-y divide-[#333333] max-h-[calc(100vh-6rem)] overflow-y-auto"
              >
                {/* 1. Sign In / Account */}
                {!firebaseUser ? (
                  <Link
                    to="/auth"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3.5 px-6 py-4 text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] transition-colors"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>{isEs ? 'INICIAR SESIÓN' : 'SIGN IN'}</span>
                  </Link>
                ) : (
                  <div className="divide-y divide-[#333333]">
                    <Link
                      to={isAdmin ? '/admin' : '/dashboard'}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3.5 px-6 py-4 text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] transition-colors"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>{isAdmin ? (isEs ? 'PANEL ADMIN' : 'ADMIN PANEL') : isEs ? 'MI PANEL' : 'MY DASHBOARD'}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void logout();
                      }}
                      className="w-full flex items-center gap-3.5 px-6 py-3.5 text-left text-xs font-medium tracking-wide text-[#D4D4D4] hover:bg-[#2C2C2C] hover:text-[#F2B705] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>{isEs ? 'CERRAR SESIÓN' : 'SIGN OUT'}</span>
                    </button>
                  </div>
                )}

                {/* 2. Division Options: FEMALE, MALE, TRANSGENDER, DANCE */}
                <button
                  type="button"
                  onClick={() => handleSelectDivision('escort:female')}
                  className="w-full flex items-center gap-3.5 px-6 py-4 text-left text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer transition-colors"
                >
                  <Venus className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'MUJERES' : 'FEMALE'}</span>
                  {(preferredDivision === 'Female Escorts' || preferredDivision === 'escort:female') && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDivision('escort:male')}
                  className="w-full flex items-center gap-3.5 px-6 py-4 text-left text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer transition-colors"
                >
                  <Mars className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'HOMBRES' : 'MALE'}</span>
                  {(preferredDivision === 'Male Escorts' || preferredDivision === 'escort:male') && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDivision('escort:transgender')}
                  className="w-full flex items-center gap-3.5 px-6 py-4 text-left text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer transition-colors"
                >
                  <Transgender className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'TRANSGÉNERO' : 'TRANSGENDER'}</span>
                  {(preferredDivision === 'Transgender Escorts' ||
                    preferredDivision === 'escort:transgender') && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDivision('dance:female')}
                  className="w-full flex items-center gap-3.5 px-6 py-4 text-left text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer transition-colors"
                >
                  <Music className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'BAILARINES' : 'DANCE ARTISTS'}</span>
                  {(preferredDivision === 'Dance' ||
                    preferredDivision === 'dance' ||
                    preferredDivision === 'dance:female') && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectDivision('spa')}
                  className="w-full flex items-center gap-3.5 px-6 py-4 text-left text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'SERVICIOS DE SPA' : 'SPA SERVICE'}</span>
                  {(preferredDivision === 'Spa' ||
                    preferredDivision === 'spa' ||
                    preferredDivision.startsWith('spa:')) && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block ml-1" />
                  )}
                </button>

                {/* 3. What's New */}
                <Link
                  to="/search?sort=newest"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3.5 px-6 py-4 text-sm font-medium tracking-wide text-[#F2B705] hover:bg-[#2C2C2C] transition-colors"
                >
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>{isEs ? 'NOVEDADES' : "WHAT'S NEW"}</span>
                </Link>

                {/* Site Navigation Links (visible on all screen sizes) */}
                <div className="divide-y divide-[#333333]">
                  {navItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-3.5 px-6 py-3.5 text-sm font-medium hover:bg-[#2C2C2C] ${
                        isActive(item.to)
                          ? 'text-[#F2B705]'
                          : 'text-[#D4D4D4] hover:text-[#F2B705]'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0 text-[#9E9E9E]" />
                      <span className="uppercase">{item.label}</span>
                    </Link>
                  ))}
                </div>

                {/* 4. Languages Header + English / Español */}
                <div className="divide-y divide-[#333333]">
                  <div className="flex items-center gap-3.5 px-6 py-3.5 text-sm font-medium tracking-wide text-[#E5E5E5]">
                    <Globe className="w-4 h-4 shrink-0 text-[#B3B3B3]" />
                    <span>{isEs ? 'IDIOMAS' : 'LANGUAGES'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUiLanguage('en');
                      setMenuOpen(false);
                      notify('Language set to English.', 'info');
                    }}
                    className="w-full flex items-center gap-3 pl-14 pr-6 py-3.5 text-left text-sm text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer"
                  >
                    <span>
                      English{uiLanguage === 'en' ? ' (active)' : ''}
                    </span>
                    {uiLanguage === 'en' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUiLanguage('es');
                      setMenuOpen(false);
                      notify('Idioma configurado en Español.', 'info');
                    }}
                    className="w-full flex items-center gap-3 pl-14 pr-6 py-3.5 text-left text-sm text-[#F2B705] hover:bg-[#2C2C2C] cursor-pointer"
                  >
                    <span>
                      Español{uiLanguage === 'es' ? ' (active)' : ''}
                    </span>
                    {uiLanguage === 'es' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F2B705] inline-block" />
                    )}
                  </button>
                </div>

                {/* 5. 10 Grey Textured Background Presets */}
                <div className="divide-y divide-[#333333]">
                  <button
                    type="button"
                    onClick={() => setTexturesOpen((v) => !v)}
                    className="w-full flex items-center justify-between px-6 py-3.5 text-sm font-medium tracking-wide text-[#E5E5E5] hover:bg-[#2C2C2C] cursor-pointer"
                  >
                    <span className="flex items-center gap-3.5">
                      <Palette className="w-4 h-4 shrink-0 text-[#F2B705]" />
                      <span>GREY TEXTURES (10)</span>
                    </span>
                    <span className="text-xs text-[#F2B705]">{texturesOpen ? '−' : '+'}</span>
                  </button>

                  {texturesOpen && (
                    <div className="p-3 bg-[#1D1E22] space-y-1.5">
                      {GREY_TEXTURE_THEMES.map((theme) => {
                        const selected = activeBgTheme === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              const applied = applyGreyTheme(theme.id);
                              setActiveBgTheme(applied);
                              window.dispatchEvent(new Event('serenespace-bg-theme'));
                              notify(`Background set: ${theme.name}`, 'info');
                            }}
                            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded text-left text-xs border transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#F2B705] bg-[#2B2718] text-white'
                                : 'border-[#333333] hover:border-[#666666] text-[#D4D4D4]'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded shrink-0 border border-[#525252] bg-tex-${theme.id}`}
                            />
                            <span className="flex-1 min-w-0">
                              <span className="block font-medium truncate">{theme.name}</span>
                              <span className="block text-[10px] text-[#9E9E9E]">
                                {theme.styleLabel} · {theme.baseHex}
                              </span>
                            </span>
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-[#F2B705] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
