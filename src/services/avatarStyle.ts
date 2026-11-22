export interface AvatarBodyPalette {
  faceColor: string;
  faceHighlight: string;
  faceLowlight: string;
  bevelColor: string;
  outlineColor: string;
  inkColor: string;
  catchlightColor: string;
  isDarkBody: boolean;
}

function parseHexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = (hex || '#ffffff').trim().replace(/^#/, '');
  let full = cleaned;
  if (cleaned.length === 3) {
    full = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 255, g: 255, b: 255 };
  }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number
): { r: number; g: number; b: number } {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

export function getAvatarBodyPalette(hex: string): AvatarBodyPalette {
  const rgb = parseHexToRgb(hex);
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  const isDarkBody = luminance < 0.24;

  // Slightly cool-tinted shadow for whites & saturated colors so the 3D lip matches the tactile glossy cube look
  const shadowTarget = isDarkBody
    ? { r: 8, g: 12, b: 20 }
    : { r: Math.max(0, rgb.r * 0.55 - 12), g: Math.max(0, rgb.g * 0.52 - 14), b: Math.max(0, rgb.b * 0.58 - 6) };

  const bevelRgb = mixRgb(rgb, shadowTarget, isDarkBody ? 0.52 : luminance > 0.85 ? 0.34 : 0.42);
  const lowlightRgb = mixRgb(rgb, shadowTarget, isDarkBody ? 0.2 : 0.14);
  const highlightRgb = mixRgb(rgb, { r: 255, g: 255, b: 255 }, isDarkBody ? 0.22 : 0.34);
  const outlineRgb = mixRgb(rgb, shadowTarget, isDarkBody ? 0.65 : 0.48);

  return {
    faceColor: rgbToHex(rgb.r, rgb.g, rgb.b),
    faceHighlight: rgbToHex(highlightRgb.r, highlightRgb.g, highlightRgb.b),
    faceLowlight: rgbToHex(lowlightRgb.r, lowlightRgb.g, lowlightRgb.b),
    bevelColor: rgbToHex(bevelRgb.r, bevelRgb.g, bevelRgb.b),
    outlineColor:
      luminance > 0.82
        ? 'rgba(100, 116, 139, 0.32)'
        : isDarkBody
        ? 'rgba(255, 255, 255, 0.18)'
        : rgbToHex(outlineRgb.r, outlineRgb.g, outlineRgb.b),
    inkColor: isDarkBody ? '#f1f5f9' : '#162436',
    catchlightColor: isDarkBody ? '#162436' : '#ffffff',
    isDarkBody,
  };
}
