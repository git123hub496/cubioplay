import React, { useState, useEffect } from 'react';
import { AvatarConfig, EyeStyle, HatStyle, TrailStyle } from '../types';
import {
  AvatarRenderer,
  AvatarFaceSvg,
  AvatarHatSvg,
  AvatarTrailSvg,
} from './AvatarRenderer';
import { FullScreenGlassShell } from './FullScreenGlassShell';
import { sounds } from '../services/sound';
import { getAvatarBodyPalette } from '../services/avatarStyle';
import {
  isHalloweenEnabled,
  isChristmasEnabled,
  isThanksgivingEnabled,
  getAllActiveAddonHats,
  getAllActiveAddonColors,
} from '../services/addonService';
import { Check, Sparkles, User, Palette, Smile, Crown } from 'lucide-react';

interface AvatarCustomizerProps {
  avatar: AvatarConfig;
  onChange: (updated: AvatarConfig) => void;
  onClose?: () => void;
  backLabel?: string;
  zIndexClass?: string;
}

const STANDARD_COLORS = [
  { name: 'Classic White', hex: '#ffffff' },
  { name: 'Coral Red', hex: '#ef4444' },
  { name: 'Sky Cyan', hex: '#38bdf8' },
  { name: 'Neon Lime', hex: '#4ade80' },
  { name: 'Electric Gold', hex: '#facc15' },
  { name: 'Sunset Orange', hex: '#fb923c' },
  { name: 'Berry Rose', hex: '#f43f5e' },
  { name: 'Cyber Purple', hex: '#a855f7' },
  { name: 'Mint Teal', hex: '#2dd4bf' },
  { name: 'Cobalt Blue', hex: '#3b82f6' },
  { name: 'Peach Cream', hex: '#fda4af' },
  { name: 'Shadow Charcoal', hex: '#374151' },
];

const HALLOWEEN_COLORS = [
  { name: 'Pumpkin Orange', hex: '#ff7518' },
  { name: 'Neon Pink', hex: '#ff2a8d' },
  { name: 'Witch Purple', hex: '#9333ea' },
  { name: 'Slime Green', hex: '#84cc16' },
  { name: 'Blood Crimson', hex: '#dc2626' },
  { name: 'Eerie Violet', hex: '#6b21a8' },
];

const CHRISTMAS_COLORS = [
  { name: 'Holly Berry Red', hex: '#dc2626' },
  { name: 'Pine Forest Green', hex: '#15803d' },
  { name: 'Glacial Snow', hex: '#f0fdfa' },
  { name: 'Holiday Gold', hex: '#facc15' },
  { name: 'Frostbite Ice', hex: '#38bdf8' },
  { name: 'Peppermint Pink', hex: '#fb7185' },
];

const THANKSGIVING_COLORS = [
  { name: 'Roast Chestnut', hex: '#92400e' },
  { name: 'Pilgrim Gold', hex: '#eab308' },
  { name: 'Cranberry Crimson', hex: '#b91c1c' },
  { name: 'Pumpkin Harvest', hex: '#ea580c' },
  { name: 'Maple Amber', hex: '#d97706' },
  { name: 'Warm Cream', hex: '#fef3c7' },
];

const EYE_OPTIONS: { id: EyeStyle; label: string }[] = [
  { id: 'normal', label: 'Classic' },
  { id: 'happy', label: 'Cheerful' },
  { id: 'wink', label: 'Wink' },
  { id: 'kawaii', label: 'Sparkle Blush' },
  { id: 'starry', label: 'Starry' },
  { id: 'love', label: 'Heart Eyes' },
  { id: 'cat', label: 'Kitty' },
  { id: 'surprised', label: 'Shocked' },
  { id: 'sleepy', label: 'Drowsy' },
  { id: 'dizzy', label: 'Dizzy' },
  { id: 'angry', label: 'Fierce' },
  { id: 'shades', label: 'Cool Shades' },
  { id: 'gamer', label: 'VR Visor' },
  { id: 'cyclops', label: 'Cyclops' },
  { id: 'monocle', label: 'Fancy' },
  { id: 'robot', label: 'Bot LED' },
];

const STANDARD_HATS: { id: HatStyle; label: string; customHatImg?: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'crown', label: 'Crown' },
  { id: 'cap', label: 'Cap' },
  { id: 'tophat', label: 'Top Hat' },
  { id: 'horns', label: 'Horns' },
  { id: 'halo', label: 'Halo' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'ninja', label: 'Ninja' },
  { id: 'catears', label: 'Cat Ears' },
  { id: 'bunny', label: 'Bunny Ears' },
  { id: 'wizard', label: 'Wizard' },
  { id: 'party', label: 'Party Cone' },
  { id: 'viking', label: 'Viking' },
  { id: 'astronaut', label: 'Antenna' },
  { id: 'sprout', label: 'Sprout' },
  { id: 'bow', label: 'Ribbon Bow' },
];

const HALLOWEEN_HATS: { id: HatStyle; label: string; customHatImg?: string }[] = [
  { id: 'pumpkin', label: 'Pumpkin' },
  { id: 'bat', label: 'Bat' },
  { id: 'ghost', label: 'Ghost' },
  { id: 'witch', label: 'Witch Hat' },
  { id: 'skull', label: 'Skull' },
  { id: 'spider', label: 'Spider' },
];

const CHRISTMAS_HATS: { id: HatStyle; label: string; customHatImg?: string }[] = [
  { id: 'santa', label: 'Santa Hat' },
  { id: 'elf', label: 'Elf Hat' },
  { id: 'antlers', label: 'Antlers' },
  { id: 'earmuffs', label: 'Earmuffs' },
  { id: 'winterbeanie', label: 'Beanie' },
  { id: 'tophatsnowman', label: 'Frosty Top' },
];

const THANKSGIVING_HATS: { id: HatStyle; label: string; customHatImg?: string }[] = [
  { id: 'turkeyhat', label: 'Turkey Plume' },
  { id: 'pilgrimhat', label: 'Pilgrim Hat' },
  { id: 'feathers', label: 'Feathers' },
  { id: 'acornhat', label: 'Acorn Cap' },
];

const TRAIL_OPTIONS: { id: TrailStyle; label: string; desc: string }[] = [
  { id: 'none', label: 'None', desc: 'Clean cube' },
  { id: 'ghost', label: 'Ghost Echo', desc: 'Translucent motion blur' },
  { id: 'sparkle', label: 'Star Dust', desc: 'Glittering sparks' },
  { id: 'rainbow', label: 'Rainbow Arc', desc: 'Prismatic color wave' },
  { id: 'fire', label: 'Blaze Flame', desc: 'Hot embers trailing' },
  { id: 'confetti', label: 'Confetti', desc: 'Playful color burst' },
  { id: 'bubbles', label: 'Bubbles', desc: 'Floating sky bubbles' },
  { id: 'lightning', label: 'Volt Sparks', desc: 'Electric cyan bolts' },
  { id: 'hearts', label: 'Hearts', desc: 'Floating rose hearts' },
];

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  avatar,
  onChange,
  onClose,
  backLabel = 'Back to Home',
  zIndexClass = 'z-50',
}) => {
  const [halloweenActive, setHalloweenActive] = useState(isHalloweenEnabled());
  const [christmasActive, setChristmasActive] = useState(isChristmasEnabled());
  const [thanksgivingActive, setThanksgivingActive] = useState(isThanksgivingEnabled());
  const [addonHats, setAddonHats] = useState(() => getAllActiveAddonHats());
  const [addonColors, setAddonColors] = useState(() => getAllActiveAddonColors());

  useEffect(() => {
    const handleAddonUpdate = () => {
      setHalloweenActive(isHalloweenEnabled());
      setChristmasActive(isChristmasEnabled());
      setThanksgivingActive(isThanksgivingEnabled());
      setAddonHats(getAllActiveAddonHats());
      setAddonColors(getAllActiveAddonColors());
    };
    window.addEventListener('cag_addon_update', handleAddonUpdate);
    return () => window.removeEventListener('cag_addon_update', handleAddonUpdate);
  }, []);

  const update = (partial: Partial<AvatarConfig>) => {
    sounds.playClick();
    onChange({ ...avatar, ...partial });
  };

  const handleCustomColorChange = (hex: string) => {
    onChange({ ...avatar, color: hex });
  };

  const handleDone = () => {
    sounds.playClick();
    onClose?.();
  };

  const allHats = (() => {
    const byId = new Map<string, { id: HatStyle; label: string; customHatImg?: string }>();
    for (const h of STANDARD_HATS) {
      byId.set(h.id, h);
    }
    if (thanksgivingActive) {
      for (const h of THANKSGIVING_HATS) {
        if (!byId.has(h.id)) byId.set(h.id, h);
      }
    }
    if (halloweenActive) {
      for (const h of HALLOWEEN_HATS) {
        if (!byId.has(h.id)) byId.set(h.id, h);
      }
    }
    if (christmasActive) {
      for (const h of CHRISTMAS_HATS) {
        if (!byId.has(h.id)) byId.set(h.id, h);
      }
    }
    for (const ah of addonHats) {
      if (!byId.has(ah.id)) {
        byId.set(ah.id, { id: ah.id, label: ah.name, customHatImg: ah.imageDataUrl });
      } else if (ah.imageDataUrl) {
        byId.set(ah.id, { id: ah.id, label: ah.name, customHatImg: ah.imageDataUrl });
      }
    }
    return Array.from(byId.values());
  })();

  const allColorPresets = (() => {
    const byKey = new Map<string, { name: string; hex: string }>();
    const addColor = (c: { name: string; hex: string }) => {
      const key = `${c.hex.toLowerCase()}::${c.name.trim().toLowerCase()}`;
      if (!byKey.has(key)) byKey.set(key, c);
    };
    STANDARD_COLORS.forEach(addColor);
    if (thanksgivingActive) THANKSGIVING_COLORS.forEach(addColor);
    if (halloweenActive) HALLOWEEN_COLORS.forEach(addColor);
    if (christmasActive) CHRISTMAS_COLORS.forEach(addColor);
    addonColors.forEach((ac) => addColor({ name: ac.name, hex: ac.hex }));
    return Array.from(byKey.values());
  })();

  const previewPalette = getAvatarBodyPalette(avatar.color || '#ffffff');

  return (
    <FullScreenGlassShell
      title="Customize Your Avatar"
      subtitle="Pick any color, head accessories, eyes, and motion trail — your avatar also updates your browser tab icon!"
      icon={<Palette className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />}
      onBack={onClose}
      backLabel={backLabel}
      zIndexClass={zIndexClass}
      maxWidthClass="max-w-5xl"
      headerRight={
        onClose ? (
          <button
            onClick={handleDone}
            className="px-5 py-2 rounded-2xl backdrop-blur-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-lg transition cursor-pointer"
          >
            Done
          </button>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Avatar Live Stage */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl relative overflow-hidden">
          <div className="text-[11px] uppercase tracking-widest text-indigo-700 dark:text-indigo-300 mb-5 font-black flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
            <span>Live Preview</span>
          </div>

          <div className="h-36 flex items-center justify-center relative">
            <div className="animate-bounce">
              <AvatarRenderer avatar={avatar} size={84} />
            </div>
            <div className="w-24 h-3 bg-indigo-950/20 dark:bg-black/40 rounded-full blur-[3px] absolute bottom-2 animate-pulse" />
          </div>

          <div className="mt-3 text-center">
            <span className="font-black text-lg text-slate-900 dark:text-white block">
              {avatar.name || 'White Square'}
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-300">Ready for adventures</span>
          </div>

          <div className="mt-5 w-full">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
              <span>Player Name</span>
            </label>
            <input
              type="text"
              maxLength={24}
              value={avatar.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="White Square"
              className="w-full backdrop-blur-md bg-white/75 dark:bg-slate-900/60 border border-white/90 dark:border-white/20 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition shadow-sm"
            />
          </div>
        </div>

        {/* Right Side: Customization Controls */}
        <div className="lg:col-span-7 flex flex-col gap-5 p-6 rounded-3xl backdrop-blur-2xl bg-white/55 dark:bg-white/[0.08] border border-white/80 dark:border-white/20 shadow-xl">
          {/* 1. Square Color & Any Color Picker */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                <span>Cube Color</span>
              </label>
              {halloweenActive && (
                <span className="text-[11px] font-bold text-orange-700 dark:text-orange-300">
                  Halloween Colors Unlocked
                </span>
              )}
            </div>

            <div className="p-3.5 mb-3 rounded-2xl backdrop-blur-md bg-white/70 dark:bg-white/10 border border-white/90 dark:border-white/15 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl border-2 border-slate-900/20 dark:border-white/30 shadow shrink-0 relative overflow-hidden"
                  style={{ backgroundColor: avatar.color }}
                >
                  <input
                    type="color"
                    value={avatar.color}
                    onChange={(e) => handleCustomColorChange(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    title="Click to choose any color"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Choose Any Color</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    Click color square for custom palette
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Hex:</span>
                <input
                  type="text"
                  maxLength={7}
                  value={avatar.color}
                  onChange={(e) => handleCustomColorChange(e.target.value)}
                  className="w-24 backdrop-blur-md bg-white dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono uppercase focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allColorPresets.map((c) => {
                const isSelected = avatar.color.toLowerCase() === c.hex.toLowerCase();
                const chipPalette = getAvatarBodyPalette(c.hex);
                return (
                  <button
                    key={c.hex + c.name}
                    onClick={() => update({ color: c.hex })}
                    className={`flex items-center gap-2 p-2.5 rounded-2xl backdrop-blur-md border text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 dark:bg-indigo-500/25 text-slate-900 dark:text-white font-bold shadow-sm'
                        : 'border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 hover:bg-white/85 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div
                      className="w-5 h-5 rounded-md shadow-sm flex items-center justify-center shrink-0 relative overflow-hidden"
                      style={{ backgroundColor: chipPalette.bevelColor }}
                    >
                      <div
                        className="w-full h-[85%] self-start rounded-md flex items-center justify-center"
                        style={{
                          background: `linear-gradient(180deg, ${chipPalette.faceHighlight}, ${chipPalette.faceColor})`,
                          border: `1px solid ${chipPalette.outlineColor}`,
                        }}
                      >
                        {isSelected && (
                          <Check
                            className="w-3 h-3 stroke-[3]"
                            style={{ color: chipPalette.inkColor }}
                          />
                        )}
                      </div>
                    </div>
                    <span className="text-xs truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Facial Expression & Eyes */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2.5">
              <Smile className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
              <span>Eyes &amp; Expressions</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {EYE_OPTIONS.map((e) => {
                const isSelected = avatar.eyeStyle === e.id;
                return (
                  <button
                    key={e.id}
                    onClick={() => update({ eyeStyle: e.id })}
                    className={`p-2.5 rounded-2xl backdrop-blur-md border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/20 text-slate-900 dark:text-white font-bold shadow-sm'
                        : 'border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 hover:bg-white/85 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div
                      className="w-12 h-8 rounded-lg flex items-center justify-center px-1 shadow-inner"
                      style={{
                        background: `linear-gradient(180deg, ${previewPalette.faceHighlight}, ${previewPalette.faceColor})`,
                        border: `1px solid ${previewPalette.outlineColor}`,
                      }}
                    >
                      <AvatarFaceSvg
                        eyeStyle={e.id}
                        inkColor={previewPalette.inkColor}
                        catchlightColor={previewPalette.catchlightColor}
                        className="w-10 h-7"
                      />
                    </div>
                    <span className="text-[11px] truncate w-full">{e.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Head Accessories */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                <span>Head Accessories</span>
              </label>
              <div className="flex items-center gap-2 text-[11px] font-bold">
                {christmasActive && <span className="text-emerald-700 dark:text-emerald-300">Christmas Active</span>}
                {halloweenActive && <span className="text-orange-700 dark:text-orange-300">Halloween Active</span>}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {allHats.map((h) => {
                const isSelected = avatar.hat === h.id;
                const isHallowItem = [
                  'pumpkin',
                  'bat',
                  'ghost',
                  'witch',
                  'skull',
                  'spider',
                ].includes(h.id);
                const isChristmasItem = [
                  'santa',
                  'elf',
                  'antlers',
                  'earmuffs',
                  'winterbeanie',
                  'tophatsnowman',
                ].includes(h.id);
                return (
                  <button
                    key={h.id}
                    onClick={() => {
                      if (h.customHatImg) {
                        update({ hat: h.id, customHatImg: h.customHatImg });
                      } else {
                        update({ hat: h.id, customHatImg: undefined });
                      }
                    }}
                    className={`p-2.5 rounded-2xl backdrop-blur-md border text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      isSelected
                        ? isChristmasItem
                          ? 'border-emerald-500 bg-emerald-500/20 text-slate-900 dark:text-white font-bold shadow-sm'
                          : isHallowItem
                          ? 'border-orange-500 bg-orange-500/20 text-slate-900 dark:text-white font-bold shadow-sm'
                          : 'border-indigo-500 bg-indigo-500/20 text-slate-900 dark:text-white font-bold shadow-sm'
                        : 'border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 hover:bg-white/85 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="w-10 h-6 flex items-center justify-center">
                      {h.id === 'none' ? (
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400">--</span>
                      ) : (
                        <AvatarHatSvg hat={h.id} customHatImg={h.customHatImg} className="w-9 h-6 drop-shadow-sm" />
                      )}
                    </div>
                    <span className="text-xs font-bold truncate w-full">{h.label}</span>
                    {isChristmasItem && (
                      <span className="text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-extrabold">
                        Winter
                      </span>
                    )}
                    {isHallowItem && (
                      <span className="text-[10px] uppercase tracking-wider text-orange-700 dark:text-orange-300 font-extrabold">
                        Halloween
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Motion Trail */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
              <span>Motion Trail</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TRAIL_OPTIONS.map((t) => {
                const isSelected = avatar.trail === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => update({ trail: t.id })}
                    className={`p-3 rounded-2xl backdrop-blur-md border text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/20 text-slate-900 dark:text-white font-bold shadow-sm'
                        : 'border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 hover:bg-white/85 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{t.label}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.desc}</div>
                    </div>
                    <AvatarTrailSvg trail={t.id} className="w-9 h-6 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </FullScreenGlassShell>
  );
};
