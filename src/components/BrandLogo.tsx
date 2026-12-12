import { useEffect, useId, useRef, useState } from 'react';

interface BrandLogoProps {
  className?: string;
}

const LOGO_SRC = '/assets/aistudio/09fbf156-9ec9-4063-96a7-7422a278a445_171078cd.webp';

export function BrandLogo({ className = 'h-16 w-auto' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const goldFillId = `logo-gold-fill-${uid}`;
  const goldRimId = `logo-gold-rim-${uid}`;
  const silverFillId = `logo-silver-fill-${uid}`;
  const silverRimId = `logo-silver-rim-${uid}`;

  const massageRef = useRef<SVGTextElement>(null);
  const [rechatTargetWidth, setRechatTargetWidth] = useState<number>(692);

  useEffect(() => {
    let active = true;
    const syncWidth = () => {
      if (!active || !massageRef.current) return;
      const measured = massageRef.current.getComputedTextLength();
      if (measured > 100) {
        setRechatTargetWidth(Math.round(measured));
      }
    };

    syncWidth();
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(syncWidth);
    }

    return () => {
      active = false;
    };
  }, []);

  return (
    <span className={`relative inline-block select-none shrink-0 ${className}`}>
      <img
        src={LOGO_SRC}
        alt="Massage ReChat"
        referrerPolicy="no-referrer"
        className="h-full w-auto block opacity-0 pointer-events-none"
      />
      <img
        src={LOGO_SRC}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-contain logo-matte-key logo-slice-silhouette pointer-events-none"
      />
      <svg
        viewBox="0 0 1656 576"
        shapeRendering="geometricPrecision"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        <defs>
          {/* 24K Brushed Luxury Gold metallic gradient with diagonal sheen */}
          <linearGradient id={goldFillId} x1="12%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#FFF9D6" />
            <stop offset="18%" stopColor="#FBE07B" />
            <stop offset="44%" stopColor="#F2B705" />
            <stop offset="56%" stopColor="#C47F0C" />
            <stop offset="76%" stopColor="#FCE07A" />
            <stop offset="100%" stopColor="#A66506" />
          </linearGradient>

          {/* Chiseled dark bronze inner/outer bevel rim for gold */}
          <linearGradient id={goldRimId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7A4B00" />
            <stop offset="50%" stopColor="#2E1B00" />
            <stop offset="100%" stopColor="#140B00" />
          </linearGradient>

          {/* Polished Platinum-Chrome metallic gradient for crisp contrast */}
          <linearGradient id={silverFillId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="38%" stopColor="#F5F7FA" />
            <stop offset="54%" stopColor="#B8BFC9" />
            <stop offset="74%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#D6DBE4" />
          </linearGradient>

          {/* Dark obsidian chrome rim for razor-sharp silver edges */}
          <linearGradient id={silverRimId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#383B42" />
            <stop offset="100%" stopColor="#0E0F12" />
          </linearGradient>
        </defs>

        {/* Pass 1: Crisp 3D cast depth shadow (unfiltered, zero blur) */}
        <g aria-hidden="true" opacity="0.88">
          <text
            x="1265"
            y="250"
            textAnchor="middle"
            fontSize="174"
            letterSpacing="-1"
            fill="#070709"
            stroke="#070709"
            strokeWidth="7"
            strokeLinejoin="miter"
            strokeMiterlimit="3"
            className="logo-wordmark-serif"
          >
            Massage
          </text>
          <text
            x="1265"
            y="462"
            textAnchor="middle"
            fontSize="152"
            textLength={rechatTargetWidth}
            lengthAdjust="spacing"
            fill="#070709"
            stroke="#070709"
            strokeWidth="6.5"
            strokeLinejoin="miter"
            strokeMiterlimit="3"
            className="logo-wordmark-serif"
          >
            ReChat
          </text>
        </g>

        {/* Pass 2: Unfiltered foreground vector metallic wordmarks for maximum sharpness */}
        <text
          ref={massageRef}
          x="1265"
          y="244"
          textAnchor="middle"
          fontSize="174"
          letterSpacing="-1"
          fill={`url(#${goldFillId})`}
          stroke={`url(#${goldRimId})`}
          strokeWidth="3.5"
          strokeLinejoin="miter"
          strokeMiterlimit="3"
          paintOrder="stroke fill"
          className="logo-wordmark-serif"
        >
          Massage
        </text>
        <text
          x="1265"
          y="456"
          textAnchor="middle"
          fontSize="152"
          textLength={rechatTargetWidth}
          lengthAdjust="spacing"
          fill={`url(#${silverFillId})`}
          stroke={`url(#${silverRimId})`}
          strokeWidth="3"
          strokeLinejoin="miter"
          strokeMiterlimit="3"
          paintOrder="stroke fill"
          className="logo-wordmark-serif"
        >
          ReChat
        </text>
      </svg>
    </span>
  );
}
