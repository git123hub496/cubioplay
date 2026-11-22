import { CustomTheme, ThemeType, ThemeZone } from '../types';

export interface ResolvedThemePalette {
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  cloudColor: string;
  hasClouds: boolean;
  groundColor: string;
  grassTopColor: string;
  grassHighlight: string;
  platformColor: string;
  platformHighlight: string;
  accentColor: string;
  celestialType: 'sun' | 'moon' | 'ringed_planet' | 'star' | 'aurora' | 'none';
  celestialColor: string;
  silhouetteType: 'hills' | 'mountains' | 'spires' | 'city' | 'dunes' | 'none';
  silhouetteColor: string;
  particleType: 'snow' | 'embers' | 'stars' | 'spores' | 'rain' | 'leaves' | 'none';
  particleColor: string;
  isChristmasSnowDrifts?: boolean;
}

export const PORTAL_CHANNEL_COLORS: Record<
  'A' | 'B' | 'C' | 'D',
  { primary: string; glow: string; core: string; label: string }
> = {
  A: { primary: '#06b6d4', glow: '#22d3ee', core: '#ecfeff', label: 'Cyan (A)' },
  B: { primary: '#d946ef', glow: '#f0abfc', core: '#fdf4ff', label: 'Magenta (B)' },
  C: { primary: '#f59e0b', glow: '#fde047', core: '#fefce8', label: 'Gold (C)' },
  D: { primary: '#10b981', glow: '#6ee7b7', core: '#ecfdf5', label: 'Emerald (D)' },
};

interface RGBAColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(input: string | undefined): RGBAColor {
  if (!input) return { r: 255, g: 255, b: 255, a: 1 };
  const s = input.trim();
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return { r, g, b, a };
      }
    }
  }
  const rgbaMatch = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]) || 0,
      g: Number(rgbaMatch[2]) || 0,
      b: Number(rgbaMatch[3]) || 0,
      a: rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1,
    };
  }
  return { r: 128, g: 128, b: 128, a: 1 };
}

export function lerpColor(c1: string, c2: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= 0.001) return c1;
  if (clamped >= 0.999) return c2;
  const a = parseColor(c1);
  const b = parseColor(c2);
  const r = Math.round(a.r + (b.r - a.r) * clamped);
  const g = Math.round(a.g + (b.g - a.g) * clamped);
  const bl = Math.round(a.b + (b.b - a.b) * clamped);
  const alpha = a.a + (b.a - a.a) * clamped;
  if (alpha >= 0.995) {
    return `rgb(${r}, ${g}, ${bl})`;
  }
  return `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
}

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function resolveSingleThemePalette(
  theme: ThemeType,
  customTheme?: CustomTheme,
  addonThemes: CustomTheme[] = []
): ResolvedThemePalette {
  const matchedAddon =
    customTheme && (customTheme.name === theme || !['Grassland', 'Volcano', 'Cyber', 'Underground', 'Halloween', 'Christmas', 'Thanksgiving'].includes(theme))
      ? customTheme
      : addonThemes.find((at) => at.name === theme);

  if (matchedAddon) {
    return {
      name: matchedAddon.name,
      skyTop: matchedAddon.skyTop,
      skyMid: matchedAddon.skyMid,
      skyBottom: matchedAddon.skyBottom,
      cloudColor: matchedAddon.cloudColor || 'rgba(255,255,255,0)',
      hasClouds: Boolean(matchedAddon.cloudColor),
      groundColor: matchedAddon.groundColor,
      grassTopColor: matchedAddon.grassTopColor,
      grassHighlight: matchedAddon.grassHighlight,
      platformColor: matchedAddon.platformColor,
      platformHighlight: matchedAddon.platformHighlight,
      accentColor: matchedAddon.accentColor,
      celestialType: matchedAddon.celestialType,
      celestialColor: matchedAddon.celestialColor,
      silhouetteType: matchedAddon.silhouetteType,
      silhouetteColor: matchedAddon.silhouetteColor,
      particleType: matchedAddon.particleType,
      particleColor: matchedAddon.particleColor,
      isChristmasSnowDrifts: false,
    };
  }

  switch (theme) {
    case 'Volcano':
      return {
        name: 'Volcano',
        skyTop: '#1c0808',
        skyMid: '#38120d',
        skyBottom: '#541c0a',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#291e1d',
        grassTopColor: '#78350f',
        grassHighlight: '#92400e',
        platformColor: '#78350f',
        platformHighlight: '#b45309',
        accentColor: '#ef4444',
        celestialType: 'none',
        celestialColor: '#f97316',
        silhouetteType: 'mountains',
        silhouetteColor: 'rgba(30, 8, 8, 0.6)',
        particleType: 'embers',
        particleColor: '#fb923c',
      };
    case 'Cyber':
      return {
        name: 'Cyber',
        skyTop: '#090514',
        skyMid: '#120d2b',
        skyBottom: '#1e1445',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#181829',
        grassTopColor: '#06b6d4',
        grassHighlight: '#67e8f9',
        platformColor: '#3b82f6',
        platformHighlight: '#93c5fd',
        accentColor: '#06b6d4',
        celestialType: 'aurora',
        celestialColor: '#22d3ee',
        silhouetteType: 'city',
        silhouetteColor: 'rgba(15, 23, 42, 0.7)',
        particleType: 'stars',
        particleColor: '#67e8f9',
      };
    case 'Underground':
      return {
        name: 'Underground',
        skyTop: '#0f172a',
        skyMid: '#1e293b',
        skyBottom: '#334155',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#334155',
        grassTopColor: '#64748b',
        grassHighlight: '#94a3b8',
        platformColor: '#475569',
        platformHighlight: '#cbd5e1',
        accentColor: '#94a3b8',
        celestialType: 'none',
        celestialColor: '#94a3b8',
        silhouetteType: 'spires',
        silhouetteColor: 'rgba(15, 23, 42, 0.55)',
        particleType: 'spores',
        particleColor: '#94a3b8',
      };
    case 'Halloween':
      return {
        name: 'Halloween',
        skyTop: '#0f051d',
        skyMid: '#2e1065',
        skyBottom: '#7c2d12',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#180d29',
        grassTopColor: '#ea580c',
        grassHighlight: '#fb923c',
        platformColor: '#3b0764',
        platformHighlight: '#b45309',
        accentColor: '#f97316',
        celestialType: 'moon',
        celestialColor: '#fed7aa',
        silhouetteType: 'hills',
        silhouetteColor: 'rgba(15, 5, 29, 0.7)',
        particleType: 'none',
        particleColor: '#fed7aa',
      };
    case 'Christmas':
      return {
        name: 'Christmas',
        skyTop: '#071626',
        skyMid: '#0c2744',
        skyBottom: '#064e3b',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#1e293b',
        grassTopColor: '#f8fafc',
        grassHighlight: '#e2e8f0',
        platformColor: '#0f2942',
        platformHighlight: '#f8fafc',
        accentColor: '#38bdf8',
        celestialType: 'star',
        celestialColor: '#fef08a',
        silhouetteType: 'mountains',
        silhouetteColor: 'rgba(15, 34, 56, 0.75)',
        particleType: 'snow',
        particleColor: '#ffffff',
        isChristmasSnowDrifts: true,
      };
    case 'Thanksgiving':
      return {
        name: 'Thanksgiving',
        skyTop: '#451a03',
        skyMid: '#b45309',
        skyBottom: '#fed7aa',
        cloudColor: 'rgba(255,255,255,0)',
        hasClouds: false,
        groundColor: '#451a03',
        grassTopColor: '#ea580c',
        grassHighlight: '#f59e0b',
        platformColor: '#92400e',
        platformHighlight: '#fbbf24',
        accentColor: '#f59e0b',
        celestialType: 'sun',
        celestialColor: '#fde047',
        silhouetteType: 'hills',
        silhouetteColor: 'rgba(67, 20, 7, 0.55)',
        particleType: 'leaves',
        particleColor: '#f97316',
      };
    case 'Grassland':
    default:
      return {
        name: 'Grassland',
        skyTop: '#38bdf8',
        skyMid: '#7dd3fc',
        skyBottom: '#bae6fd',
        cloudColor: 'rgba(255, 255, 255, 0.42)',
        hasClouds: true,
        groundColor: '#573d2a',
        grassTopColor: '#22c55e',
        grassHighlight: '#4ade80',
        platformColor: '#92400e',
        platformHighlight: '#d97706',
        accentColor: '#22c55e',
        celestialType: 'none',
        celestialColor: '#fde047',
        silhouetteType: 'none',
        silhouetteColor: 'rgba(22, 101, 52, 0.25)',
        particleType: 'none',
        particleColor: '#ffffff',
      };
  }
}

export function interpolatePalettes(
  p1: ResolvedThemePalette,
  p2: ResolvedThemePalette,
  t: number
): ResolvedThemePalette {
  const s = Math.max(0, Math.min(1, t));
  if (s <= 0.001) return p1;
  if (s >= 0.999) return p2;
  const pickNext = s >= 0.5;
  return {
    name: pickNext ? p2.name : p1.name,
    skyTop: lerpColor(p1.skyTop, p2.skyTop, s),
    skyMid: lerpColor(p1.skyMid, p2.skyMid, s),
    skyBottom: lerpColor(p1.skyBottom, p2.skyBottom, s),
    cloudColor: lerpColor(p1.cloudColor, p2.cloudColor, s),
    hasClouds: p1.hasClouds || p2.hasClouds,
    groundColor: lerpColor(p1.groundColor, p2.groundColor, s),
    grassTopColor: lerpColor(p1.grassTopColor, p2.grassTopColor, s),
    grassHighlight: lerpColor(p1.grassHighlight, p2.grassHighlight, s),
    platformColor: lerpColor(p1.platformColor, p2.platformColor, s),
    platformHighlight: lerpColor(p1.platformHighlight, p2.platformHighlight, s),
    accentColor: lerpColor(p1.accentColor, p2.accentColor, s),
    celestialType: pickNext ? p2.celestialType : p1.celestialType,
    celestialColor: lerpColor(p1.celestialColor, p2.celestialColor, s),
    silhouetteType: pickNext ? p2.silhouetteType : p1.silhouetteType,
    silhouetteColor: lerpColor(p1.silhouetteColor, p2.silhouetteColor, s),
    particleType: pickNext ? p2.particleType : p1.particleType,
    particleColor: lerpColor(p1.particleColor, p2.particleColor, s),
    isChristmasSnowDrifts: pickNext ? p2.isChristmasSnowDrifts : p1.isChristmasSnowDrifts,
  };
}

export function getSortedThemeZones(zones?: ThemeZone[]): ThemeZone[] {
  if (!zones || zones.length === 0) return [];
  return [...zones].sort((a, b) => a.x - b.x);
}

export function getThemePaletteAtX(
  baseTheme: ThemeType,
  baseCustomTheme: CustomTheme | undefined,
  themeZones: ThemeZone[] | undefined,
  worldX: number,
  addonThemes: CustomTheme[] = []
): ResolvedThemePalette {
  let current = resolveSingleThemePalette(baseTheme, baseCustomTheme, addonThemes);
  const sorted = getSortedThemeZones(themeZones);
  if (sorted.length === 0) return current;

  for (const zone of sorted) {
    const half = Math.max(24, (zone.fadeWidth || 320) / 2);
    const zonePal = resolveSingleThemePalette(zone.theme, zone.customTheme, addonThemes);
    if (worldX >= zone.x + half) {
      current = zonePal;
    } else if (worldX > zone.x - half) {
      const t = smoothstep((worldX - (zone.x - half)) / (half * 2));
      current = interpolatePalettes(current, zonePal, t);
    }
  }
  return current;
}

function drawSceneryForPalette(
  ctx: CanvasRenderingContext2D,
  pal: ResolvedThemePalette,
  canvasWidth: number,
  canvasHeight: number,
  parallaxX: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cxPos = canvasWidth * 0.78;
  const cyPos = 108;

  if (pal.celestialType === 'sun' || pal.celestialType === 'moon') {
    ctx.globalAlpha = 0.25 * alpha;
    ctx.fillStyle = pal.celestialColor;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 35, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.celestialType === 'ringed_planet') {
    ctx.globalAlpha = 0.22 * alpha;
    ctx.fillStyle = pal.celestialColor;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cxPos, cyPos, 48, 11, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pal.celestialType === 'star') {
    ctx.globalAlpha = 0.26 * alpha;
    ctx.fillStyle = pal.celestialColor;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(cxPos, cyPos, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.celestialColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cxPos, cyPos - 28);
    ctx.lineTo(cxPos, cyPos + 28);
    ctx.moveTo(cxPos - 28, cyPos);
    ctx.lineTo(cxPos + 28, cyPos);
    ctx.stroke();
  } else if (pal.celestialType === 'aurora') {
    ctx.globalAlpha = 0.28 * alpha;
    ctx.strokeStyle = pal.celestialColor;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.1, 125);
    ctx.quadraticCurveTo(canvasWidth * 0.45, 45, canvasWidth * 0.9, 115);
    ctx.stroke();
  }

  if (pal.hasClouds) {
    ctx.globalAlpha = 0.72 * alpha;
    ctx.fillStyle = pal.cloudColor;
    for (let i = 0; i < 6; i++) {
      const cx = ((parallaxX + i * 380) % (canvasWidth + 480)) - 100;
      const cy = 95 + (i % 3) * 38;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.arc(cx + 30, cy - 14, 42, 0, Math.PI * 2);
      ctx.arc(cx + 62, cy, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (pal.silhouetteType !== 'none') {
    ctx.globalAlpha = 0.72 * alpha;
    ctx.fillStyle = pal.silhouetteColor;
    if (pal.silhouetteType === 'hills' || pal.silhouetteType === 'dunes') {
      const r = pal.silhouetteType === 'dunes' ? 220 : 165;
      for (let i = 0; i < 6; i++) {
        const hx = ((parallaxX + i * 340) % (canvasWidth + 420)) - 100;
        ctx.beginPath();
        ctx.arc(hx, canvasHeight, r, Math.PI, 0);
        ctx.fill();
      }
    } else if (pal.silhouetteType === 'city') {
      for (let i = 0; i < 12; i++) {
        const bx = ((parallaxX + i * 130) % (canvasWidth + 260)) - 80;
        const bh = 110 + ((i * 53) % 130);
        ctx.fillRect(bx, canvasHeight - bh, 96, bh);
      }
    } else if (pal.silhouetteType === 'spires') {
      for (let i = 0; i < 8; i++) {
        const mx = ((parallaxX + i * 240) % (canvasWidth + 320)) - 80;
        const sh = 170 + ((i * 41) % 110);
        ctx.beginPath();
        ctx.moveTo(mx, canvasHeight);
        ctx.lineTo(mx + 50, canvasHeight - sh);
        ctx.lineTo(mx + 100, canvasHeight);
        ctx.fill();
      }
    } else if (pal.silhouetteType === 'mountains') {
      for (let i = 0; i < 6; i++) {
        const mx = ((parallaxX + i * 360) % (canvasWidth + 440)) - 100;
        ctx.beginPath();
        ctx.moveTo(mx, canvasHeight);
        ctx.lineTo(mx + 180, canvasHeight - 230);
        ctx.lineTo(mx + 360, canvasHeight);
        ctx.fill();
        if (pal.name === 'Christmas') {
          ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
          ctx.beginPath();
          ctx.moveTo(mx + 135, canvasHeight - 172);
          ctx.lineTo(mx + 180, canvasHeight - 230);
          ctx.lineTo(mx + 225, canvasHeight - 172);
          ctx.fill();
          ctx.fillStyle = pal.silhouetteColor;
        }
      }
    }
  }

  ctx.restore();
}

export function drawBlendedSkyAndScenery(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  worldLeftX: number,
  worldScale: number,
  parallaxX: number,
  baseTheme: ThemeType,
  baseCustomTheme: CustomTheme | undefined,
  themeZones: ThemeZone[] | undefined,
  addonThemes: CustomTheme[] = []
) {
  const sorted = getSortedThemeZones(themeZones);

  // Fast path: single theme
  if (sorted.length === 0) {
    const pal = resolveSingleThemePalette(baseTheme, baseCustomTheme, addonThemes);
    const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    drawSceneryForPalette(ctx, pal, canvasWidth, canvasHeight, parallaxX, 1);
    return;
  }

  // Multi-theme smooth horizontal vertical-gradient strip blending
  const stripWidth = Math.max(8, Math.ceil(canvasWidth / 96));
  for (let sx = 0; sx < canvasWidth; sx += stripWidth) {
    const wX = worldLeftX + (sx + stripWidth * 0.5) / worldScale;
    const pal = getThemePaletteAtX(baseTheme, baseCustomTheme, sorted, wX, addonThemes);
    const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, Math.min(stripWidth + 1, canvasWidth - sx), canvasHeight);
  }

  // Blend distant scenery by sampling the palette near screen center and adjacent zones
  const centerWorldX = worldLeftX + (canvasWidth * 0.5) / worldScale;
  const basePal = resolveSingleThemePalette(baseTheme, baseCustomTheme, addonThemes);
  const allSegments: Array<{ palette: ResolvedThemePalette; startWorldX: number; endWorldX: number }> = [];

  for (let i = 0; i <= sorted.length; i++) {
    const prevX = i === 0 ? -Infinity : sorted[i - 1].x;
    const nextX = i === sorted.length ? Infinity : sorted[i].x;
    const pal =
      i === 0
        ? basePal
        : resolveSingleThemePalette(sorted[i - 1].theme, sorted[i - 1].customTheme, addonThemes);
    allSegments.push({ palette: pal, startWorldX: prevX, endWorldX: nextX });
  }

  // Compute weight of each segment at centerWorldX and render smoothly fading scenery layers
  let activeSegIdx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (centerWorldX >= sorted[i].x) activeSegIdx = i + 1;
  }

  // Render dominant scenery + neighboring fading scenery if inside fade range
  const primarySeg = allSegments[activeSegIdx];
  let primaryAlpha = 1;

  if (activeSegIdx > 0) {
    const leftDivider = sorted[activeSegIdx - 1];
    const half = Math.max(24, (leftDivider.fadeWidth || 320) / 2);
    if (centerWorldX < leftDivider.x + half) {
      const t = smoothstep((centerWorldX - (leftDivider.x - half)) / (half * 2));
      drawSceneryForPalette(ctx, allSegments[activeSegIdx - 1].palette, canvasWidth, canvasHeight, parallaxX, 1 - t);
      primaryAlpha = t;
    }
  }
  if (activeSegIdx < sorted.length) {
    const rightDivider = sorted[activeSegIdx];
    const half = Math.max(24, (rightDivider.fadeWidth || 320) / 2);
    if (centerWorldX > rightDivider.x - half) {
      const t = smoothstep((centerWorldX - (rightDivider.x - half)) / (half * 2));
      drawSceneryForPalette(ctx, allSegments[activeSegIdx + 1].palette, canvasWidth, canvasHeight, parallaxX, t);
      primaryAlpha = Math.min(primaryAlpha, 1 - t);
    }
  }
  drawSceneryForPalette(ctx, primarySeg.palette, canvasWidth, canvasHeight, parallaxX, primaryAlpha);
}

export function getBlendedHorizontalFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  baseTheme: ThemeType,
  baseCustomTheme: CustomTheme | undefined,
  themeZones: ThemeZone[] | undefined,
  pickColor: (pal: ResolvedThemePalette) => string,
  addonThemes: CustomTheme[] = []
): string | CanvasGradient {
  const sorted = getSortedThemeZones(themeZones);
  if (sorted.length === 0) {
    const pal = resolveSingleThemePalette(baseTheme, baseCustomTheme, addonThemes);
    return pickColor(pal);
  }

  // Check if element spans across any zone fade region
  const overlapsFade = sorted.some((z) => {
    const half = Math.max(24, (z.fadeWidth || 320) / 2);
    return x < z.x + half && x + width > z.x - half;
  });

  if (!overlapsFade) {
    const pal = getThemePaletteAtX(baseTheme, baseCustomTheme, sorted, x + width * 0.5, addonThemes);
    return pickColor(pal);
  }

  const grad = ctx.createLinearGradient(x, 0, x + Math.max(1, width), 0);
  const stops = 6;
  for (let i = 0; i <= stops; i++) {
    const frac = i / stops;
    const pal = getThemePaletteAtX(baseTheme, baseCustomTheme, sorted, x + width * frac, addonThemes);
    grad.addColorStop(frac, pickColor(pal));
  }
  return grad;
}

export function drawPortalElement(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  channel: 'A' | 'B' | 'C' | 'D' = 'A',
  timeSec: number = 0
) {
  const colors = PORTAL_CHANNEL_COLORS[channel] || PORTAL_CHANNEL_COLORS.A;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = Math.max(8, w * 0.44);
  const ry = Math.max(12, h * 0.46);

  ctx.save();
  // Outer aura glow
  ctx.globalAlpha = 0.28 + Math.sin(timeSec * 4) * 0.08;
  ctx.fillStyle = colors.glow;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 1.24, ry * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark vortex housing
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swirling inner rings
  for (let i = 0; i < 2; i++) {
    const pulse = ((timeSec * 1.4 + i * 0.5) % 1);
    const rScale = 0.35 + pulse * 0.55;
    ctx.globalAlpha = (1 - pulse) * 0.85;
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * rScale, ry * rScale, timeSec * 1.2 * (i % 2 === 0 ? 1 : -1), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bright core
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = colors.core;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.28, ry * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting spark
  const orbAngle = timeSec * 4.5;
  const ox = cx + Math.cos(orbAngle) * rx * 0.72;
  const oy = cy + Math.sin(orbAngle) * ry * 0.72;
  ctx.fillStyle = colors.core;
  ctx.beginPath();
  ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Channel badge
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - 7, y - 6, 14, 12, 4);
  ctx.fill();
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = colors.core;
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(channel, cx, y + 0.5);

  ctx.restore();
}

export function drawGravityFlipElement(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  flipDirection: 'toggle' | 'up' | 'down' = 'toggle',
  timeSec: number = 0
) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pulse = Math.sin(timeSec * 4) * 0.08 + 1;

  ctx.save();
  // Soft glow
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10);
  ctx.fill();

  // Pad housing
  ctx.globalAlpha = 1;
  const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
  bgGrad.addColorStop(0, '#4c1d95');
  bgGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bgGrad;
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Opposing arrows inside
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  const arrowSize = Math.min(w, h) * 0.28;

  if (flipDirection === 'up' || flipDirection === 'toggle') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -arrowSize * 1.15);
    ctx.lineTo(arrowSize * 0.8, -arrowSize * 0.25);
    ctx.lineTo(arrowSize * 0.3, -arrowSize * 0.25);
    ctx.lineTo(arrowSize * 0.3, flipDirection === 'up' ? arrowSize * 0.9 : -arrowSize * 0.02);
    ctx.lineTo(-arrowSize * 0.3, flipDirection === 'up' ? arrowSize * 0.9 : -arrowSize * 0.02);
    ctx.lineTo(-arrowSize * 0.3, -arrowSize * 0.25);
    ctx.lineTo(-arrowSize * 0.8, -arrowSize * 0.25);
    ctx.closePath();
    ctx.fill();
  }

  if (flipDirection === 'down' || flipDirection === 'toggle') {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.moveTo(0, arrowSize * 1.15);
    ctx.lineTo(arrowSize * 0.8, arrowSize * 0.25);
    ctx.lineTo(arrowSize * 0.3, arrowSize * 0.25);
    ctx.lineTo(arrowSize * 0.3, flipDirection === 'down' ? -arrowSize * 0.9 : arrowSize * 0.02);
    ctx.lineTo(-arrowSize * 0.3, flipDirection === 'down' ? -arrowSize * 0.9 : arrowSize * 0.02);
    ctx.lineTo(-arrowSize * 0.3, arrowSize * 0.25);
    ctx.lineTo(-arrowSize * 0.8, arrowSize * 0.25);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
