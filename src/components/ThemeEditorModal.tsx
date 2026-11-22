import React, { useState, useEffect, useRef } from 'react';
import { CustomTheme } from '../types';
import { sounds } from '../services/sound';
import { Palette, Cloud, Sparkles, Sun, Mountain, Layers, X, Check } from 'lucide-react';

interface ThemeEditorModalProps {
  initialTheme?: CustomTheme | null;
  onSave: (theme: CustomTheme) => void;
  onClose: () => void;
}

const DEFAULT_CUSTOM_THEME: CustomTheme = {
  id: 'theme_default',
  name: 'Golden Breeze',
  skyTop: '#0284c7',
  skyMid: '#7dd3fc',
  skyBottom: '#fef3c7',
  cloudColor: '#ffffff',
  celestialType: 'sun',
  celestialColor: '#fef08a',
  silhouetteType: 'hills',
  silhouetteColor: '#0ea5e9',
  groundColor: '#573d2a',
  grassTopColor: '#16a34a',
  grassHighlight: '#4ade80',
  platformColor: '#b45309',
  platformHighlight: '#fbbf24',
  particleType: 'leaves',
  particleColor: '#f97316',
  accentColor: '#f59e0b',
};

const THEME_PRESETS: { label: string; values: Omit<CustomTheme, 'id'> }[] = [
  {
    label: 'Sunset Harvest',
    values: {
      name: 'Sunset Harvest',
      skyTop: '#451a03',
      skyMid: '#c2410c',
      skyBottom: '#fed7aa',
      cloudColor: '#fde68a',
      celestialType: 'sun',
      celestialColor: '#fef08a',
      silhouetteType: 'hills',
      silhouetteColor: '#78350f',
      groundColor: '#431407',
      grassTopColor: '#ea580c',
      grassHighlight: '#fbbf24',
      platformColor: '#92400e',
      platformHighlight: '#fcd34d',
      particleType: 'leaves',
      particleColor: '#ef4444',
      accentColor: '#f59e0b',
    },
  },
  {
    label: 'Cotton Candy',
    values: {
      name: 'Cotton Candy Sky',
      skyTop: '#ec4899',
      skyMid: '#c084fc',
      skyBottom: '#bae6fd',
      cloudColor: '#fdf2f8',
      celestialType: 'ringed_planet',
      celestialColor: '#fef08a',
      silhouetteType: 'mountains',
      silhouetteColor: '#a855f7',
      groundColor: '#581c87',
      grassTopColor: '#f472b6',
      grassHighlight: '#fbcfe8',
      platformColor: '#7e22ce',
      platformHighlight: '#f9a8d4',
      particleType: 'spores',
      particleColor: '#fef08a',
      accentColor: '#ec4899',
    },
  },
  {
    label: 'Midnight Cyber',
    values: {
      name: 'Midnight Cyber',
      skyTop: '#020617',
      skyMid: '#0f172a',
      skyBottom: '#1e1b4b',
      cloudColor: '#38bdf8',
      celestialType: 'moon',
      celestialColor: '#a5f3fc',
      silhouetteType: 'city',
      silhouetteColor: '#1e293b',
      groundColor: '#0f172a',
      grassTopColor: '#06b6d4',
      grassHighlight: '#67e8f9',
      platformColor: '#1e293b',
      platformHighlight: '#22d3ee',
      particleType: 'stars',
      particleColor: '#38bdf8',
      accentColor: '#06b6d4',
    },
  },
  {
    label: 'Alpine Snow',
    values: {
      name: 'Alpine Snow',
      skyTop: '#1e3a8a',
      skyMid: '#60a5fa',
      skyBottom: '#e0f2fe',
      cloudColor: '#f8fafc',
      celestialType: 'aurora',
      celestialColor: '#6ee7b7',
      silhouetteType: 'spires',
      silhouetteColor: '#3b82f6',
      groundColor: '#334155',
      grassTopColor: '#e2e8f0',
      grassHighlight: '#ffffff',
      platformColor: '#1e40af',
      platformHighlight: '#bae6fd',
      particleType: 'snow',
      particleColor: '#ffffff',
      accentColor: '#38bdf8',
    },
  },
];

interface PreviewParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
}

export const ThemeEditorModal: React.FC<ThemeEditorModalProps> = ({
  initialTheme,
  onSave,
  onClose,
}) => {
  const [theme, setTheme] = useState<CustomTheme>(() => ({
    ...DEFAULT_CUSTOM_THEME,
    ...(initialTheme || {}),
    id: initialTheme?.id || `theme_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    cloudColor: initialTheme?.cloudColor || DEFAULT_CUSTOM_THEME.cloudColor,
  }));
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<CustomTheme>(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const W = 540;
    const H = 310;
    const particles: PreviewParticle[] = [];

    const spawnParticle = (initial = false): PreviewParticle => {
      const t = themeRef.current;
      const pType = t.particleType;
      const upward = pType === 'embers' || pType === 'spores';
      return {
        x: Math.random() * W,
        y: initial ? Math.random() * H : upward ? H + 8 : -8,
        vx: (Math.random() - 0.5) * (pType === 'rain' ? 1.5 : 0.8),
        vy:
          pType === 'rain'
            ? 4.6 + Math.random() * 2.2
            : pType === 'embers'
            ? -(0.9 + Math.random() * 1.4)
            : pType === 'spores'
            ? -(0.4 + Math.random() * 0.7)
            : pType === 'stars'
            ? 0.25 + Math.random() * 0.4
            : 0.9 + Math.random() * 1.3,
        size: pType === 'leaves' ? 4 + Math.random() * 4 : 2 + Math.random() * 2.8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        alpha: 0.55 + Math.random() * 0.45,
      };
    };

    for (let i = 0; i < 36; i++) {
      particles.push(spawnParticle(true));
    }

    let time = 0;

    const render = () => {
      time += 0.016;
      const t = themeRef.current;

      // 1. Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, t.skyTop);
      skyGrad.addColorStop(0.55, t.skyMid);
      skyGrad.addColorStop(1, t.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Celestial body
      if (t.celestialType !== 'none') {
        const cx = W * 0.8;
        const cy = 58;
        ctx.save();
        ctx.fillStyle = t.celestialColor;
        ctx.shadowColor = t.celestialColor;
        ctx.shadowBlur = 22;
        if (t.celestialType === 'moon') {
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = t.skyTop;
          ctx.beginPath();
          ctx.arc(cx + 8, cy - 5, 19, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.celestialType === 'aurora') {
          ctx.globalAlpha = 0.42;
          const aGrad = ctx.createLinearGradient(0, 15, W, 95);
          aGrad.addColorStop(0, 'rgba(0,0,0,0)');
          aGrad.addColorStop(0.35, t.celestialColor);
          aGrad.addColorStop(0.7, t.accentColor);
          aGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aGrad;
          ctx.beginPath();
          ctx.moveTo(0, 80);
          for (let x = 0; x <= W; x += 20) {
            ctx.lineTo(x, 42 + Math.sin(x * 0.02 + time * 1.4) * 16);
          }
          ctx.lineTo(W, 95);
          ctx.lineTo(0, 95);
          ctx.closePath();
          ctx.fill();
        } else if (t.celestialType === 'star') {
          ctx.translate(cx, cy);
          ctx.rotate(time * 0.2);
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const ang = (i * Math.PI) / 4;
            const r = i % 2 === 0 ? 22 : 8;
            if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, 23, 0, Math.PI * 2);
          ctx.fill();
          if (t.celestialType === 'ringed_planet') {
            ctx.strokeStyle = t.celestialColor;
            ctx.globalAlpha = 0.7;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 38, 9, -0.25, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 3. Clouds (using custom cloudColor)
      const cloudHex = t.cloudColor || '#ffffff';
      ctx.save();
      ctx.fillStyle = cloudHex;
      ctx.globalAlpha = 0.82;
      const clouds = [
        { base: 70, y: 54, scale: 1.0, speed: 12 },
        { base: 250, y: 82, scale: 0.85, speed: 8 },
        { base: 420, y: 46, scale: 0.95, speed: 10 },
      ];
      clouds.forEach((c) => {
        const x = ((c.base + time * c.speed) % (W + 140)) - 70;
        const r = 16 * c.scale;
        ctx.beginPath();
        ctx.arc(x, c.y, r, 0, Math.PI * 2);
        ctx.arc(x + r * 0.95, c.y - r * 0.25, r * 1.18, 0, Math.PI * 2);
        ctx.arc(x + r * 2.0, c.y, r * 0.92, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 4. Silhouettes
      if (t.silhouetteType !== 'none') {
        ctx.save();
        ctx.fillStyle = t.silhouetteColor;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, H - 56);
        if (t.silhouetteType === 'hills') {
          for (let x = 0; x <= W; x += 12) {
            const y = H - 96 - Math.sin(x * 0.015) * 24 - Math.cos(x * 0.008) * 14;
            ctx.lineTo(x, y);
          }
        } else if (t.silhouetteType === 'mountains') {
          const peaks = [0, 70, 150, 230, 320, 410, 490, 540];
          const heights = [H - 80, H - 155, H - 95, H - 172, H - 90, H - 150, H - 100, H - 80];
          peaks.forEach((px, i) => ctx.lineTo(px, heights[i]));
        } else if (t.silhouetteType === 'city') {
          const widths = [44, 52, 38, 60, 48, 54, 42, 66, 46, 56, 40];
          const hts = [70, 110, 82, 130, 95, 118, 76, 125, 92, 108, 72];
          let bx = 0;
          widths.forEach((bw, i) => {
            ctx.rect(bx, H - 56 - hts[i], bw - 3, hts[i]);
            bx += bw;
          });
        } else if (t.silhouetteType === 'spires') {
          for (let x = 0; x <= W; x += 45) {
            ctx.lineTo(x + 22, H - 145 - (x % 90 === 0 ? 30 : 0));
            ctx.lineTo(x + 45, H - 72);
          }
        } else if (t.silhouetteType === 'dunes') {
          for (let x = 0; x <= W; x += 15) {
            ctx.lineTo(x, H - 86 - Math.sin(x * 0.02 + 1) * 18);
          }
        }
        ctx.lineTo(W, H - 56);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. Basic Map Terrain: Ground + Grass + Platform + Coin + Flag + Cube Hero
      const groundY = H - 62;
      ctx.fillStyle = t.groundColor;
      ctx.fillRect(0, groundY, W, 62);
      ctx.fillStyle = t.grassTopColor;
      ctx.fillRect(0, groundY, W, 12);
      ctx.fillStyle = t.grassHighlight;
      ctx.fillRect(0, groundY, W, 4);

      // Raised stepped earth ledge
      ctx.fillStyle = t.groundColor;
      ctx.fillRect(360, groundY - 42, 180, 42);
      ctx.fillStyle = t.grassTopColor;
      ctx.fillRect(360, groundY - 42, 180, 11);
      ctx.fillStyle = t.grassHighlight;
      ctx.fillRect(360, groundY - 42, 180, 4);

      // Floating Platform
      const platX = 168;
      const platY = groundY - 76;
      const platW = 128;
      const platH = 18;
      ctx.fillStyle = t.platformColor;
      ctx.beginPath();
      ctx.roundRect(platX, platY, platW, platH, 5);
      ctx.fill();
      ctx.fillStyle = t.platformHighlight;
      ctx.beginPath();
      ctx.roundRect(platX, platY, platW, 5, [5, 5, 0, 0]);
      ctx.fill();

      // Collectible Coin above platform
      const coinBob = Math.sin(time * 4) * 3;
      ctx.save();
      ctx.fillStyle = t.accentColor;
      ctx.beginPath();
      ctx.arc(platX + platW / 2, platY - 22 + coinBob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Goal Flag on upper ledge
      const flagX = 468;
      const flagBaseY = groundY - 42;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(flagX, flagBaseY - 62, 4, 62);
      ctx.fillStyle = t.accentColor;
      ctx.beginPath();
      ctx.moveTo(flagX + 4, flagBaseY - 60);
      ctx.lineTo(flagX + 34, flagBaseY - 50);
      ctx.lineTo(flagX + 4, flagBaseY - 40);
      ctx.closePath();
      ctx.fill();

      // Cute bouncing square player on basic map
      const heroBounce = Math.abs(Math.sin(time * 3.2)) * 10;
      const hx = 68;
      const hy = groundY - 30 - heroBounce;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hx, hy, 30, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(hx + 7, hy + 10, 4, 6);
      ctx.fillRect(hx + 18, hy + 10, 4, 6);
      ctx.restore();

      // 6. Particles (snow, leaves, rain, embers, stars, spores)
      if (t.particleType !== 'none') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx + (t.particleType === 'leaves' || t.particleType === 'snow' ? Math.sin(time * 2 + i) * 0.4 : 0);
          p.y += p.vy;
          p.rot += p.vRot;

          const outBottom = p.y > H + 12;
          const outTop = p.y < -12;
          if (outBottom || outTop || p.x < -15 || p.x > W + 15) {
            particles[i] = spawnParticle(false);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = t.particleColor;
          ctx.strokeStyle = t.particleColor;

          if (t.particleType === 'rain') {
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 2, p.y + 9);
            ctx.stroke();
          } else if (t.particleType === 'leaves') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (t.particleType === 'stars') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillRect(-p.size / 2, -0.8, p.size, 1.6);
            ctx.fillRect(-0.8, -p.size / 2, 1.6, p.size);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleSave = () => {
    if (!theme.name.trim()) {
      setError('Please give your custom theme a name.');
      return;
    }
    sounds.playVictory();
    onSave({
      ...theme,
      id: theme.id || `theme_${Date.now()}`,
      name: theme.name.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 backdrop-blur-2xl bg-sky-900/25 dark:bg-slate-950/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl backdrop-blur-3xl bg-white/80 dark:bg-slate-900/80 border border-white/90 dark:border-white/20 shadow-2xl p-5 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/15">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 text-indigo-600 dark:text-indigo-300">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">Theme Editor</h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Customize sky, cloud color, falling effects, and map terrain colors on a live basic map
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-slate-600 dark:text-slate-200 cursor-pointer transition"
            aria-label="Close theme editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Live Basic Map Preview */}
          <div className="lg:col-span-6 space-y-3">
            <div className="rounded-3xl overflow-hidden border border-white/90 dark:border-white/20 shadow-xl bg-slate-900">
              <canvas
                ref={canvasRef}
                width={540}
                height={310}
                className="w-full h-auto block"
              />
            </div>

            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-2">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Quick Starter Presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTheme((prev) => ({ ...preset.values, id: prev.id }));
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/15 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: preset.values.skyMid }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-6 space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                Theme Name *
              </label>
              <input
                type="text"
                value={theme.name}
                onChange={(e) => setTheme({ ...theme, name: e.target.value })}
                placeholder="e.g. Harvest Breeze"
                className="w-full px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-950/60 border border-slate-200 dark:border-white/20 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Sky & Clouds */}
            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <Cloud className="w-3.5 h-3.5" />
                <span>Sky & Clouds</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <ColorField
                  label="Sky Top"
                  value={theme.skyTop}
                  onChange={(v) => setTheme({ ...theme, skyTop: v })}
                />
                <ColorField
                  label="Sky Mid"
                  value={theme.skyMid}
                  onChange={(v) => setTheme({ ...theme, skyMid: v })}
                />
                <ColorField
                  label="Sky Bottom"
                  value={theme.skyBottom}
                  onChange={(v) => setTheme({ ...theme, skyBottom: v })}
                />
                <ColorField
                  label="Cloud Color"
                  value={theme.cloudColor || '#ffffff'}
                  onChange={(v) => setTheme({ ...theme, cloudColor: v })}
                />
              </div>
            </div>

            {/* Falling Effects */}
            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Falling Effects</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Effect Style
                  </label>
                  <select
                    value={theme.particleType}
                    onChange={(e) =>
                      setTheme({ ...theme, particleType: e.target.value as CustomTheme['particleType'] })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950/75 border border-slate-200 dark:border-white/20 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="leaves">Falling Autumn Leaves</option>
                    <option value="snow">Falling Snowflakes</option>
                    <option value="rain">Falling Rain</option>
                    <option value="stars">Twinkling Stars</option>
                    <option value="embers">Rising Embers</option>
                    <option value="spores">Floating Spores</option>
                    <option value="none">No Particles</option>
                  </select>
                </div>
                <ColorField
                  label="Effect Color"
                  value={theme.particleColor}
                  onChange={(v) => setTheme({ ...theme, particleColor: v })}
                />
              </div>
            </div>

            {/* Horizon & Celestial */}
            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Sun className="w-3.5 h-3.5" />
                <span>Sun / Moon & Horizon</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Sky Body
                  </label>
                  <select
                    value={theme.celestialType}
                    onChange={(e) =>
                      setTheme({ ...theme, celestialType: e.target.value as CustomTheme['celestialType'] })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950/75 border border-slate-200 dark:border-white/20 text-xs font-semibold cursor-pointer"
                  >
                    <option value="sun">Sun</option>
                    <option value="moon">Crescent Moon</option>
                    <option value="ringed_planet">Ringed Planet</option>
                    <option value="star">Shining Star</option>
                    <option value="aurora">Aurora Ribbon</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <ColorField
                  label="Body Color"
                  value={theme.celestialColor}
                  onChange={(v) => setTheme({ ...theme, celestialColor: v })}
                />
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1 flex items-center gap-1">
                    <Mountain className="w-3 h-3" />
                    <span>Horizon Shape</span>
                  </label>
                  <select
                    value={theme.silhouetteType}
                    onChange={(e) =>
                      setTheme({ ...theme, silhouetteType: e.target.value as CustomTheme['silhouetteType'] })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950/75 border border-slate-200 dark:border-white/20 text-xs font-semibold cursor-pointer"
                  >
                    <option value="hills">Rolling Hills</option>
                    <option value="mountains">Jagged Mountains</option>
                    <option value="city">City Skyline</option>
                    <option value="spires">Crystal Spires</option>
                    <option value="dunes">Desert Dunes</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <ColorField
                  label="Horizon Color"
                  value={theme.silhouetteColor}
                  onChange={(v) => setTheme({ ...theme, silhouetteColor: v })}
                />
              </div>
            </div>

            {/* Blocks & Terrain */}
            <div className="p-3.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.08] border border-white dark:border-white/15 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Layers className="w-3.5 h-3.5" />
                <span>Ground & Platforms</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <ColorField
                  label="Grass"
                  value={theme.grassTopColor}
                  onChange={(v) => setTheme({ ...theme, grassTopColor: v })}
                />
                <ColorField
                  label="Grass Top"
                  value={theme.grassHighlight}
                  onChange={(v) => setTheme({ ...theme, grassHighlight: v })}
                />
                <ColorField
                  label="Ground"
                  value={theme.groundColor}
                  onChange={(v) => setTheme({ ...theme, groundColor: v })}
                />
                <ColorField
                  label="Platform"
                  value={theme.platformColor}
                  onChange={(v) => setTheme({ ...theme, platformColor: v })}
                />
                <ColorField
                  label="Platform Trim"
                  value={theme.platformHighlight}
                  onChange={(v) => setTheme({ ...theme, platformHighlight: v })}
                />
                <ColorField
                  label="Accent"
                  value={theme.accentColor}
                  onChange={(v) => setTheme({ ...theme, accentColor: v })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/15">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200 dark:border-white/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Add Theme to Add-on</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => (
  <label className="flex items-center gap-2 p-1.5 rounded-xl bg-white/85 dark:bg-slate-950/60 border border-slate-200 dark:border-white/15 cursor-pointer">
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-6 h-6 rounded-lg border-0 bg-transparent cursor-pointer shrink-0 p-0"
    />
    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">{label}</span>
  </label>
);
