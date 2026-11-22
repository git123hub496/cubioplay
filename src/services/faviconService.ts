import { AvatarConfig } from '../types';
import { getAvatarBodyPalette } from './avatarStyle';

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderFaviconHat(avatar: AvatarConfig): string {
  const hat = avatar.hat || 'none';
  if (hat === 'none') return '';

  if (avatar.customHatImg && /^data:image\/(png|jpeg|webp|gif|svg\+xml);/i.test(avatar.customHatImg)) {
    return `<image href="${escapeXml(avatar.customHatImg)}" x="14" y="2" width="36" height="20" preserveAspectRatio="xMidYMid meet" />`;
  }

  switch (hat) {
    case 'crown':
      return `<polygon points="16,20 48,20 46,8 38,16 32,6 26,16 18,8" fill="#fbbf24" stroke="#d97706" stroke-width="2" stroke-linejoin="round" />
        <circle cx="32" cy="7" r="2" fill="#ef4444" />`;
    case 'tophat':
      return `<rect x="20" y="3" width="24" height="15" rx="2" fill="#1e293b" />
        <rect x="20" y="14" width="24" height="3.5" fill="#ef4444" />
        <rect x="14" y="17" width="36" height="4" rx="2" fill="#1e293b" />`;
    case 'cap':
      return `<path d="M 18 19 Q 32 5 46 19 Z" fill="#2563eb" stroke="#1d4ed8" stroke-width="1.5" />
        <rect x="13" y="17" width="14" height="3.5" rx="1.5" fill="#1d4ed8" />`;
    case 'horns':
      return `<path d="M 18 19 Q 15 6 12 8 Q 16 14 22 19 Z" fill="#dc2626" />
        <path d="M 46 19 Q 49 6 52 8 Q 48 14 42 19 Z" fill="#dc2626" />`;
    case 'halo':
      return `<ellipse cx="32" cy="11" rx="14" ry="4" fill="none" stroke="#facc15" stroke-width="3.5" />`;
    case 'headphones':
      return `<path d="M 14 34 A 18 18 0 0 1 50 34" fill="none" stroke="#06b6d4" stroke-width="4" />
        <rect x="10" y="29" width="6" height="13" rx="3" fill="#0891b2" />
        <rect x="48" y="29" width="6" height="13" rx="3" fill="#0891b2" />`;
    case 'ninja':
      return `<rect x="14" y="20" width="36" height="6" rx="2" fill="#dc2626" />
        <polygon points="48,22 57,17 55,25" fill="#dc2626" />`;
    case 'catears':
      return `<path d="M 16 20 L 19 6 L 27 18 Z" fill="#334155" stroke="#1e293b" stroke-width="1.2" />
        <path d="M 18.5 18 L 20 10 L 24.5 17 Z" fill="#fda4af" />
        <path d="M 48 20 L 45 6 L 37 18 Z" fill="#334155" stroke="#1e293b" stroke-width="1.2" />
        <path d="M 45.5 18 L 44 10 L 39.5 17 Z" fill="#fda4af" />`;
    case 'bunny':
      return `<ellipse cx="25" cy="11" rx="4.5" ry="9" transform="rotate(-8 25 11)" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" />
        <ellipse cx="25" cy="11" rx="2.2" ry="6" transform="rotate(-8 25 11)" fill="#fda4af" />
        <ellipse cx="39" cy="11" rx="4.5" ry="9" transform="rotate(8 39 11)" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" />
        <ellipse cx="39" cy="11" rx="2.2" ry="6" transform="rotate(8 39 11)" fill="#fda4af" />`;
    case 'wizard':
      return `<ellipse cx="32" cy="19" rx="18" ry="3.5" fill="#4338ca" />
        <path d="M 21 19 Q 28 6 37 2 Q 34 10 42 19 Z" fill="#4f46e5" />
        <rect x="22" y="15.5" width="20" height="3" fill="#facc15" />`;
    case 'party':
      return `<polygon points="23,19 32,3 41,19" fill="#ec4899" stroke="#be185d" stroke-width="1.2" />
        <circle cx="32" cy="3" r="3" fill="#facc15" />`;
    case 'viking':
      return `<path d="M 21 15 Q 13 11 14 4 Q 19 9 23 12 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1" />
        <path d="M 43 15 Q 51 11 50 4 Q 45 9 41 12 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1" />
        <path d="M 20 19 C 20 9 44 9 44 19 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.2" />`;
    case 'astronaut':
      return `<line x1="32" y1="18" x2="32" y2="7" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="32" cy="6" r="3.5" fill="#22d3ee" stroke="#0891b2" stroke-width="1.2" />
        <rect x="24" y="16" width="16" height="4" rx="2" fill="#e2e8f0" />`;
    case 'sprout':
      return `<line x1="32" y1="19" x2="32" y2="9" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" />
        <path d="M 32 12 Q 21 6 22 14 Q 27 17 32 13 Z" fill="#4ade80" stroke="#16a34a" stroke-width="1" />
        <path d="M 32 11 Q 43 5 42 13 Q 37 16 32 12 Z" fill="#22c55e" stroke="#15803d" stroke-width="1" />`;
    case 'bow':
      return `<path d="M 30 14 L 18 8 Q 16 14 18 19 L 30 15 Z" fill="#f43f5e" />
        <path d="M 34 14 L 46 8 Q 48 14 46 19 L 34 15 Z" fill="#f43f5e" />
        <circle cx="32" cy="14.5" r="3.5" fill="#fb7185" />`;
    case 'pumpkin':
      return `<rect x="30" y="3" width="4" height="5" rx="1" fill="#15803d" />
        <ellipse cx="32" cy="14" rx="14" ry="8" fill="#f97316" stroke="#ea580c" stroke-width="1.5" />`;
    case 'bat':
      return `<path d="M 22 14 C 14 7 12 12 10 17 C 16 15 19 16 22 14 Z" fill="#312e81" />
        <path d="M 42 14 C 50 7 52 12 54 17 C 48 15 45 16 42 14 Z" fill="#312e81" />
        <ellipse cx="32" cy="14" rx="8" ry="6" fill="#1e1b4b" />`;
    case 'ghost':
      return `<path d="M 22 19 C 22 7 42 7 42 19 C 39 17 36 20 32 18 C 28 20 25 17 22 19 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5" />`;
    case 'witch':
      return `<ellipse cx="32" cy="18" rx="18" ry="3.5" fill="#18181b" />
        <path d="M 22 18 Q 28 6 39 2 Q 34 10 41 18 Z" fill="#27272a" />
        <rect x="23" y="15" width="18" height="2.5" fill="#9333ea" />`;
    case 'skull':
      return `<path d="M 22 15 C 22 6 42 6 42 15 C 42 18 38 18 38 20 L 26 20 C 26 18 22 18 22 15 Z" fill="#f8fafc" stroke="#64748b" stroke-width="1.2" />`;
    case 'spider':
      return `<ellipse cx="32" cy="14" rx="7" ry="5" fill="#18181b" />
        <path d="M 26 14 L 16 10 M 26 16 L 15 18 M 38 14 L 48 10 M 38 16 L 49 18" stroke="#18181b" stroke-width="2" />`;
    case 'santa':
      return `<path d="M 19 18 Q 25 4 42 6 Q 48 7 48 13 Q 43 10 38 9 Q 28 9 23 18 Z" fill="#dc2626" />
        <rect x="16" y="16" width="28" height="5" rx="2.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
        <circle cx="48" cy="13" r="3.5" fill="#f8fafc" />`;
    case 'elf':
      return `<path d="M 20 18 Q 25 4 40 3 Q 45 4 45 9 Q 40 8 34 8 Q 26 9 22 18 Z" fill="#15803d" />
        <rect x="18" y="16" width="24" height="4" rx="1.5" fill="#dc2626" />
        <circle cx="45" cy="9" r="3" fill="#facc15" />`;
    case 'antlers':
      return `<rect x="20" y="17" width="24" height="3" rx="1.5" fill="#78350f" />
        <path d="M 24 17 L 21 7 L 17 4 M 22 11 L 16 10" stroke="#92400e" stroke-width="2.5" stroke-linecap="round" fill="none" />
        <path d="M 40 17 L 43 7 L 47 4 M 42 11 L 48 10" stroke="#92400e" stroke-width="2.5" stroke-linecap="round" fill="none" />`;
    case 'earmuffs':
      return `<path d="M 15 32 A 17 17 0 0 1 49 32" fill="none" stroke="#64748b" stroke-width="3" />
        <circle cx="14" cy="34" r="5" fill="#0284c7" />
        <circle cx="50" cy="34" r="5" fill="#0284c7" />`;
    case 'winterbeanie':
      return `<path d="M 19 18 C 19 7 45 7 45 18 Z" fill="#0284c7" />
        <rect x="17" y="16" width="30" height="5" rx="2.5" fill="#0369a1" />
        <circle cx="32" cy="6" r="3.5" fill="#f8fafc" />`;
    case 'tophatsnowman':
      return `<rect x="15" y="17" width="34" height="3.5" rx="1.5" fill="#1e293b" />
        <rect x="22" y="4" width="20" height="13" rx="1.5" fill="#0f172a" />
        <rect x="22" y="13" width="20" height="3.5" fill="#dc2626" />`;
    case 'turkeyhat':
      return `<ellipse cx="20" cy="13" rx="5" ry="8" transform="rotate(-24 20 13)" fill="#dc2626" />
        <ellipse cx="26" cy="10" rx="5" ry="9" transform="rotate(-10 26 10)" fill="#ea580c" />
        <ellipse cx="32" cy="9" rx="5" ry="9.5" fill="#f59e0b" />
        <ellipse cx="38" cy="10" rx="5" ry="9" transform="rotate(10 38 10)" fill="#d97706" />
        <ellipse cx="44" cy="13" rx="5" ry="8" transform="rotate(24 44 13)" fill="#b91c1c" />
        <ellipse cx="32" cy="17" rx="8" ry="4.5" fill="#78350f" />`;
    case 'pilgrimhat':
      return `<ellipse cx="32" cy="19" rx="18" ry="3.5" fill="#18181b" />
        <path d="M 21 19 L 23 6 L 41 6 L 43 19 Z" fill="#27272a" />
        <rect x="22" y="14" width="20" height="3" fill="#f59e0b" />
        <rect x="28" y="13" width="8" height="5" fill="none" stroke="#fef08a" stroke-width="1.5" />`;
    case 'feathers':
      return `<rect x="18" y="17" width="28" height="3.5" rx="1.5" fill="#78350f" />
        <path d="M 23 18 Q 19 8 24 4 Q 27 11 26 18 Z" fill="#dc2626" />
        <path d="M 30 18 Q 30 6 33 2 Q 36 9 33 18 Z" fill="#f59e0b" />
        <path d="M 37 18 Q 41 8 40 4 Q 35 11 35 18 Z" fill="#ea580c" />`;
    case 'acornhat':
      return `<path d="M 32 3 L 35 8 L 29 8 Z" fill="#573d2a" />
        <path d="M 16 19 C 16 8 48 8 48 19 Z" fill="#78350f" />
        <rect x="14" y="17.5" width="36" height="3.5" rx="1.5" fill="#92400e" />`;
    default:
      return '';
  }
}

function renderFaviconEyes(
  eyeStyle: AvatarConfig['eyeStyle'],
  ink: string,
  catchlight: string
): string {
  switch (eyeStyle) {
    case 'happy':
      return `<path d="M 20 38 Q 23.5 32 27 38" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" />
        <path d="M 37 38 Q 40.5 32 44 38" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" />
        <path d="M 27.5 39 C 28 43.5 36 43.5 36.5 39 Z" fill="${ink}" />`;
    case 'wink':
      return `<path d="M 20 39 C 20 31.5 27.5 31.5 27.5 39 Q 23.75 37.8 20 39 Z" fill="${ink}" />
        <circle cx="22.5" cy="35.3" r="1.4" fill="${catchlight}" />
        <path d="M 37 37.5 Q 40.5 33.5 44 37.5" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" />
        <path d="M 28.5 39 C 29.2 42.8 34.8 42.8 35.5 39" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" />`;
    case 'kawaii':
      return `<ellipse cx="21" cy="41.5" rx="2.6" ry="1.4" fill="#fb7185" fill-opacity="0.65" />
        <ellipse cx="43" cy="41.5" rx="2.6" ry="1.4" fill="#fb7185" fill-opacity="0.65" />
        <ellipse cx="23.5" cy="36.5" rx="3.4" ry="4" fill="${ink}" />
        <circle cx="22.3" cy="35" r="1.3" fill="${catchlight}" />
        <ellipse cx="40.5" cy="36.5" rx="3.4" ry="4" fill="${ink}" />
        <circle cx="39.3" cy="35" r="1.3" fill="${catchlight}" />
        <path d="M 29.2 40 Q 32 42.5 34.8 40" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" />`;
    case 'starry':
      return `<circle cx="23.5" cy="36.5" r="3.8" fill="${ink}" />
        <circle cx="23.5" cy="36.5" r="1.8" fill="#facc15" />
        <circle cx="40.5" cy="36.5" r="3.8" fill="${ink}" />
        <circle cx="40.5" cy="36.5" r="1.8" fill="#facc15" />
        <path d="M 28.5 39.5 C 29.2 43 34.8 43 35.5 39.5" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" />`;
    case 'love':
      return `<path d="M 23.5 40.5 C 23.5 40.5 19.2 37.5 19.2 34.8 C 19.2 33 20.8 32 22.3 32.8 C 23 33.2 23.5 34 23.5 34 C 23.5 34 24 33.2 24.7 32.8 C 26.2 32 27.8 33 27.8 34.8 C 27.8 37.5 23.5 40.5 23.5 40.5 Z" fill="#e11d48" />
        <path d="M 40.5 40.5 C 40.5 40.5 36.2 37.5 36.2 34.8 C 36.2 33 37.8 32 39.3 32.8 C 40 33.2 40.5 34 40.5 34 C 40.5 34 41 33.2 41.7 32.8 C 43.2 32 44.8 33 44.8 34.8 C 44.8 37.5 40.5 40.5 40.5 40.5 Z" fill="#e11d48" />
        <path d="M 29 40 C 30 43 34 43 35 40" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" />`;
    case 'cat':
      return `<circle cx="23.5" cy="36.5" r="3.1" fill="${ink}" />
        <circle cx="22.5" cy="35.3" r="1.1" fill="${catchlight}" />
        <circle cx="40.5" cy="36.5" r="3.1" fill="${ink}" />
        <circle cx="39.5" cy="35.3" r="1.1" fill="${catchlight}" />
        <path d="M 28 39.5 Q 30 42 32 39.8 Q 34 42 36 39.5" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" />`;
    case 'surprised':
      return `<circle cx="23.5" cy="36" r="3.7" fill="#ffffff" stroke="${ink}" stroke-width="1.6" />
        <circle cx="23.5" cy="36" r="1.7" fill="${ink}" />
        <circle cx="40.5" cy="36" r="3.7" fill="#ffffff" stroke="${ink}" stroke-width="1.6" />
        <circle cx="40.5" cy="36" r="1.7" fill="${ink}" />
        <ellipse cx="32" cy="42" rx="2" ry="2.6" fill="${ink}" />`;
    case 'sleepy':
      return `<path d="M 20 37 C 21 39.8 26 39.8 27 37" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 37 37 C 38 39.8 43 39.8 44 37" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="32" cy="41.5" r="1.4" fill="${ink}" />`;
    case 'dizzy':
      return `<circle cx="23.5" cy="36.5" r="3.4" fill="#ffffff" stroke="${ink}" stroke-width="1.5" />
        <circle cx="23.5" cy="36.5" r="1.2" fill="${ink}" />
        <circle cx="40.5" cy="36.5" r="3.4" fill="#ffffff" stroke="${ink}" stroke-width="1.5" />
        <circle cx="40.5" cy="36.5" r="1.2" fill="${ink}" />
        <path d="M 28 41 Q 30 39 32 41 Q 34 43 36 41" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round" />`;
    case 'shades':
      return `<rect x="18" y="33" width="12" height="7.5" rx="2.5" fill="#0f172a" />
        <rect x="30" y="35" width="4" height="2.2" fill="#0f172a" />
        <rect x="34" y="33" width="12" height="7.5" rx="2.5" fill="#0f172a" />`;
    case 'gamer':
      return `<rect x="18" y="33" width="28" height="9" rx="3.5" fill="#082f49" stroke="#22d3ee" stroke-width="1.8" />
        <rect x="21" y="36.5" width="22" height="2.4" rx="1.2" fill="#67e8f9" />`;
    case 'cyclops':
      return `<circle cx="32" cy="36.5" r="5.8" fill="#ffffff" stroke="${ink}" stroke-width="1.8" />
        <circle cx="32" cy="36.5" r="3.2" fill="#ef4444" />
        <circle cx="30.8" cy="35.3" r="1.2" fill="#ffffff" />`;
    case 'monocle':
      return `<path d="M 20 39 C 20 31.5 27.5 31.5 27.5 39 Q 23.75 37.8 20 39 Z" fill="${ink}" />
        <circle cx="22.5" cy="35.3" r="1.4" fill="${catchlight}" />
        <circle cx="40.5" cy="36.5" r="4.4" fill="#fef9c3" fill-opacity="0.35" stroke="#eab308" stroke-width="1.6" />
        <circle cx="40.5" cy="36.5" r="2.2" fill="${ink}" />`;
    case 'robot':
      return `<rect x="18.5" y="33" width="27" height="8.5" rx="3" fill="#0f172a" stroke="#475569" stroke-width="1.4" />
        <rect x="22" y="35.5" width="6.5" height="3.5" rx="1.5" fill="#34d399" />
        <rect x="35.5" y="35.5" width="6.5" height="3.5" rx="1.5" fill="#34d399" />`;
    case 'angry':
      return `<path d="M 19 33 L 26.5 36" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" />
        <path d="M 45 33 L 37.5 36" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="23.5" cy="38" r="2.5" fill="${ink}" />
        <circle cx="40.5" cy="38" r="2.5" fill="${ink}" />
        <path d="M 28.5 42 Q 32 39.5 35.5 42" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" />`;
    case 'normal':
    default:
      return `<path d="M 20 39 C 20 31.5 27.5 31.5 27.5 39 Q 23.75 37.8 20 39 Z" fill="${ink}" />
        <circle cx="22.5" cy="35.3" r="1.4" fill="${catchlight}" />
        <path d="M 36.5 39 C 36.5 31.5 44 31.5 44 39 Q 40.25 37.8 36.5 39 Z" fill="${ink}" />
        <circle cx="39" cy="35.3" r="1.4" fill="${catchlight}" />
        <path d="M 28.5 38.8 C 29.2 42.8 34.8 42.8 35.5 38.8" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" />`;
  }
}

export function buildAvatarFaviconDataUrl(avatar: AvatarConfig): string {
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(avatar.color || '')
    ? avatar.color
    : '#ffffff';
  const palette = getAvatarBodyPalette(safeColor);
  const hatMarkup = renderFaviconHat(avatar);
  const eyesMarkup = renderFaviconEyes(
    avatar.eyeStyle || 'normal',
    palette.inkColor,
    palette.catchlightColor
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="bgGlow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e0f2fe" />
        <stop offset="100%" stop-color="#ede9fe" />
      </linearGradient>
      <linearGradient id="faceGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${escapeXml(palette.faceHighlight)}" />
        <stop offset="30%" stop-color="${escapeXml(palette.faceColor)}" />
        <stop offset="100%" stop-color="${escapeXml(palette.faceLowlight)}" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bgGlow)" />
    <rect x="13" y="19" width="38" height="39" rx="10" fill="${escapeXml(palette.bevelColor)}" />
    <rect x="13" y="18" width="38" height="34" rx="10" fill="url(#faceGrad)" stroke="${escapeXml(palette.outlineColor)}" stroke-width="1.2" />
    <rect x="15" y="19.5" width="34" height="12" rx="6" fill="#ffffff" fill-opacity="0.32" />
    ${eyesMarkup}
    ${hatMarkup}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function updateFaviconFromAvatar(avatar: AvatarConfig): void {
  if (typeof document === 'undefined') return;
  const href = buildAvatarFaviconDataUrl(avatar);
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = href;
}
