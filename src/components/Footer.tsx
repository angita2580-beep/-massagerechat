import { Link } from 'react-router-dom';
import { Hand } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { uiLanguage } = useApp();
  const isEs = uiLanguage === 'es';
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#111111] text-[#D4D4D4] border-t border-[#2A2A2A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Horizontal Gold Navigation Links + Anti-Trafficking Callout */}
        <div className="pb-6 border-b border-[#262626] space-y-4">
          <nav
            aria-label="Footer primary links"
            className="flex flex-wrap items-center gap-y-2 text-sm text-[#F2B705]"
          >
            <Link to="/safety" className="hover:underline pr-4 border-r border-[#333333]">
              {isEs ? 'Acerca de' : 'About'}
            </Link>
            <Link to="/destinations" className="hover:underline px-4 border-r border-[#333333]">
              {isEs ? 'Destinos' : 'Destinations'}
            </Link>
            <Link to="/add-profile" className="hover:underline px-4 border-r border-[#333333]">
              {isEs ? 'Publicar Anuncio' : 'Advertise Escort & Dance'}
            </Link>
            <Link to="/dashboard" className="hover:underline px-4 border-r border-[#333333]">
              {isEs ? 'Ayuda para Anunciantes' : 'Help for Advertisers'}
            </Link>
            <Link to="/safety#verification" className="hover:underline px-4 border-r border-[#333333]">
              {isEs ? 'Guía de Reservas' : 'Guide to Booking'}
            </Link>
            <Link to="/agencies" className="hover:underline pl-4">
              {isEs ? 'Agencias Verificadas' : 'Verified Agencies'}
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-y-2 text-sm text-[#F2B705]">
            <Link to="/search" className="hover:underline pr-4 border-r border-[#333333]">
              {isEs ? 'Búsqueda Avanzada' : 'Advanced Directory Search'}
            </Link>
            <Link
              to="/safety#anti-trafficking"
              className="inline-flex items-center gap-2 pl-4 hover:underline"
            >
              <Hand className="w-4 h-4 text-[#DC2626] fill-[#DC2626]" />
              <span>{isEs ? 'Alto a la Trata de Personas' : 'Stop Human Trafficking'}</span>
            </Link>
          </div>
        </div>

        {/* Consenting Adults Compliance Statement & Bottom Legal Links */}
        <div className="space-y-3 text-xs leading-relaxed text-[#E5E5E5]">
          <p className="max-w-6xl">
            This website only allows adult individuals (18+) to advertise their time, dance artistry,
            wellness services, and companionship to other consenting adults. We do not provide a
            booking service nor arrange meetings. Any price indicated relates to time only and
            nothing else. Any lawful arrangement between consenting adults is a private matter
            between them. In jurisdictions where such advertising is restricted, it is your
            responsibility to comply with local laws.
          </p>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#A3A3A3]">
            <span>&copy; {year} SereneSpace</span>
            <span className="text-[#404040]">&middot;</span>
            <Link to="/legal#terms" className="text-[#F2B705] hover:underline">
              {isEs ? 'Términos de Uso' : 'Terms of Use'}
            </Link>
            <span className="text-[#404040]">|</span>
            <Link to="/legal#privacy" className="text-[#F2B705] hover:underline">
              {isEs ? 'Privacidad' : 'Privacy Policy'}
            </Link>
            <span className="text-[#404040]">|</span>
            <Link to="/legal#cookies" className="text-[#F2B705] hover:underline">
              GDPR &amp; Cookies
            </Link>
            <span className="text-[#404040]">|</span>
            <Link to="/contact" className="text-[#F2B705] hover:underline">
              {isEs ? 'Contacto y Retiros' : 'Contact & Takedown'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
