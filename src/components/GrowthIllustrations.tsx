import React, { useState } from 'react';
import heroFirstVisitImg from '../assets/images/hero_first_visit_atyrau_1797861124353.jpg';
import cardRouteMapImg from '../assets/images/card_route_map_1797861124613.jpg';
import cardPartnerIncomeImg from '../assets/images/card_partner_income_1797861124057.jpg';
import cardCitiesGlobeImg from '../assets/images/card_cities_globe_1797861125508.jpg';
import cardGrantsFolderImg from '../assets/images/card_grants_folder_1797861125010.jpg';
import cardTeamShowcaseImg from '../assets/images/card_team_showcase_1797861126032.jpg';

export const GROWTH_ASSETS = {
  heroFirstVisit: heroFirstVisitImg,
  cardRouteMap: cardRouteMapImg,
  cardPartnerIncome: cardPartnerIncomeImg,
  cardCitiesGlobe: cardCitiesGlobeImg,
  cardGrantsFolder: cardGrantsFolderImg,
  cardTeamShowcase: cardTeamShowcaseImg,
};

interface IllustrationImgProps {
  src: string;
  alt: string;
  className?: string;
  blendLight?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Resilient image container: guarantees zero broken frames with styled fallback.
 */
export const IllustrationImg: React.FC<IllustrationImgProps> = ({
  src,
  alt,
  className = '',
  blendLight = false,
  fallback,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`flex items-center justify-center rounded-2xl bg-[#DBF5E9] dark:bg-[#123B32] text-[#007459] dark:text-[#6EE7B7] ${className}`}>
        {fallback || <GrowthLogoMark className="w-10 h-10" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${blendLight ? 'mix-blend-multiply dark:mix-blend-normal dark:rounded-2xl' : ''}`}
    />
  );
};

/** 6AI Rounded Emerald Logo Mark */
export const GrowthLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <div className={`inline-flex items-center justify-center rounded-[12px] bg-[#007459] text-white font-extrabold tracking-tight select-none shrink-0 shadow-sm ${className}`}>
    <span className="text-[15px] leading-none">6AI</span>
  </div>
);

/** Salon Lotus emblem used in the interactive client demo card */
export const SalonLotusIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#FFE8DC" />
    <path d="M32 16c4 7 6 14 0 24-6-10-4-17 0-24z" fill="#FF975C" />
    <path d="M32 40c-9-2-15-8-16-16 8 1 13 7 16 16z" fill="#FF975C" opacity="0.85" />
    <path d="M32 40c9-2 15-8 16-16-8 1-13 7-16 16z" fill="#FF975C" opacity="0.85" />
    <path d="M32 41c-10 1-17-2-20-8 8-1 15 2 20 8z" fill="#E87246" opacity="0.7" />
    <path d="M32 41c10 1 17-2 20-8-8-1-15 2-20 8z" fill="#E87246" opacity="0.7" />
    <rect x="20" y="43" width="24" height="3" rx="1.5" fill="#E87246" opacity="0.55" />
  </svg>
);

/** Продвижение — Megaphone, reactions, Telegram & rising chart */
export const MarketingMegaphoneArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-32' }) => (
  <svg viewBox="0 0 220 155" className={className} aria-hidden="true">
    <ellipse cx="118" cy="142" rx="82" ry="8" fill="#DBF5E9" />
    {/* Soft leaves */}
    <path d="M34 110c-12-8-18-24-10-34 10 2 22 14 22 30z" fill="#7CD09A" opacity="0.85" />
    <path d="M48 122c-16 0-26-10-24-20 10-2 24 6 28 18z" fill="#46AF7C" opacity="0.8" />
    <path d="M188 128c14-10 18-26 10-36-10 4-20 18-18 32z" fill="#7CD09A" opacity="0.85" />
    {/* Rising green bar chart */}
    <rect x="108" y="114" width="16" height="26" rx="4" fill="#6FD19D" />
    <rect x="130" y="99" width="16" height="41" rx="4" fill="#3AB582" />
    <rect x="152" y="84" width="16" height="56" rx="4" fill="#007459" />
    <path d="M104 94 Q138 82 172 56" fill="none" stroke="#FFC84A" strokeWidth="5" strokeLinecap="round" />
    <polygon points="178,51 163,53 171,65" fill="#FFC84A" />
    {/* Heart bubble */}
    <rect x="112" y="14" width="38" height="30" rx="10" fill="#FFE0DF" />
    <path d="M131 35c-5-4-9-8-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4-4 8-9 12z" fill="#E85B63" />
    {/* Like bubble */}
    <rect x="156" y="20" width="34" height="28" rx="10" fill="#E2EEFF" />
    <path d="M167 39v-8h3l3-6c1-1 3 0 3 2l-1 4h5c1 0 2 1 1 3l-2 5c0 1-1 2-2 2h-7v-2z" fill="#3B82F6" />
    {/* Telegram bubble */}
    <circle cx="148" cy="60" r="14" fill="#E2EEFF" />
    <path d="M140 60l14-6-3 13-4-4-7-3z" fill="#2CA5E0" />
    {/* Megaphone */}
    <g transform="translate(26,44) rotate(-18)">
      <rect x="16" y="42" width="12" height="32" rx="5" fill="#FF7B3D" />
      <path d="M12 20 L66 2 L66 56 L12 40 Z" fill="#FFFFFF" stroke="#DBE6E1" strokeWidth="2.5" />
      <path d="M10 20 L26 15 L26 45 L10 40 Z" fill="#FF975C" />
      <rect x="0" y="23" width="12" height="14" rx="4" fill="#FF7B3D" />
      <ellipse cx="66" cy="29" rx="9" ry="27" fill="#FF975C" stroke="#E87246" strokeWidth="2" />
      <ellipse cx="66" cy="29" rx="5" ry="18" fill="#122F33" opacity="0.2" />
    </g>
    {/* Sound rays */}
    <path d="M98 48l10-8M104 60l12-3M96 36l6-10" stroke="#FF975C" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

/** Академия 6AI — Laptop with smiling instructor, play button, open book */
export const AcademyLaptopArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-32' }) => (
  <svg viewBox="0 0 220 155" className={className} aria-hidden="true">
    <ellipse cx="112" cy="142" rx="86" ry="8" fill="#DBF5E9" />
    {/* Soft botanical leaves */}
    <path d="M24 128c-14-14-12-34 0-42 12 8 16 26 8 42z" fill="#6FD19D" />
    <path d="M36 134c-8-14-4-28 8-32 8 10 8 24 0 32z" fill="#3AB582" />
    {/* Laptop screen frame */}
    <rect x="44" y="22" width="142" height="92" rx="12" fill="#334C5C" />
    <rect x="51" y="29" width="128" height="76" rx="7" fill="#E2EEFF" />
    {/* Sky / studio wall inside screen */}
    <rect x="51" y="29" width="128" height="76" rx="7" fill="#EDF4FC" />
    <circle cx="80" cy="56" r="14" fill="#FF7B54" />
    <polygon points="77,50 88,56 77,62" fill="#FFFFFF" />
    {/* Instructor character inside screen */}
    <path d="M108 105c4-20 16-28 30-28s26 8 30 28z" fill="#E87246" />
    <path d="M126 78h24l-12 20z" fill="#FFFFFF" />
    <circle cx="138" cy="60" r="15" fill="#F6C5A2" />
    <path d="M123 58c0-11 7-17 15-17s15 6 15 17c-4-7-10-9-15-9s-11 2-15 9z" fill="#23373A" />
    <circle cx="133" cy="59" r="1.8" fill="#122F33" />
    <circle cx="143" cy="59" r="1.8" fill="#122F33" />
    <path d="M134 66q4 4 8 0" fill="none" stroke="#9B4A38" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M106 89l16-6" stroke="#F6C5A2" strokeWidth="6" strokeLinecap="round" />
    {/* Progress bar inside video */}
    <rect x="59" y="96" width="112" height="4" rx="2" fill="#C7D8EA" />
    <rect x="59" y="96" width="48" height="4" rx="2" fill="#007459" />
    <circle cx="107" cy="98" r="4.5" fill="#FFFFFF" stroke="#007459" strokeWidth="2" />
    {/* Laptop keyboard base */}
    <path d="M24 114h182l-10 14H34z" fill="#526C7D" />
    <rect x="88" y="116" width="54" height="4" rx="2" fill="#334C5C" />
    {/* Open book foreground */}
    <g transform="translate(106,96)">
      <path d="M4 18 Q28 4 50 18 L50 48 Q28 36 4 48 Z" fill="#FFF8E8" stroke="#E5B974" strokeWidth="2.5" />
      <path d="M50 18 Q74 4 98 18 L98 48 Q74 36 50 48 Z" fill="#FFFFFF" stroke="#E5B974" strokeWidth="2.5" />
      <line x1="14" y1="24" x2="40" y2="21" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="14" y1="32" x2="40" y2="29" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="21" x2="86" y2="24" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="29" x2="86" y2="32" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="18" x2="50" y2="48" stroke="#D9A452" strokeWidth="2.5" />
    </g>
  </svg>
);

/** Reusable compact section illustration switcher */
export const SectionIllustration: React.FC<{
  kind:
    | 'route'
    | 'chat'
    | 'income'
    | 'globe'
    | 'grants'
    | 'team'
    | 'marketing'
    | 'academy'
    | 'crm'
    | 'finance'
    | 'hiring'
    | 'automation'
    | 'legal'
    | 'roadmap'
    | 'ai'
    | 'events'
    | 'done';
  className?: string;
}> = ({ kind, className = 'w-20 h-20' }) => {
  switch (kind) {
    case 'route':
      return <IllustrationImg src={cardRouteMapImg} alt="Маршрут" className={`object-contain ${className}`} blendLight />;
    case 'income':
      return <IllustrationImg src={cardPartnerIncomeImg} alt="Доход" className={`object-contain ${className}`} blendLight />;
    case 'globe':
      return <IllustrationImg src={cardCitiesGlobeImg} alt="Города и страны" className={`object-contain ${className}`} blendLight />;
    case 'grants':
      return <IllustrationImg src={cardGrantsFolderImg} alt="Гранты и субсидии" className={`object-contain ${className}`} blendLight />;
    case 'team':
      return <IllustrationImg src={cardTeamShowcaseImg} alt="Команда" className={`object-contain ${className}`} blendLight />;
    case 'marketing':
      return <MarketingMegaphoneArt className={className} />;
    case 'academy':
      return <AcademyLaptopArt className={className} />;
    case 'chat':
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <rect x="28" y="8" width="64" height="84" rx="14" fill="#122F33" />
          <rect x="33" y="14" width="54" height="72" rx="10" fill="#F6F9F6" />
          <rect x="38" y="24" width="38" height="16" rx="8" fill="#E2EEFF" />
          <rect x="44" y="46" width="38" height="16" rx="8" fill="#DBF5E9" />
          <circle cx="76" cy="70" r="9" fill="#007459" />
          <path d="M72 70l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'automation':
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <circle cx="60" cy="50" r="40" fill="#DBF5E9" />
          <circle cx="34" cy="34" r="11" fill="#007459" />
          <circle cx="86" cy="34" r="11" fill="#8069DD" />
          <circle cx="60" cy="74" r="12" fill="#FF975C" />
          <path d="M44 38l31 0M39 43l16 22M81 43L65 65" stroke="#122F33" strokeWidth="3" strokeDasharray="4 3" />
          <circle cx="60" cy="48" r="10" fill="#FFFFFF" stroke="#007459" strokeWidth="3" />
          <path d="M56 48l3 3 5-6" fill="none" stroke="#007459" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'ai':
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <circle cx="60" cy="50" r="38" fill="#E2EEFF" />
          <circle cx="60" cy="50" r="24" fill="#007459" />
          <path d="M60 32l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#FFF1D5" />
          <circle cx="88" cy="26" r="6" fill="#FF975C" />
          <circle cx="30" cy="72" r="5" fill="#8069DD" />
        </svg>
      );
    case 'roadmap':
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <rect x="10" y="14" width="100" height="72" rx="18" fill="#FFF1D5" />
          <path d="M24 72 C46 72, 42 36, 68 36 C86 36, 84 26, 98 26" fill="none" stroke="#007459" strokeWidth="8" strokeLinecap="round" />
          <path d="M24 72 C46 72, 42 36, 68 36 C86 36, 84 26, 98 26" fill="none" stroke="#DBF5E9" strokeWidth="2.5" strokeDasharray="5 5" />
          <circle cx="24" cy="72" r="6" fill="#FF975C" />
          <circle cx="68" cy="36" r="6" fill="#8069DD" />
          <circle cx="96" cy="26" r="7" fill="#007459" />
        </svg>
      );
    case 'legal':
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <rect x="26" y="16" width="52" height="68" rx="10" fill="#E2EEFF" />
          <rect x="36" y="28" width="32" height="5" rx="2.5" fill="#9CB7E5" />
          <rect x="36" y="40" width="26" height="5" rx="2.5" fill="#9CB7E5" />
          <path d="M74 36l22 8v18c0 14-10 22-22 26-12-4-22-12-22-26V44z" fill="#007459" />
          <path d="M66 60l6 6 12-13" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'done':
    default:
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
          <circle cx="60" cy="52" r="36" fill="#DBF5E9" />
          <circle cx="60" cy="52" r="24" fill="#007459" />
          <path d="M49 52l8 8 15-17" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="26" cy="28" r="5" fill="#FF975C" />
          <circle cx="94" cy="30" r="6" fill="#FFC84A" />
          <circle cx="90" cy="78" r="4" fill="#8069DD" />
        </svg>
      );
  }
};
