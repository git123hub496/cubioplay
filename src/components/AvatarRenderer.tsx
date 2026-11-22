import React from 'react';
import { AvatarConfig, EyeStyle, HatStyle, TrailStyle } from '../types';
import { getAvatarBodyPalette } from '../services/avatarStyle';

interface AvatarRendererProps {
  avatar: AvatarConfig;
  size?: number;
  squashX?: number;
  squashY?: number;
  isMoving?: boolean;
  facing?: 'left' | 'right';
  className?: string;
}

export const AvatarFaceSvg: React.FC<{
  eyeStyle: EyeStyle;
  inkColor?: string;
  catchlightColor?: string;
  className?: string;
}> = ({
  eyeStyle,
  inkColor = '#162436',
  catchlightColor = '#ffffff',
  className = 'w-full h-full',
}) => {
  return (
    <svg viewBox="0 0 64 42" className={className} fill="none">
      {eyeStyle === 'normal' && (
        <>
          <path d="M 10 24 C 10 10.5, 23.5 10.5, 23.5 24 Q 16.75 21.8, 10 24 Z" fill={inkColor} />
          <circle cx="14.5" cy="17.2" r="2.6" fill={catchlightColor} />
          <path d="M 40.5 24 C 40.5 10.5, 54 10.5, 54 24 Q 47.25 21.8, 40.5 24 Z" fill={inkColor} />
          <circle cx="45" cy="17.2" r="2.6" fill={catchlightColor} />
          <path
            d="M 25.5 22.5 C 26 29.5, 38 29.5, 38.5 22.5"
            stroke={inkColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      )}

      {eyeStyle === 'happy' && (
        <>
          <path d="M 10.5 22 Q 16.5 13 22.5 22" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 41.5 22 Q 47.5 13 53.5 22" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 24 23 C 24 31, 40 31, 40 23 Z" fill={inkColor} />
          <path d="M 28.5 27.5 Q 32 25.5 35.5 27.5 Q 32 29.5 28.5 27.5 Z" fill="#fb7185" />
        </>
      )}

      {eyeStyle === 'wink' && (
        <>
          <path d="M 10 24 C 10 10.5, 23.5 10.5, 23.5 24 Q 16.75 21.8, 10 24 Z" fill={inkColor} />
          <circle cx="14.5" cy="17.2" r="2.6" fill={catchlightColor} />
          <path d="M 41 21 Q 47.5 15 54 21" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
          <path
            d="M 25.5 23 C 26.5 29.5, 37.5 29.5, 38.5 23"
            stroke={inkColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      )}

      {eyeStyle === 'kawaii' && (
        <>
          <ellipse cx="13" cy="27.5" rx="4.5" ry="2.4" fill="#fb7185" fillOpacity="0.6" />
          <ellipse cx="51" cy="27.5" rx="4.5" ry="2.4" fill="#fb7185" fillOpacity="0.6" />
          <ellipse cx="17" cy="19" rx="6.2" ry="7.2" fill={inkColor} />
          <circle cx="15" cy="16.2" r="2.4" fill={catchlightColor} />
          <circle cx="19.2" cy="21.2" r="1.2" fill={catchlightColor} />
          <ellipse cx="47" cy="19" rx="6.2" ry="7.2" fill={inkColor} />
          <circle cx="45" cy="16.2" r="2.4" fill={catchlightColor} />
          <circle cx="49.2" cy="21.2" r="1.2" fill={catchlightColor} />
          <path d="M 27 25 Q 32 29.5 37 25" stroke={inkColor} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'starry' && (
        <>
          <ellipse cx="17" cy="19" rx="6.5" ry="7.2" fill={inkColor} />
          <polygon
            points="17,13.5 18.6,17.2 22.5,17.5 19.4,20 20.4,23.8 17,21.6 13.6,23.8 14.6,20 11.5,17.5 15.4,17.2"
            fill="#facc15"
          />
          <ellipse cx="47" cy="19" rx="6.5" ry="7.2" fill={inkColor} />
          <polygon
            points="47,13.5 48.6,17.2 52.5,17.5 49.4,20 50.4,23.8 47,21.6 43.6,23.8 44.6,20 41.5,17.5 45.4,17.2"
            fill="#facc15"
          />
          <path d="M 25 24.5 C 26 30.5, 38 30.5, 39 24.5" stroke={inkColor} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'love' && (
        <>
          <path
            d="M 17 26 C 17 26, 9.5 21.2, 9.5 16 C 9.5 12.8, 12.2 11, 14.7 12.2 C 16 12.8, 17 14.2, 17 14.2 C 17 14.2, 18 12.8, 19.3 12.2 C 21.8 11, 24.5 12.8, 24.5 16 C 24.5 21.2, 17 26, 17 26 Z"
            fill="#e11d48"
          />
          <circle cx="13.8" cy="15.2" r="1.6" fill="#ffffff" fillOpacity="0.85" />
          <path
            d="M 47 26 C 47 26, 39.5 21.2, 39.5 16 C 39.5 12.8, 42.2 11, 44.7 12.2 C 46 12.8, 47 14.2, 47 14.2 C 47 14.2, 48 12.8, 49.3 12.2 C 51.8 11, 54.5 12.8, 54.5 16 C 54.5 21.2, 47 26, 47 26 Z"
            fill="#e11d48"
          />
          <circle cx="43.8" cy="15.2" r="1.6" fill="#ffffff" fillOpacity="0.85" />
          <path d="M 26 24.5 C 27 30, 37 30, 38 24.5" stroke={inkColor} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'cat' && (
        <>
          <circle cx="17" cy="18.5" r="5.5" fill={inkColor} />
          <circle cx="15.2" cy="16.8" r="2" fill={catchlightColor} />
          <circle cx="47" cy="18.5" r="5.5" fill={inkColor} />
          <circle cx="45.2" cy="16.8" r="2" fill={catchlightColor} />
          <path
            d="M 24.5 24 Q 28.2 28.5 32 24.5 Q 35.8 28.5 39.5 24"
            stroke={inkColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path d="M 6 22 L 11 23 M 6 26 L 11 25.5" stroke={inkColor} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M 58 22 L 53 23 M 58 26 L 53 25.5" stroke={inkColor} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.7" />
        </>
      )}

      {eyeStyle === 'surprised' && (
        <>
          <circle cx="17" cy="18" r="6.5" fill="#ffffff" stroke={inkColor} strokeWidth="2.5" />
          <circle cx="17" cy="18" r="3" fill={inkColor} />
          <circle cx="15.8" cy="16.8" r="1.1" fill="#ffffff" />
          <circle cx="47" cy="18" r="6.5" fill="#ffffff" stroke={inkColor} strokeWidth="2.5" />
          <circle cx="47" cy="18" r="3" fill={inkColor} />
          <circle cx="45.8" cy="16.8" r="1.1" fill="#ffffff" />
          <ellipse cx="32" cy="28.5" rx="3.5" ry="4.5" fill={inkColor} />
        </>
      )}

      {eyeStyle === 'sleepy' && (
        <>
          <path d="M 10.5 20 C 12 25, 22 25, 23.5 20" stroke={inkColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 40.5 20 C 42 25, 52 25, 53.5 20" stroke={inkColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 12 18.5 L 22 18.5" stroke={inkColor} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
          <path d="M 42 18.5 L 52 18.5" stroke={inkColor} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
          <ellipse cx="32" cy="27.5" rx="2.6" ry="2.2" fill={inkColor} />
        </>
      )}

      {eyeStyle === 'dizzy' && (
        <>
          <circle cx="17" cy="18.5" r="6.2" fill="#ffffff" stroke={inkColor} strokeWidth="2.2" />
          <path
            d="M 17 18.5 C 17 17, 19 17, 19 18.5 C 19 20.5, 15 20.5, 15 18 C 15 15, 21 15, 21 18.5"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="47" cy="18.5" r="6.2" fill="#ffffff" stroke={inkColor} strokeWidth="2.2" />
          <path
            d="M 47 18.5 C 47 17, 49 17, 49 18.5 C 49 20.5, 45 20.5, 45 18 C 45 15, 51 15, 51 18.5"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M 24 27 Q 28 24 32 27 Q 36 30 40 27" stroke={inkColor} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'angry' && (
        <>
          <path d="M 10 13 L 23 18" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 54 13 L 41 18" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="17" cy="22" rx="4.5" ry="4.2" fill={inkColor} />
          <circle cx="15.8" cy="20.8" r="1.4" fill={catchlightColor} />
          <ellipse cx="47" cy="22" rx="4.5" ry="4.2" fill={inkColor} />
          <circle cx="45.8" cy="20.8" r="1.4" fill={catchlightColor} />
          <path d="M 26 28.5 Q 32 24.5 38 28.5" stroke={inkColor} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'shades' && (
        <>
          <rect x="7" y="13" width="21" height="12" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <rect x="36" y="13" width="21" height="12" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <rect x="27" y="15.5" width="10" height="3.2" fill="#0f172a" />
          <path d="M 11 16 L 16 22 M 40 16 L 45 22" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 27 28 Q 33 30.5 39 26.5" stroke={inkColor} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'gamer' && (
        <>
          <rect x="8" y="13" width="48" height="14" rx="6" fill="#082f49" stroke="#22d3ee" strokeWidth="2.4" />
          <rect x="13" y="18.2" width="38" height="3.8" rx="1.9" fill="#67e8f9" />
          <path d="M 27 30.5 Q 32 32.5 37 30" stroke={inkColor} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'cyclops' && (
        <>
          <circle cx="32" cy="18" r="10.5" fill="#ffffff" stroke={inkColor} strokeWidth="2.6" />
          <circle cx="32" cy="18" r="6" fill="#ef4444" />
          <circle cx="32" cy="18" r="2.8" fill="#450a0a" />
          <circle cx="29.5" cy="15.5" r="2.2" fill="#ffffff" />
          <path d="M 26 30.5 Q 32 34 38 30.5" stroke={inkColor} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'monocle' && (
        <>
          <path d="M 10 23 C 10 11, 23 11, 23 23 Q 16.5 21, 10 23 Z" fill={inkColor} />
          <circle cx="14.5" cy="16.8" r="2.4" fill={catchlightColor} />
          <circle cx="46.5" cy="18.5" r="7.5" fill="#fef9c3" fillOpacity="0.35" stroke="#eab308" strokeWidth="2.4" />
          <circle cx="46.5" cy="18.5" r="4.2" fill={inkColor} />
          <circle cx="45" cy="17" r="1.5" fill={catchlightColor} />
          <path d="M 53.5 21 Q 56 28 53 35" stroke="#eab308" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 24 27 Q 28 24 32 27 Q 36 24 40 27" stroke={inkColor} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {eyeStyle === 'robot' && (
        <>
          <rect x="8" y="12.5" width="48" height="14" rx="5" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="14" y="16.5" width="11" height="6" rx="2.5" fill="#34d399" />
          <rect x="39" y="16.5" width="11" height="6" rx="2.5" fill="#34d399" />
          <rect x="24" y="29" width="16" height="4" rx="2" fill="#0f172a" />
          <line x1="28" y1="29" x2="28" y2="33" stroke="#34d399" strokeWidth="1.4" />
          <line x1="32" y1="29" x2="32" y2="33" stroke="#34d399" strokeWidth="1.4" />
          <line x1="36" y1="29" x2="36" y2="33" stroke="#34d399" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};

export const AvatarHatSvg: React.FC<{
  hat: HatStyle;
  customHatImg?: string;
  className?: string;
}> = ({ hat, customHatImg, className = 'w-full h-full drop-shadow' }) => {
  if (customHatImg) {
    return <img src={customHatImg} alt={hat} className="w-full h-full object-contain drop-shadow" />;
  }

  switch (hat) {
    case 'crown':
      return (
        <svg viewBox="0 0 40 22" className={className}>
          <polygon points="4,19 36,19 34,6 26,14 20,4 14,14 6,6" fill="#fbbf24" stroke="#d97706" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="20" cy="5.5" r="2" fill="#ef4444" />
          <circle cx="7" cy="7.5" r="1.5" fill="#3b82f6" />
          <circle cx="33" cy="7.5" r="1.5" fill="#10b981" />
        </svg>
      );
    case 'tophat':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <rect x="10" y="2" width="20" height="15" rx="2" fill="#1f2937" stroke="#111827" strokeWidth="1.5" />
          <rect x="10" y="13" width="20" height="4" fill="#ef4444" />
          <rect x="4" y="17" width="32" height="4" rx="2" fill="#1f2937" />
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <path d="M 8 16 Q 20 3 32 16 Z" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" />
          <rect x="3" y="14" width="13" height="3.2" rx="1.6" fill="#1d4ed8" />
          <circle cx="20" cy="9" r="1.8" fill="#ffffff" />
        </svg>
      );
    case 'horns':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <path d="M 8 17 Q 6 4 3 6 Q 6 12 12 17 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
          <path d="M 32 17 Q 34 4 37 6 Q 34 12 28 17 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
        </svg>
      );
    case 'halo':
      return (
        <svg viewBox="0 0 40 16" className={className}>
          <ellipse cx="20" cy="8" rx="14" ry="4" fill="none" stroke="#facc15" strokeWidth="3.2" />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 6 18 A 14 14 0 0 1 34 18" fill="none" stroke="#06b6d4" strokeWidth="3" strokeLinecap="round" />
          <rect x="3" y="13" width="5.5" height="10" rx="2.5" fill="#0891b2" />
          <rect x="31.5" y="13" width="5.5" height="10" rx="2.5" fill="#0891b2" />
        </svg>
      );
    case 'ninja':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <rect x="4" y="10" width="32" height="5.5" rx="2.5" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
          <polygon points="34,12 40,8 38,15" fill="#dc2626" />
          <polygon points="34,14 39,17 35,19" fill="#ef4444" />
        </svg>
      );
    case 'catears':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <path d="M 6 18 L 10 4 L 18 16 Z" fill="#334155" stroke="#1e293b" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M 8.5 16 L 10.5 8 L 15 15 Z" fill="#fda4af" />
          <path d="M 34 18 L 30 4 L 22 16 Z" fill="#334155" stroke="#1e293b" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M 31.5 16 L 29.5 8 L 25 15 Z" fill="#fda4af" />
        </svg>
      );
    case 'bunny':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <ellipse cx="14" cy="11" rx="4" ry="9" transform="rotate(-8 14 11)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          <ellipse cx="14" cy="11" rx="2" ry="6" transform="rotate(-8 14 11)" fill="#fda4af" />
          <ellipse cx="26" cy="11" rx="4" ry="9" transform="rotate(8 26 11)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          <ellipse cx="26" cy="11" rx="2" ry="6" transform="rotate(8 26 11)" fill="#fda4af" />
        </svg>
      );
    case 'wizard':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <ellipse cx="20" cy="19" rx="17" ry="3.5" fill="#4338ca" stroke="#312e81" strokeWidth="1" />
          <path d="M 10 18 Q 16 6 24 2 Q 22 10 30 18 Z" fill="#4f46e5" stroke="#312e81" strokeWidth="1" />
          <path d="M 11 18 Q 20 16 29 18 L 28 15 Q 20 13.5 12 15 Z" fill="#facc15" />
          <circle cx="19" cy="9" r="1.4" fill="#fef08a" />
          <circle cx="24" cy="12" r="1" fill="#fef08a" />
        </svg>
      );
    case 'party':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <polygon points="12,19 20,3 28,19" fill="#ec4899" stroke="#be185d" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M 14.5 14 L 25.5 14" stroke="#facc15" strokeWidth="2.4" />
          <path d="M 16.5 9.5 L 23.5 9.5" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx="20" cy="3" r="2.8" fill="#facc15" />
        </svg>
      );
    case 'viking':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 11 14 Q 4 10 5 3 Q 9 8 13 11 Z" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
          <path d="M 29 14 Q 36 10 35 3 Q 31 8 27 11 Z" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
          <path d="M 10 19 C 10 9, 30 9, 30 19 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
          <rect x="9" y="16.5" width="22" height="3" rx="1.5" fill="#64748b" />
        </svg>
      );
    case 'astronaut':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <line x1="20" y1="18" x2="20" y2="7" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="5.5" r="3.4" fill="#22d3ee" stroke="#0891b2" strokeWidth="1.2" />
          <circle cx="19" cy="4.5" r="1" fill="#ffffff" />
          <rect x="13" y="16" width="14" height="4" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        </svg>
      );
    case 'sprout':
      return (
        <svg viewBox="0 0 40 22" className={className}>
          <path d="M 20 19 Q 20 12 20 8" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M 20 11 Q 10 6 11 13 Q 15 16 20 12 Z" fill="#4ade80" stroke="#16a34a" strokeWidth="1" />
          <path d="M 20 10 Q 30 4 29 11 Q 25 14 20 11 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <path d="M 18 13 L 7 7 Q 5 13 7 18 L 18 14 Z" fill="#f43f5e" stroke="#be123c" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M 22 13 L 33 7 Q 35 13 33 18 L 22 14 Z" fill="#f43f5e" stroke="#be123c" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="20" cy="13.5" r="3.2" fill="#fb7185" stroke="#be123c" strokeWidth="1.1" />
        </svg>
      );
    case 'pumpkin':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <rect x="18" y="1" width="4" height="5" rx="1" fill="#15803d" />
          <ellipse cx="20" cy="14" rx="15" ry="9" fill="#f97316" stroke="#ea580c" strokeWidth="1.5" />
          <ellipse cx="20" cy="14" rx="9" ry="9" fill="#fb923c" />
          <polygon points="14,12 17,14 14,16" fill="#431407" />
          <polygon points="26,12 23,14 26,16" fill="#431407" />
          <polygon points="15,18 17,20 19,18 21,20 23,18 25,20 20,21" fill="#431407" />
        </svg>
      );
    case 'bat':
      return (
        <svg viewBox="0 0 44 24" className={className}>
          <path d="M 12 14 C 4 6, 2 12, 1 18 C 6 15, 9 17, 12 14 Z" fill="#312e81" stroke="#1e1b4b" strokeWidth="1" />
          <path d="M 32 14 C 40 6, 42 12, 43 18 C 38 15, 35 17, 32 14 Z" fill="#312e81" stroke="#1e1b4b" strokeWidth="1" />
          <ellipse cx="22" cy="13" rx="8" ry="7" fill="#1e1b4b" />
          <polygon points="16,8 14,2 19,6" fill="#312e81" />
          <polygon points="28,8 30,2 25,6" fill="#312e81" />
          <circle cx="19" cy="12" r="1.5" fill="#f43f5e" />
          <circle cx="25" cy="12" r="1.5" fill="#f43f5e" />
          <polygon points="19,16 20,19 21,16" fill="#ffffff" />
          <polygon points="23,16 24,19 25,16" fill="#ffffff" />
        </svg>
      );
    case 'ghost':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path
            d="M 10 18 C 10 7, 30 7, 30 18 C 27 16, 24 19, 20 17 C 16 19, 13 16, 10 18 Z"
            fill="rgba(255, 255, 255, 0.94)"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <ellipse cx="16" cy="11" rx="1.5" ry="2.5" fill="#0f172a" />
          <ellipse cx="24" cy="11" rx="1.5" ry="2.5" fill="#0f172a" />
          <ellipse cx="20" cy="15" rx="1.5" ry="1.5" fill="#0f172a" />
        </svg>
      );
    case 'witch':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <ellipse cx="20" cy="19" rx="18" ry="4" fill="#18181b" stroke="#09090b" strokeWidth="1" />
          <path d="M 12 18 Q 17 6 27 2 Q 22 10 28 18 Z" fill="#27272a" />
          <path d="M 13 18 Q 20 16 27 18 L 26.5 15 Q 20 13.5 13.5 15 Z" fill="#9333ea" />
          <rect x="18" y="14" width="4" height="4" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
        </svg>
      );
    case 'skull':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 12 14 C 12 5, 28 5, 28 14 C 28 17, 24 17, 24 20 L 16 20 C 16 17, 12 17, 12 14 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          <ellipse cx="16" cy="12" rx="2.5" ry="3" fill="#0f172a" />
          <ellipse cx="24" cy="12" rx="2.5" ry="3" fill="#0f172a" />
          <polygon points="20,14 19,16 21,16" fill="#0f172a" />
          <line x1="17" y1="18" x2="17" y2="20" stroke="#0f172a" strokeWidth="1" />
          <line x1="20" y1="18" x2="20" y2="20" stroke="#0f172a" strokeWidth="1" />
          <line x1="23" y1="18" x2="23" y2="20" stroke="#0f172a" strokeWidth="1" />
        </svg>
      );
    case 'spider':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 16 14 Q 8 6 4 14 M 16 15 Q 8 10 3 18 M 16 16 Q 9 16 5 22 M 16 13 Q 10 4 8 1" stroke="#18181b" strokeWidth="1.5" fill="none" />
          <path d="M 24 14 Q 32 6 36 14 M 24 15 Q 32 10 37 18 M 24 16 Q 31 16 35 22 M 24 13 Q 30 4 32 1" stroke="#18181b" strokeWidth="1.5" fill="none" />
          <ellipse cx="20" cy="14" rx="6" ry="5" fill="#18181b" />
          <ellipse cx="20" cy="17" rx="3.5" ry="3" fill="#27272a" />
          <circle cx="18" cy="18" r="0.9" fill="#ef4444" />
          <circle cx="22" cy="18" r="0.9" fill="#ef4444" />
        </svg>
      );
    case 'santa':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <path d="M 9 19 Q 15 4 30 5 Q 36 6 36 13 Q 32 10 28 8 Q 18 8 13 19 Z" fill="#dc2626" />
          <rect x="7" y="17" width="26" height="5.5" rx="3" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.8" />
          <circle cx="36" cy="13" r="3.5" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.8" />
        </svg>
      );
    case 'elf':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <polygon points="6,19 1,15 8,16" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.8" />
          <polygon points="34,16 41,15 36,19" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.8" />
          <path d="M 10 19 Q 15 3 28 2 Q 33 3 34 8 Q 30 7 24 7 Q 16 8 12 19 Z" fill="#15803d" />
          <polygon points="9,19 12,16 16,19 20,16 24,19 28,16 32,19 31,21 10,21" fill="#dc2626" />
          <circle cx="34" cy="8" r="2.8" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
        </svg>
      );
    case 'antlers':
      return (
        <svg viewBox="0 0 44 24" className={className}>
          <rect x="10" y="18" width="20" height="2.5" rx="1" fill="#78350f" />
          <path d="M 13 18 L 11 8 L 8 5 M 11 11 L 6 10 M 11 8 L 13 4" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M 27 18 L 29 8 L 32 5 M 29 11 L 34 10 M 29 8 L 27 4" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="18" r="2" fill="#ef4444" />
        </svg>
      );
    case 'earmuffs':
      return (
        <svg viewBox="0 0 44 24" className={className}>
          <path d="M 9 19 A 12 12 0 0 1 31 19" fill="none" stroke="#64748b" strokeWidth="2" />
          <ellipse cx="8" cy="19" rx="4.5" ry="5.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
          <ellipse cx="32" cy="19" rx="4.5" ry="5.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
        </svg>
      );
    case 'winterbeanie':
      return (
        <svg viewBox="0 0 40 26" className={className}>
          <path d="M 9 19 C 9 8, 31 8, 31 19 Z" fill="#0284c7" stroke="#0369a1" strokeWidth="1" />
          <path d="M 12 15 Q 20 12 28 15" stroke="#ffffff" strokeWidth="2" fill="none" />
          <rect x="7" y="17" width="26" height="5" rx="2" fill="#0369a1" />
          <circle cx="20" cy="7" r="3.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
        </svg>
      );
    case 'tophatsnowman':
      return (
        <svg viewBox="0 0 40 26" className={className}>
          <rect x="6" y="18" width="28" height="3" rx="1.5" fill="#1e293b" />
          <rect x="11" y="5" width="18" height="13" rx="1.5" fill="#0f172a" />
          <rect x="11" y="14" width="18" height="3" fill="#dc2626" />
          <circle cx="24" cy="15" r="1.5" fill="#15803d" />
          <circle cx="26" cy="15" r="1.2" fill="#ef4444" />
        </svg>
      );
    case 'turkeyhat':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <ellipse cx="12" cy="13" rx="5" ry="9" transform="rotate(-32 12 13)" fill="#dc2626" stroke="#7c2d12" strokeWidth="0.8" />
          <ellipse cx="17" cy="10" rx="5" ry="10" transform="rotate(-14 17 10)" fill="#ea580c" stroke="#7c2d12" strokeWidth="0.8" />
          <ellipse cx="22" cy="9" rx="5" ry="10.5" fill="#f59e0b" stroke="#7c2d12" strokeWidth="0.8" />
          <ellipse cx="27" cy="10" rx="5" ry="10" transform="rotate(14 27 10)" fill="#d97706" stroke="#7c2d12" strokeWidth="0.8" />
          <ellipse cx="32" cy="13" rx="5" ry="9" transform="rotate(32 32 13)" fill="#b91c1c" stroke="#7c2d12" strokeWidth="0.8" />
          <ellipse cx="22" cy="18" rx="8" ry="5.5" fill="#78350f" />
          <circle cx="22" cy="15" r="4" fill="#92400e" />
          <polygon points="22,16 26,17.5 22,19" fill="#facc15" />
          <path d="M 21 17 Q 20 21 22 22 Q 23 20 22 17 Z" fill="#ef4444" />
        </svg>
      );
    case 'pilgrimhat':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <ellipse cx="22" cy="20" rx="19" ry="4" fill="#18181b" stroke="#09090b" strokeWidth="1" />
          <path d="M 12 20 L 14 6 L 30 6 L 32 20 Z" fill="#27272a" />
          <rect x="13" y="14.5" width="18" height="3.5" fill="#f59e0b" />
          <rect x="18.5" y="13.5" width="7" height="5.5" rx="1" fill="none" stroke="#fef08a" strokeWidth="1.6" />
          <rect x="20.5" y="15" width="3" height="2.5" fill="#27272a" />
        </svg>
      );
    case 'feathers':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <rect x="10" y="18" width="24" height="3.5" rx="1.5" fill="#78350f" />
          <path d="M 14 19 Q 10 8 15 4 Q 18 11 17 19 Z" fill="#dc2626" />
          <path d="M 20 19 Q 20 6 23 2 Q 26 9 23 19 Z" fill="#f59e0b" />
          <path d="M 26 19 Q 31 8 30 4 Q 25 11 24 19 Z" fill="#ea580c" />
        </svg>
      );
    case 'acornhat':
      return (
        <svg viewBox="0 0 44 26" className={className}>
          <path d="M 22 2 L 24 7 L 20 7 Z" fill="#573d2a" />
          <path d="M 8 20 C 8 8, 36 8, 36 20 Z" fill="#78350f" stroke="#451a03" strokeWidth="1" />
          <path d="M 12 14 L 16 18 M 18 12 L 24 18 M 25 11 L 31 17" stroke="#92400e" strokeWidth="1.2" opacity="0.7" />
          <rect x="7" y="18.5" width="30" height="3.5" rx="1.5" fill="#92400e" />
        </svg>
      );
    default:
      return null;
  }
};

export const AvatarTrailSvg: React.FC<{
  trail: TrailStyle;
  className?: string;
}> = ({ trail, className = 'w-10 h-6' }) => {
  switch (trail) {
    case 'rainbow':
      return (
        <svg viewBox="0 0 40 20" className={className}>
          <path d="M 4 17 Q 20 2 36 17" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 4 18.5 Q 20 5.5 36 18.5" fill="none" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 4 20 Q 20 9 36 20" fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 12 22 Q 10 14 16 10 Q 15 16 20 5 Q 25 12 24 16 Q 28 14 28 22 Z" fill="#f97316" />
          <path d="M 15 22 Q 17 16 20 12 Q 22 17 25 22 Z" fill="#facc15" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 20 3 L 22.5 10 L 29 12 L 22.5 14 L 20 21 L 17.5 14 L 11 12 L 17.5 10 Z" fill="#f59e0b" />
          <circle cx="8" cy="7" r="2" fill="#fbbf24" />
          <circle cx="32" cy="18" r="1.6" fill="#fde047" />
        </svg>
      );
    case 'ghost':
      return (
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 rounded-md bg-cyan-500 opacity-35" />
          <div className="w-3 h-3 rounded-md bg-cyan-500 opacity-65" />
          <div className="w-3.5 h-3.5 rounded-md bg-cyan-500" />
        </div>
      );
    case 'confetti':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <rect x="6" y="6" width="5" height="5" rx="1" transform="rotate(15 8 8)" fill="#ef4444" />
          <rect x="16" y="13" width="5" height="5" rx="1" transform="rotate(-20 18 15)" fill="#3b82f6" />
          <rect x="24" y="5" width="5" height="5" rx="1" transform="rotate(30 26 7)" fill="#10b981" />
          <rect x="31" y="13" width="4.5" height="4.5" rx="1" transform="rotate(-10 33 15)" fill="#facc15" />
        </svg>
      );
    case 'bubbles':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <circle cx="11" cy="15" r="4.5" fill="#bae6fd" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.5" />
          <circle cx="22" cy="10" r="5.5" fill="#e0f2fe" fillOpacity="0.7" stroke="#0284c7" strokeWidth="1.5" />
          <circle cx="31" cy="16" r="3.5" fill="#bae6fd" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.5" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <polygon points="22,2 12,13 19,13 17,22 28,11 21,11" fill="#facc15" stroke="#0284c7" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 40 24" className={className}>
          <path d="M 14 19 C 14 19 8 15 8 10.5 C 8 8 10 6.5 12 7.5 C 13 8 14 9 14 9 C 14 9 15 8 16 7.5 C 18 6.5 20 8 20 10.5 C 20 15 14 19 14 19 Z" fill="#f43f5e" />
          <path d="M 28 16 C 28 16 24 13 24 10 C 24 8.2 25.5 7 27 7.8 C 27.6 8.1 28 8.8 28 8.8 C 28 8.8 28.4 8.1 29 7.8 C 30.5 7 32 8.2 32 10 C 32 13 28 16 28 16 Z" fill="#fb7185" />
        </svg>
      );
    default:
      return (
        <div className="w-10 h-6 rounded-lg border border-dashed border-slate-400/50 flex items-center justify-center text-[10px] text-slate-500 dark:text-slate-300 font-bold">
          None
        </div>
      );
  }
};

export const AvatarRenderer: React.FC<AvatarRendererProps> = ({
  avatar,
  size = 40,
  squashX = 1,
  squashY = 1,
  isMoving = false,
  facing = 'right',
  className = '',
}) => {
  const { color = '#ffffff', eyeStyle = 'normal', hat = 'none' } = avatar;
  const palette = getAvatarBodyPalette(color);
  const cornerRadius = Math.max(6, Math.round(size * 0.25));
  const hatWidth = Math.round(size * 0.92);
  const hatHeight = Math.round(size * 0.5);
  const hatOffsetTop = -Math.round(size * 0.34);

  return (
    <div
      className={`relative select-none flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        transform: `scale(${facing === 'left' ? -squashX : squashX}, ${squashY})`,
        transformOrigin: 'bottom center',
        transition: 'transform 0.05s ease-out',
      }}
    >
      {/* Hat / Head Accessory */}
      {hat !== 'none' && (
        <div
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none z-20"
          style={{ top: hatOffsetTop, width: hatWidth, height: hatHeight }}
        >
          <AvatarHatSvg hat={hat} customHatImg={avatar.customHatImg} />
        </div>
      )}

      {/* 3D Extruded Bottom Bevel Base */}
      <div
        className="w-full h-full relative"
        style={{
          borderRadius: cornerRadius,
          backgroundColor: palette.bevelColor,
          boxShadow: `0 ${Math.max(2, Math.round(size * 0.08))}px ${Math.max(4, Math.round(size * 0.16))}px rgba(15, 23, 42, 0.22)`,
        }}
      >
        {/* Main Glossy Top Face */}
        <div
          className="w-full relative overflow-hidden flex items-center justify-center"
          style={{
            height: '87%',
            borderRadius: cornerRadius,
            background: `linear-gradient(180deg, ${palette.faceHighlight} 0%, ${palette.faceColor} 28%, ${palette.faceLowlight} 100%)`,
            border: `1.5px solid ${palette.outlineColor}`,
          }}
        >
          {/* Soft upper gloss sheen */}
          <div
            className="absolute inset-x-1 top-0.5 h-[36%] pointer-events-none"
            style={{
              borderRadius: Math.max(4, cornerRadius - 2),
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.0) 100%)',
            }}
          />

          {/* Cute Face Expression */}
          <div className="relative z-10 w-[86%] h-[68%] mt-[10%] flex items-center justify-center">
            <AvatarFaceSvg
              eyeStyle={eyeStyle}
              inkColor={palette.inkColor}
              catchlightColor={palette.catchlightColor}
            />
          </div>
        </div>

        {/* Moving bounce hint */}
        {isMoving && (
          <div className="absolute -bottom-1 w-full flex justify-around px-1">
            <div className="w-1.5 h-1 bg-black/35 rounded-full" />
            <div className="w-1.5 h-1 bg-black/35 rounded-full" />
          </div>
        )}
      </div>
    </div>
  );
};
