import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameMap, AvatarConfig, LevelElement } from '../types';
import { sounds } from '../services/sound';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowLeft,
  Smartphone,
  Timer,
  CircleDollarSign,
  Skull,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  Users,
  LogOut,
  Trophy,
  CheckCircle2,
  Flag,
  Compass,
  Lock,
  Unlock,
  Flame,
  Orbit,
} from 'lucide-react';
import { drawPumpkin, drawJackOLantern, getGrassHalloweenDecorations } from '../services/halloweenDecorations';
import { drawSnowman, drawChristmasPresent, drawChristmasTree, drawCandyCane } from '../services/christmasDecorations';
import { drawTurkey, drawCornucopia, drawPumpkinPie, drawHayBale } from '../services/thanksgivingDecorations';
import { drawChaserEnemy } from '../services/chaserRenderer';
import {
  drawHopperEnemy,
  drawFlyerEnemy,
  drawTurretEnemy,
  drawSpikeballEnemy,
  drawCoinVault,
} from '../services/enemyRenderer';
import {
  PartyData,
  PlayerPosition,
  updatePlayerPosition,
  reportPartyPlayerFinish,
  returnPartyToLobby,
  getPartyPlayerId,
  subscribePeerPositions,
  getLivePeerPositions,
} from '../services/partyService';
import { getCachedImage } from '../services/imageCache';
import { getAvatarBodyPalette } from '../services/avatarStyle';
import {
  readGamepadSnapshot,
  registerGameplayActive,
  hasControllerFocus,
  useConsoleMode,
  focusFirstInActiveScope,
} from '../services/gamepadService';
import {
  compileBlocksToCode,
  compilePluginCodeString,
  CompiledPluginProgram,
  PluginRuntimeApi,
  findPluginItemById,
} from '../services/pluginService';
import { getAllActiveAddonThemes } from '../services/addonService';
import {
  drawBlendedSkyAndScenery,
  getBlendedHorizontalFill,
  getThemePaletteAtX,
  resolveSingleThemePalette,
  drawPortalElement,
  drawGravityFlipElement,
  PORTAL_CHANNEL_COLORS,
} from '../services/themeRenderer';

interface GameCanvasProps {
  map: GameMap;
  avatar: AvatarConfig;
  onVictory: (clearTimeMs: number, deaths: number) => void;
  onExit: () => void;
  onPlayAnother?: () => void;
  isVerificationMode?: boolean;
  party?: PartyData | null;
  onLeaveParty?: () => void;
  onSelectPartyMap?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'square' | 'circle' | 'heart' | 'spark' | 'bubble';
}

interface LavaBubble {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
}

interface RuntimeEnemy {
  id: string;
  kind: 'chaser' | 'hopper' | 'flyer' | 'turret' | 'spikeball';
  initialX: number;
  initialY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  chaseSpeed: number;
  patrolRange: number;
  detectionRange: number;
  fireIntervalMs: number;
  fireCooldownMs: number;
  hopCooldownMs: number;
  aimAngle: number;
  spinAngle: number;
  patrolStartX: number;
  isAlert: boolean;
  isSquished: boolean;
  squishTimer: number;
  walkTimer: number;
  isGrounded: boolean;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
}

function drawCharacterAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  facing: 'left' | 'right',
  squashX: number,
  squashY: number,
  avatarConfig: AvatarConfig,
  nameTag?: string,
  isFinished?: boolean,
  gravityDir: 1 | -1 = 1
) {
  ctx.save();
  const px = x + width / 2;
  const cy = y + height / 2;
  ctx.translate(px, cy);
  ctx.scale(facing === 'left' ? -squashX : squashX, gravityDir * squashY);
  ctx.translate(0, height / 2);

  const hw = width / 2;
  const h = height;
  const faceH = height * 0.87;
  const radius = Math.max(5, Math.min(width, height) * 0.25);
  const palette = getAvatarBodyPalette(avatarConfig.color || '#ffffff');

  // 1. 3D Extruded Bottom Bevel Base
  ctx.fillStyle = palette.bevelColor;
  ctx.beginPath();
  ctx.roundRect(-hw, -h, width, height, radius);
  ctx.fill();

  // 2. Main Glossy Front Face
  const faceGrad = ctx.createLinearGradient(0, -h, 0, -h + faceH);
  faceGrad.addColorStop(0, palette.faceHighlight);
  faceGrad.addColorStop(0.28, palette.faceColor);
  faceGrad.addColorStop(1, palette.faceLowlight);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.roundRect(-hw, -h, width, faceH, radius);
  ctx.fill();

  ctx.strokeStyle = palette.outlineColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 3. Soft Upper Specular Gloss Sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-hw + 2, -h + 1.5, width - 4, faceH * 0.35, Math.max(3, radius - 2));
  ctx.fill();

  // 4. Hat / Head Accessory
  const hat = avatarConfig.hat;
  if (avatarConfig.customHatImg) {
    const hatImg = getCachedImage(avatarConfig.customHatImg);
    if (hatImg && hatImg.complete && hatImg.naturalWidth > 0) {
      ctx.drawImage(hatImg, -hw - 2, -h - 15, width + 4, 18);
    }
  } else if (hat === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -h + 1);
    ctx.lineTo(11, -h + 1);
    ctx.lineTo(9.5, -h - 10);
    ctx.lineTo(4.5, -h - 4);
    ctx.lineTo(0, -h - 12);
    ctx.lineTo(-4.5, -h - 4);
    ctx.lineTo(-9.5, -h - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -h - 10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'cap') {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(0, -h + 1, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(1, -h - 2, 13, 3.2, 1.5);
    ctx.fill();
  } else if (hat === 'tophat') {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.roundRect(-13, -h - 2, 26, 3.5, 1.5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-9, -h - 14, 18, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-9, -h - 5, 18, 3);
  } else if (hat === 'horns') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-11, -h + 2);
    ctx.quadraticCurveTo(-13, -h - 9, -15, -h - 8);
    ctx.quadraticCurveTo(-11, -h - 2, -6, -h + 1);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -h + 2);
    ctx.quadraticCurveTo(13, -h - 9, 15, -h - 8);
    ctx.quadraticCurveTo(11, -h - 2, 6, -h + 1);
    ctx.fill();
  } else if (hat === 'halo') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -h - 6, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hat === 'headphones') {
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -h + 6, hw + 1, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#0891b2';
    ctx.beginPath();
    ctx.roundRect(-hw - 3, -h + 6, 4.5, 10, 2);
    ctx.roundRect(hw - 1.5, -h + 6, 4.5, 10, 2);
    ctx.fill();
  } else if (hat === 'ninja') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-hw, -h + 2, width, 4.5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-hw, -h + 3);
    ctx.lineTo(-hw - 6, -h + 1);
    ctx.lineTo(-hw - 4, -h + 8);
    ctx.closePath();
    ctx.fill();
  } else if (hat === 'catears') {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-12, -h + 3);
    ctx.lineTo(-9, -h - 9);
    ctx.lineTo(-2, -h + 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -h + 3);
    ctx.lineTo(9, -h - 9);
    ctx.lineTo(2, -h + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(-10, -h + 2);
    ctx.lineTo(-8.5, -h - 5);
    ctx.lineTo(-4.5, -h + 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -h + 2);
    ctx.lineTo(8.5, -h - 5);
    ctx.lineTo(4.5, -h + 1);
    ctx.closePath();
    ctx.fill();
  } else if (hat === 'bunny') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-6, -h - 7, 3.8, 8.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6, -h - 7, 3.8, 8.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(-6, -h - 7, 1.8, 5.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -h - 7, 1.8, 5.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'wizard') {
    ctx.fillStyle = '#4338ca';
    ctx.beginPath();
    ctx.ellipse(0, -h, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.moveTo(-9, -h);
    ctx.quadraticCurveTo(-2, -h - 11, 5, -h - 16);
    ctx.quadraticCurveTo(3, -h - 8, 9, -h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7, -h - 3.5, 14, 2.5);
  } else if (hat === 'party') {
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(-7, -h + 1);
    ctx.lineTo(0, -h - 14);
    ctx.lineTo(7, -h + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -h - 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'viking') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-8, -h - 3);
    ctx.quadraticCurveTo(-15, -h - 7, -14, -h - 14);
    ctx.quadraticCurveTo(-10, -h - 9, -6, -h - 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -h - 3);
    ctx.quadraticCurveTo(15, -h - 7, 14, -h - 14);
    ctx.quadraticCurveTo(10, -h - 9, 6, -h - 6);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -h + 1, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-10, -h - 1, 20, 3);
  } else if (hat === 'astronaut') {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(0, -h - 10);
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(0, -h - 11.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(-6, -h - 2, 12, 3.5, 1.5);
    ctx.fill();
  } else if (hat === 'sprout') {
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -h + 1);
    ctx.lineTo(0, -h - 8);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(-5, -h - 8, 5, 2.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(5, -h - 9, 5, 2.8, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'bow') {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(-2, -h - 2);
    ctx.lineTo(-10, -h - 7);
    ctx.lineTo(-10, -h + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -h - 2);
    ctx.lineTo(10, -h - 7);
    ctx.lineTo(10, -h + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, -h - 2.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'pumpkin') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-2, -h - 13, 4, 4);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, -h - 6, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#431407';
    ctx.fillRect(-5, -h - 8, 3, 3);
    ctx.fillRect(2, -h - 8, 3, 3);
    ctx.fillRect(-3, -h - 4, 6, 2);
  } else if (hat === 'bat') {
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.moveTo(-16, -h - 4);
    ctx.lineTo(-6, -h - 8);
    ctx.lineTo(-6, -h);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -h - 4);
    ctx.lineTo(6, -h - 8);
    ctx.lineTo(6, -h);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(0, -h - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.fillRect(-3, -h - 7, 2, 2);
    ctx.fillRect(2, -h - 7, 2, 2);
  } else if (hat === 'ghost') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(0, -h - 7, 8, Math.PI, 0);
    ctx.lineTo(8, -h);
    ctx.lineTo(4, -h - 3);
    ctx.lineTo(0, -h);
    ctx.lineTo(-4, -h - 3);
    ctx.lineTo(-8, -h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -h - 8, 2, 3);
    ctx.fillRect(2, -h - 8, 2, 3);
  } else if (hat === 'witch') {
    ctx.fillStyle = '#311042';
    ctx.beginPath();
    ctx.moveTo(-16, -h);
    ctx.lineTo(16, -h);
    ctx.lineTo(0, -h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-7, -h - 5, 14, 3);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-2, -h - 6, 4, 5);
  } else if (hat === 'skull') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -h - 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -h - 9, 3, 3);
    ctx.fillRect(1, -h - 9, 3, 3);
    ctx.fillRect(-3, -h - 4, 6, 2);
  } else if (hat === 'spider') {
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, -h - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -h - 6);
    ctx.lineTo(-13, -h - 11);
    ctx.moveTo(-5, -h - 4);
    ctx.lineTo(-14, -h - 2);
    ctx.moveTo(5, -h - 6);
    ctx.lineTo(13, -h - 11);
    ctx.moveTo(5, -h - 4);
    ctx.lineTo(14, -h - 2);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-3, -h - 7, 1.5, 1.5);
    ctx.fillRect(1, -h - 7, 1.5, 1.5);
  } else if (hat === 'santa') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-10, -h);
    ctx.quadraticCurveTo(-2, -h - 14, 12, -h - 8);
    ctx.lineTo(14, -h - 4);
    ctx.lineTo(4, -h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-12, -h - 2, 22, 4.5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(14, -h - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'elf') {
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(-10, -h);
    ctx.quadraticCurveTo(0, -h - 15, 13, -h - 9);
    ctx.lineTo(4, -h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-10, -h - 2, 18, 3);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(13, -h - 9, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'antlers') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -h + 1);
    ctx.lineTo(-9, -h - 9);
    ctx.lineTo(-12, -h - 12);
    ctx.moveTo(-8, -h - 6);
    ctx.lineTo(-13, -h - 7);
    ctx.moveTo(6, -h + 1);
    ctx.lineTo(9, -h - 9);
    ctx.lineTo(12, -h - 12);
    ctx.moveTo(8, -h - 6);
    ctx.lineTo(13, -h - 7);
    ctx.stroke();
  } else if (hat === 'earmuffs') {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -h + 5, hw + 1, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(-hw - 1, -h + 9, 3.8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(hw + 1, -h + 9, 3.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'winterbeanie') {
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(0, -h + 1, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.roundRect(-11, -h - 2, 22, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -h - 10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'tophatsnowman') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-13, -h - 2, 26, 3, 1.5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-8, -h - 13, 16, 11, 1.5);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-8, -h - 5, 16, 2.5);
  } else if (hat === 'turkeyhat') {
    const featherColors = ['#dc2626', '#f97316', '#facc15', '#b45309', '#991b1b'];
    featherColors.forEach((fc, i) => {
      const ang = -Math.PI * 0.8 + (i / 4) * Math.PI * 0.6;
      ctx.save();
      ctx.translate(0, -h + 1);
      ctx.rotate(ang);
      ctx.fillStyle = fc;
      ctx.beginPath();
      ctx.ellipse(0, -9, 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -h, 8.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, -h - 3);
    ctx.lineTo(5, -h - 1);
    ctx.lineTo(0, -h + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-1, -h + 1, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'pilgrimhat') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-13, -h - 2, 26, 3.5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-8.5, -h - 14, 17, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-8.5, -h - 5.5, 17, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, -h - 6.5, 6, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1.5, -h - 5, 3, 2);
  } else if (hat === 'feathers') {
    const fCols = ['#b45309', '#dc2626', '#f59e0b', '#fbbf24'];
    fCols.forEach((fc, idx) => {
      const rot = -0.55 + idx * 0.36;
      ctx.save();
      ctx.translate(0, -h);
      ctx.rotate(rot);
      ctx.fillStyle = fc;
      ctx.beginPath();
      ctx.ellipse(0, -10, 3.2, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(-9, -h - 2, 18, 3.5, 1.5);
    ctx.fill();
  } else if (hat === 'acornhat') {
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -h + 1, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(-11, -h - 2, 22, 4, 2);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -h - 8);
    ctx.lineTo(2, -h - 14);
    ctx.stroke();
  }

  // 5. Eyes & Cute Mouth Expression (centered slightly forward)
  const eye = avatarConfig.eyeStyle || 'normal';
  const fcx = width * 0.05; // subtle forward gaze shift
  const fcy = -h + faceH * 0.56;
  const eyeSep = width * 0.24;
  const lx = fcx - eyeSep;
  const rx = fcx + eyeSep;
  const ink = palette.inkColor;
  const shine = palette.catchlightColor;

  const drawDomeEye = (ex: number, ey: number, rX: number, rY: number) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(ex - rX, ey + rY * 0.65);
    ctx.bezierCurveTo(ex - rX, ey - rY * 1.15, ex + rX, ey - rY * 1.15, ex + rX, ey + rY * 0.65);
    ctx.quadraticCurveTo(ex, ey + rY * 0.32, ex - rX, ey + rY * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(ex - rX * 0.34, ey - rY * 0.22, Math.max(1.1, rX * 0.38), 0, Math.PI * 2);
    ctx.fill();
  };

  const drawUSmile = (cx: number, sy: number, sw: number, depth: number) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.6, width * 0.068);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - sw, sy);
    ctx.bezierCurveTo(cx - sw * 0.7, sy + depth, cx + sw * 0.7, sy + depth, cx + sw, sy);
    ctx.stroke();
  };

  if (eye === 'normal') {
    drawDomeEye(lx, fcy - 1, 3.4, 4.2);
    drawDomeEye(rx, fcy - 1, 3.4, 4.2);
    drawUSmile(fcx, fcy + 0.8, 2.8, 3.6);
  } else if (eye === 'happy') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - 3, fcy);
    ctx.quadraticCurveTo(lx, fcy - 4.5, lx + 3, fcy);
    ctx.moveTo(rx - 3, fcy);
    ctx.quadraticCurveTo(rx, fcy - 4.5, rx + 3, fcy);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(fcx - 3.6, fcy + 1);
    ctx.bezierCurveTo(fcx - 3.2, fcy + 5.6, fcx + 3.2, fcy + 5.6, fcx + 3.6, fcy + 1);
    ctx.closePath();
    ctx.fill();
  } else if (eye === 'wink') {
    drawDomeEye(lx, fcy - 1, 3.4, 4.2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx - 3, fcy - 0.5);
    ctx.quadraticCurveTo(rx, fcy - 4, rx + 3, fcy - 0.5);
    ctx.stroke();
    drawUSmile(fcx, fcy + 1, 2.8, 3.5);
  } else if (eye === 'kawaii') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.6)';
    ctx.beginPath();
    ctx.ellipse(lx - 1.5, fcy + 3.4, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 1.5, fcy + 3.4, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(lx, fcy - 1, 3.2, 3.7, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, fcy - 1, 3.2, 3.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(lx - 1, fcy - 2.2, 1.3, 0, Math.PI * 2);
    ctx.arc(rx - 1, fcy - 2.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    drawUSmile(fcx, fcy + 1.5, 2.2, 2.6);
  } else if (eye === 'starry') {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1, 3.6, 0, Math.PI * 2);
    ctx.arc(rx, fcy - 1, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(lx, fcy - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(rx, fcy - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    drawUSmile(fcx, fcy + 1.4, 2.8, 3.4);
  } else if (eye === 'love') {
    const drawHeart = (hx: number, hy: number) => {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 2.8);
      ctx.bezierCurveTo(hx - 4.2, hy, hx - 4, hy - 3.6, hx, hy - 1.2);
      ctx.bezierCurveTo(hx + 4, hy - 3.6, hx + 4.2, hy, hx, hy + 2.8);
      ctx.fill();
    };
    drawHeart(lx, fcy - 0.5);
    drawHeart(rx, fcy - 0.5);
    drawUSmile(fcx, fcy + 1.5, 2.6, 3.2);
  } else if (eye === 'cat') {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1.2, 2.9, 0, Math.PI * 2);
    ctx.arc(rx, fcy - 1.2, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(lx - 0.9, fcy - 2.1, 1, 0, Math.PI * 2);
    ctx.arc(rx - 0.9, fcy - 2.1, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fcx - 3.8, fcy + 1.5);
    ctx.quadraticCurveTo(fcx - 1.9, fcy + 4, fcx, fcy + 1.8);
    ctx.quadraticCurveTo(fcx + 1.9, fcy + 4, fcx + 3.8, fcy + 1.5);
    ctx.stroke();
  } else if (eye === 'surprised') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, fcy - 1.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1.5, 1.5, 0, Math.PI * 2);
    ctx.arc(rx, fcy - 1.5, 1.5, 0, Math.PI * 2);
    ctx.ellipse(fcx, fcy + 4.2, 1.9, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (eye === 'sleepy') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - 3, fcy - 0.5);
    ctx.quadraticCurveTo(lx, fcy + 2.2, lx + 3, fcy - 0.5);
    ctx.moveTo(rx - 3, fcy - 0.5);
    ctx.quadraticCurveTo(rx, fcy + 2.2, rx + 3, fcy - 0.5);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(fcx, fcy + 3.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (eye === 'dizzy') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, fcy - 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(lx, fcy - 1, 1.2, 0, Math.PI * 2);
    ctx.arc(rx, fcy - 1, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fcx - 3.5, fcy + 3.2);
    ctx.quadraticCurveTo(fcx - 1.5, fcy + 1.5, fcx, fcy + 3.2);
    ctx.quadraticCurveTo(fcx + 1.5, fcy + 4.8, fcx + 3.5, fcy + 3.2);
    ctx.stroke();
  } else if (eye === 'angry') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - 3, fcy - 4);
    ctx.lineTo(lx + 2.5, fcy - 1.8);
    ctx.moveTo(rx + 3, fcy - 4);
    ctx.lineTo(rx - 2.5, fcy - 1.8);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(lx, fcy + 0.5, 2.2, 0, Math.PI * 2);
    ctx.arc(rx, fcy + 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fcx - 2.8, fcy + 4.2);
    ctx.quadraticCurveTo(fcx, fcy + 2, fcx + 2.8, fcy + 4.2);
    ctx.stroke();
  } else if (eye === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(lx - 4.5, fcy - 4, 9.5, 6, 2);
    ctx.roundRect(rx - 5, fcy - 4, 9.5, 6, 2);
    ctx.fillRect(fcx - 2.5, fcy - 2.5, 5, 1.8);
    ctx.fill();
    drawUSmile(fcx, fcy + 2.4, 2.5, 2.2);
  } else if (eye === 'gamer') {
    ctx.fillStyle = '#082f49';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(fcx - 11, fcy - 4, 22, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.roundRect(fcx - 8, fcy - 1.5, 16, 2.2, 1);
    ctx.fill();
  } else if (eye === 'cyclops') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(fcx, fcy - 1, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(fcx, fcy - 1, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fcx - 1.1, fcy - 2.1, 1.1, 0, Math.PI * 2);
    ctx.fill();
    drawUSmile(fcx, fcy + 4.2, 2.6, 2.5);
  } else if (eye === 'monocle') {
    drawDomeEye(lx, fcy - 1, 3.2, 4);
    ctx.fillStyle = 'rgba(254, 249, 195, 0.35)';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx, fcy - 0.8, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(rx, fcy - 0.8, 2, 0, Math.PI * 2);
    ctx.fill();
    drawUSmile(fcx, fcy + 2.2, 2.6, 2.5);
  } else if (eye === 'robot') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(fcx - 11, fcy - 4, 22, 7.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.roundRect(lx - 2.5, fcy - 2, 5, 3, 1.2);
    ctx.roundRect(rx - 2.5, fcy - 2, 5, 3, 1.2);
    ctx.fill();
  }

  ctx.restore();

  // Floating name tag
  if (nameTag) {
    ctx.save();
    ctx.font = 'bold 10px sans-serif';
    const textWidth = ctx.measureText(nameTag).width;
    const tagPad = 6;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.roundRect(x + width / 2 - textWidth / 2 - tagPad, y - 26, textWidth + tagPad * 2, 16, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameTag, x + width / 2, y - 18);

    if (isFinished) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('Arrived', x + width / 2, y - 35);
    }
    ctx.restore();
  }
}

function formattedTime(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const cs = Math.floor((ms % 1000) / 10);
  return `${m > 0 ? `${m}:` : ''}${s < 10 && m > 0 ? '0' : ''}${s}.${cs < 10 ? '0' : ''}${cs}s`;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  map,
  avatar,
  onVictory,
  onExit,
  onPlayAnother,
  isVerificationMode = false,
  party,
  onLeaveParty,
  onSelectPartyMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerDisplayRef = useRef<HTMLSpanElement | null>(null);

  const myId = getPartyPlayerId();
  const isHost = party ? party.hostId === myId : false;
  const peerName = party ? (isHost ? party.guestName || 'Player 2' : party.hostName || 'Player 1') : '';
  const peerAvatar = party ? (isHost ? party.guestAvatar : party.hostAvatar) : null;

  // Stable refs for callbacks and current values so game loop does not restart on parent re-renders
  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const onPlayAnotherRef = useRef(onPlayAnother);
  onPlayAnotherRef.current = onPlayAnother;
  const onSelectPartyMapRef = useRef(onSelectPartyMap);
  onSelectPartyMapRef.current = onSelectPartyMap;
  const partyRef = useRef(party);
  partyRef.current = party;
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const mapRef = useRef(map);
  mapRef.current = map;
  const consoleMode = useConsoleMode();
  const [showConsolePauseMenu, setShowConsolePauseMenu] = useState(false);
  const showConsolePauseMenuRef = useRef(false);
  showConsolePauseMenuRef.current = showConsolePauseMenu;

  useEffect(() => {
    const handleTogglePauseMenu = () => {
      sounds.playClick();
      setShowConsolePauseMenu((prev) => !prev);
    };
    window.addEventListener('cag_console_menu_toggle', handleTogglePauseMenu);
    return () => {
      window.removeEventListener('cag_console_menu_toggle', handleTogglePauseMenu);
    };
  }, []);

  useEffect(() => {
    if (showConsolePauseMenu) {
      const id = requestAnimationFrame(() => {
        focusFirstInActiveScope();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [showConsolePauseMenu]);

  // Real-time multi-peer position refs for 60fps canvas access without React re-render jitter
  const peerPositionsRef = useRef<Record<string, PlayerPosition>>({});
  const peerRenderMapRef = useRef<
    Record<
      string,
      {
        x: number;
        y: number;
        faceRight: boolean;
        isDead: boolean;
        finished: boolean;
      }
    >
  >({});

  useEffect(() => {
    if (!party) {
      peerPositionsRef.current = {};
      peerRenderMapRef.current = {};
      return;
    }
    const seeded: Record<string, PlayerPosition> = { ...getLivePeerPositions() };
    if (party.players) {
      for (const p of Object.values(party.players)) {
        if (p.id !== myId && p.pos) {
          seeded[p.id] = p.pos;
        }
      }
    }
    peerPositionsRef.current = seeded;

    const activeIds = new Set(Object.keys(party.players || {}));
    for (const existingId of Object.keys(peerRenderMapRef.current)) {
      if (!activeIds.has(existingId)) {
        delete peerRenderMapRef.current[existingId];
      }
    }

    const unsubscribe = subscribePeerPositions(party.id, (pid, pos) => {
      if (pid !== myId) {
        peerPositionsRef.current[pid] = pos;
      }
    });
    return unsubscribe;
  }, [party, myId]);

  // Race countdown state
  const [countdown, setCountdown] = useState<number | null>(() => {
    return party && party.gameMode === 'race' ? 3 : null;
  });
  const countdownRef = useRef<number | null>(countdown);
  countdownRef.current = countdown;

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      sounds.playJump();
      const t = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(t);
    } else if (countdown === 0) {
      sounds.playVictory();
      const t = setTimeout(() => setCountdown(null), 700);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  // Co-op arrival tracking & Free Play goal banner
  const [localFinished, setLocalFinished] = useState(false);
  const [freeFlagBanner, setFreeFlagBanner] = useState(false);
  const peerFinished = Boolean(
    (isHost ? party?.guestPos?.finished : party?.hostPos?.finished) ||
    (isHost ? party?.results?.guestFinished : party?.results?.hostFinished)
  );
  // Stats state for HUD
  const [deaths, setDeaths] = useState(0);
  const [coinsCollected, setCoinsCollected] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);
  const [isMuted, setIsMuted] = useState(sounds.getMuted());
  const [touchEnabled, setTouchEnabled] = useState(false);
  const [vaultLockedNotice, setVaultLockedNotice] = useState<string | null>(null);
  const [vaultJustUnlocked, setVaultJustUnlocked] = useState(false);
  const [pluginNotice, setPluginNotice] = useState<string | null>(null);
  const pluginNoticeTimerRef = useRef<number | null>(null);
  const activeGameMode = map.gameMode || 'classic';

  const partyResultsTriggeredRef = useRef(false);

  useEffect(() => {
    partyResultsTriggeredRef.current = false;
    setLocalFinished(false);
  }, [map.id, party?.id, party?.status]);

  useEffect(() => {
    if (!party || party.gameMode === 'free' || partyResultsTriggeredRef.current) return;
    if (party.gameMode === 'race' && party.results?.winnerId) {
      partyResultsTriggeredRef.current = true;
      const myFinishTime =
        (isHost ? party.results.hostTime : party.results.guestTime) ?? 0;
      const t = window.setTimeout(() => {
        onVictoryRef.current(myFinishTime, deaths);
      }, 800);
      return () => window.clearTimeout(t);
    }
    if (
      party.gameMode === 'coop' &&
      ((party.results?.hostFinished && party.results?.guestFinished) ||
        (localFinished && peerFinished))
    ) {
      partyResultsTriggeredRef.current = true;
      const myFinishTime =
        (isHost ? party.results?.hostTime : party.results?.guestTime) ?? 0;
      const t = window.setTimeout(() => {
        onVictoryRef.current(myFinishTime, deaths);
      }, 700);
      return () => window.clearTimeout(t);
    }
  }, [party, isHost, localFinished, peerFinished, deaths]);

  // Input states stored in refs to avoid re-rendering loop
  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false,
  });

  // Sound mute handler
  const handleToggleMute = useCallback(() => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  }, []);

  // Detect touch support on mount
  useEffect(() => {
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      setTouchEnabled(true);
    }
  }, []);

  // Register gameplay active so global D-pad navigator only targets HUD when focused
  useEffect(() => {
    registerGameplayActive(true);
    return () => registerGameplayActive(false);
  }, []);

  // Main Game Loop Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let isRunning = true;

    // Canvas sizing (adapts automatically to Console Mode 6/7th pane or full screen)
    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      canvas.width = parent?.clientWidth || window.innerWidth;
      canvas.height = parent?.clientHeight || window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    const parentObserver =
      typeof ResizeObserver !== 'undefined' && canvas.parentElement
        ? new ResizeObserver(() => resizeCanvas())
        : null;
    if (parentObserver && canvas.parentElement) {
      parentObserver.observe(canvas.parentElement);
    }

    // Find initial spawn point
    const spawnElem = map.elements.find((e) => e.type === 'spawn') || {
      x: 100,
      y: 350,
      width: 32,
      height: 32,
    };

    const initialSpawnX = spawnElem.x;
    const initialSpawnY = spawnElem.y;
    let respawnX = initialSpawnX;
    let respawnY = initialSpawnY;

    // Player physics state
    const player = {
      x: respawnX,
      y: respawnY,
      width: 30,
      height: 30,
      vx: 0,
      vy: 0,
      isGrounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      squashX: 1,
      squashY: 1,
      facing: 'right' as 'left' | 'right',
      dead: false,
      deathTimer: 0,
    };

    // Dynamic phone zoom-out scale so narrow mobile viewports show much more of the level
    const getWorldScale = () => {
      if (canvas.width >= 960 && canvas.height >= 540) return 1;
      return Math.max(0.46, Math.min(0.82, Math.min(canvas.width / 1020, canvas.height / 580)));
    };

    // Camera state
    const initialWorldScale = getWorldScale();
    const camera = {
      x: player.x - (canvas.width / initialWorldScale) * 0.42,
      y: player.y - (canvas.height / initialWorldScale) * 0.56,
    };

    // Level elements (cloned so coins can be collected)
    const elements: LevelElement[] = JSON.parse(JSON.stringify(map.elements));
    const coinCount = elements.filter(
      (e) => e.type === 'coin' || e.type === 'present' || e.type === 'pumpkinpie' || e.behavior === 'coin'
    ).length;
    setTotalCoins(coinCount);
    let coinsEarned = 0;
    const collectedCoins = new Set<string>();
    const reachedCheckpoints = new Set<string>();
    let wasVaultUnlocked = coinCount === 0;
    let lastLockedNoticeTime = 0;
    const speedLimitMs = Math.max(10, map.timeLimitSec || 45) * 1000;

    // Visual particles
    const particles: Particle[] = [];
    const trailParticles: Particle[] = [];
    let screenShake = 0;

    // Falling snowflakes, leaves & custom theme ambient particles simulation
    interface Snowflake {
      x: number;
      y: number;
      radius: number;
      speedY: number;
      speedX: number;
      opacity: number;
      rot?: number;
      vRot?: number;
      color?: string;
    }
    const addonThemes = getAllActiveAddonThemes();
    const theme = map.theme || 'Grassland';
    const activeCustomTheme =
      map.customTheme &&
      (!['Grassland', 'Volcano', 'Cyber', 'Underground', 'Halloween', 'Christmas', 'Thanksgiving'].includes(theme) ||
        theme === map.customTheme.name)
        ? map.customTheme
        : addonThemes.find((at) => at.name === theme);
    const hasZoneParticles = (map.themeZones || []).some((z) => {
      const pal = resolveSingleThemePalette(z.theme, z.customTheme, addonThemes);
      return pal.particleType !== 'none';
    });

    const snowflakes: Snowflake[] = [];
    const baseParticlePal = resolveSingleThemePalette(theme, activeCustomTheme, addonThemes);
    const customParticleType =
      baseParticlePal.particleType !== 'none'
        ? baseParticlePal.particleType
        : hasZoneParticles
        ? 'snow'
        : 'none';
    const autumnLeafColors = ['#f97316', '#d97706', '#dc2626', '#eab308', '#b45309'];
    if (customParticleType && customParticleType !== 'none') {
      const count = customParticleType === 'stars' ? 60 : customParticleType === 'leaves' ? 48 : 75;
      for (let i = 0; i < count; i++) {
        snowflakes.push({
          x: Math.random() * (canvas.width || 1200),
          y: Math.random() * (canvas.height || 800),
          radius:
            customParticleType === 'rain'
              ? 1.5
              : customParticleType === 'leaves'
              ? 4 + Math.random() * 4
              : 1.5 + Math.random() * 2.5,
          speedY:
            customParticleType === 'embers' || customParticleType === 'spores'
              ? -(0.6 + Math.random() * 1.4)
              : customParticleType === 'rain'
              ? 4.5 + Math.random() * 2.5
              : customParticleType === 'stars'
              ? 0.05
              : 0.8 + Math.random() * 1.6,
          speedX:
            customParticleType === 'rain'
              ? -0.8
              : (Math.random() - 0.5) * 0.8,
          opacity: 0.35 + Math.random() * 0.65,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.06,
          color:
            customParticleType === 'leaves' && !(map.customTheme && map.customTheme.name === map.theme)
              ? autumnLeafColors[i % autumnLeafColors.length]
              : undefined,
        });
      }
    }

    // Lava bubbles simulation
    const lavaBubbles: LavaBubble[] = [];
    const lavaElements = elements.filter((e) => e.type === 'lava');
    lavaElements.forEach((lava) => {
      const count = Math.max(3, Math.floor(lava.width / 40));
      for (let i = 0; i < count; i++) {
        lavaBubbles.push({
          x: lava.x + Math.random() * lava.width,
          y: lava.y + Math.random() * lava.height,
          radius: 2 + Math.random() * 4,
          speed: 0.5 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
        });
      }
    });

    // Enemies Simulation (Chaser, Hopper, Flyer, Turret, Spikeball) & Projectiles
    const enemyTypesSet = new Set(['chaser', 'hopper', 'flyer', 'turret', 'spikeball']);
    const runtimeEnemies: RuntimeEnemy[] = elements
      .filter((e) => enemyTypesSet.has(e.type))
      .map((e) => {
        const kind = e.type as RuntimeEnemy['kind'];
        return {
          id: e.id,
          kind,
          initialX: e.x,
          initialY: e.y,
          x: e.x,
          y: e.y,
          width: e.width || (kind === 'flyer' ? 34 : kind === 'turret' ? 32 : 30),
          height: e.height || (kind === 'flyer' ? 26 : kind === 'turret' ? 34 : 30),
          vx: kind === 'spikeball' ? (e.chaseSpeed || 2.8) : 0,
          vy: 0,
          facing: 'left' as const,
          chaseSpeed: e.chaseSpeed || (kind === 'spikeball' ? 2.8 : 2.4),
          patrolRange: e.patrolRange || 140,
          detectionRange: e.detectionRange || 380,
          fireIntervalMs: e.fireIntervalMs || 1800,
          fireCooldownMs: 900,
          hopCooldownMs: 450,
          aimAngle: Math.PI,
          spinAngle: 0,
          patrolStartX: e.x,
          isAlert: false,
          isSquished: false,
          squishTimer: 0,
          walkTimer: 0,
          isGrounded: false,
        };
      });

    const enemyProjectiles: EnemyProjectile[] = [];

    const resetEnemiesState = () => {
      enemyProjectiles.length = 0;
      runtimeEnemies.forEach((c) => {
        c.x = c.initialX;
        c.y = c.initialY;
        c.vx = c.kind === 'spikeball' ? c.chaseSpeed : 0;
        c.vy = 0;
        c.facing = 'left';
        c.fireCooldownMs = 900;
        c.hopCooldownMs = 450;
        c.aimAngle = Math.PI;
        c.spinAngle = 0;
        c.isAlert = false;
        c.isSquished = false;
        c.squishTimer = 0;
        c.walkTimer = 0;
        c.isGrounded = false;
      });
    };

    // Timing
    let startTime = performance.now();
    let lastTime = performance.now();
    let currentDeaths = 0;
    let gameCleared = false;

    let gravityDir: 1 | -1 = 1;
    let gravityFlipCooldown = 0;
    let portalCooldown = 0;

    // Clean Reset to Starting Point (Never freezes, restarts clock and player physics)
    const resetToStart = () => {
      gameCleared = false;
      player.dead = false;
      player.deathTimer = 0;
      player.x = initialSpawnX;
      player.y = initialSpawnY;
      player.vx = 0;
      player.vy = 0;
      player.isGrounded = false;
      player.squashX = 1;
      player.squashY = 1;
      gravityDir = 1;
      gravityFlipCooldown = 0;
      portalCooldown = 0;
      respawnX = initialSpawnX;
      respawnY = initialSpawnY;
      const resetWorldScale = getWorldScale();
      camera.x = player.x - (canvas.width / resetWorldScale) * 0.42;
      camera.y = player.y - (canvas.height / resetWorldScale) * 0.56;
      collectedCoins.clear();
      coinsEarned = 0;
      wasVaultUnlocked = coinCount === 0;
      setCoinsCollected(0);
      setVaultLockedNotice(null);
      setVaultJustUnlocked(false);
      setPluginNotice(null);
      reachedCheckpoints.clear();
      resetEnemiesState();
      resetPluginsState();
      startTime = performance.now();
      currentDeaths = 0;
      setDeaths(0);
      sounds.playJump();
      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent =
          activeGameMode === 'speed_trial' ? formattedTime(speedLimitMs) : '0.00s';
      }
    };

    const handleRestartEvent = () => {
      resetToStart();
    };
    window.addEventListener('cag_restart_level', handleRestartEvent);

    // Keyboard handlers
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        inputRef.current.left = true;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        inputRef.current.right = true;
      }
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        if (!inputRef.current.up) {
          inputRef.current.jumpPressed = true;
        }
        inputRef.current.up = true;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        inputRef.current.down = true;
      }
      if (code === 'KeyR') {
        // Full Reset straight to start
        resetToStart();
      }
      if (code === 'KeyM') {
        handleToggleMute();
      }
      if ((code === 'KeyK' || e.key === 'k' || e.key === 'K') && !isVerificationMode && onPlayAnotherRef.current) {
        sounds.playClick();
        onPlayAnotherRef.current();
      }
      if (code === 'Escape') {
        onExitRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = false;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        inputRef.current.up = false;
        // Variable jump height
        if (player.vy * gravityDir < -3) {
          player.vy *= 0.45;
        }
      }
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.down = false;
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.jumpPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Broadcast initial spawn position immediately so peer sees us right away
    if (partyRef.current) {
      updatePlayerPosition(partyRef.current.id, isHostRef.current, {
        x: Math.round(respawnX),
        y: Math.round(respawnY),
        vx: 0,
        vy: 0,
        faceRight: true,
        isDead: false,
        finished: false,
        updatedAt: Date.now(),
      });
    }

    // Particle Spawner
    const spawnDeathParticles = (x: number, y: number, color: string) => {
      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 6;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          color,
          size: 4 + Math.random() * 5,
          alpha: 1,
          life: 0,
          maxLife: 25 + Math.random() * 20,
        });
      }
    };

    const spawnLandDust = (x: number, y: number) => {
      for (let i = 0; i < 6; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: gravityDir === 1 ? y + player.height : y,
          vx: (Math.random() - 0.5) * 3,
          vy: gravityDir === 1 ? -Math.random() * 1.5 : Math.random() * 1.5,
          color: '#cbd5e1',
          size: 3 + Math.random() * 3,
          alpha: 0.8,
          life: 0,
          maxLife: 15,
        });
      }
    };

    let lastPositionSyncTime = 0;
    let hasArrivedAtFlag = false;
    let flagFinishTimeMs: number | undefined = undefined;
    let prevGamepadJump = false;
    let prevGamepadX = false;

    // =========================================================================
    // Advanced Plugins Live Runtime Execution Engine (Coroutines & Events)
    // =========================================================================
    let gravityScale = 1;
    let speedScale = 1;
    let shieldTimer = 0;
    let pluginRunToken = 1;
    let pluginJustJumped = false;
    const frameWaiters: Array<{ resolve: () => void; remainingSec: number; token: number }> = [];

    const advancePluginCoroutines = (dtSec: number) => {
      for (let i = frameWaiters.length - 1; i >= 0; i--) {
        const w = frameWaiters[i];
        if (w.token !== pluginRunToken) {
          frameWaiters.splice(i, 1);
          w.resolve();
          continue;
        }
        w.remainingSec -= dtSec;
        if (w.remainingSec <= 0) {
          frameWaiters.splice(i, 1);
          w.resolve();
        }
      }
    };

    interface PluginInstance {
      elem: LevelElement;
      initialX: number;
      initialY: number;
      visible: boolean;
      varValue: number;
      oscPhase: number;
      touchActive: boolean;
      nearActive: boolean;
      compiled: CompiledPluginProgram;
      api: PluginRuntimeApi;
      onTickBusy: boolean;
      onTouchBusy: boolean;
      onNearBusy: boolean;
      onJumpBusy: boolean;
    }

    const pluginInstances: PluginInstance[] = [];
    const pluginInstanceById = new Map<string, PluginInstance>();

    const showPluginToast = (msg: string) => {
      const clean = String(msg || '').trim();
      if (!clean) return;
      setPluginNotice(clean);
      if (pluginNoticeTimerRef.current) {
        window.clearTimeout(pluginNoticeTimerRef.current);
      }
      pluginNoticeTimerRef.current = window.setTimeout(() => {
        setPluginNotice(null);
      }, 2600);
    };

    const createPluginApi = (inst: PluginInstance, capturedToken: () => number): PluginRuntimeApi => {
      const isAlive = () => isRunning && capturedToken() === pluginRunToken;
      const nextFrame = () =>
        new Promise<void>((resolve) => {
          if (!isAlive()) {
            resolve();
            return;
          }
          frameWaiters.push({ resolve, remainingSec: 0, token: pluginRunToken });
        });
      const wait = (seconds: number) =>
        new Promise<void>((resolve) => {
          if (!isAlive()) {
            resolve();
            return;
          }
          frameWaiters.push({
            resolve,
            remainingSec: Math.max(0.016, Number(seconds) || 0.1),
            token: pluginRunToken,
          });
        });

      return {
        alive: isAlive,
        nextFrame,
        wait,
        forever: async (body) => {
          let guard = 0;
          while (isAlive() && guard < 100000) {
            guard += 1;
            await body();
            if (!isAlive()) break;
            await nextFrame();
          }
        },
        repeatUntil: async (cond, body) => {
          let guard = 0;
          while (isAlive() && !cond() && guard < 100000) {
            guard += 1;
            await body();
            if (!isAlive()) break;
            await nextFrame();
          }
        },
        touchingPlayer: () =>
          !player.dead &&
          inst.visible &&
          player.x < inst.elem.x + inst.elem.width &&
          player.x + player.width > inst.elem.x &&
          player.y < inst.elem.y + inst.elem.height &&
          player.y + player.height > inst.elem.y,
        playerFalling: () => player.vy * gravityDir > 0.5,
        playerGrounded: () => player.isGrounded,
        distanceToPlayer: () => {
          const px = player.x + player.width / 2;
          const py = player.y + player.height / 2;
          const ix = inst.elem.x + inst.elem.width / 2;
          const iy = inst.elem.y + inst.elem.height / 2;
          return Math.hypot(px - ix, py - iy);
        },
        coins: () => coinsEarned,
        timer: () => Math.max(0, (performance.now() - startTime) / 1000),
        isVisible: () => inst.visible,
        getVar: () => inst.varValue,
        setVar: (val: number) => {
          inst.varValue = Number(val) || 0;
        },
        changeVar: (delta: number) => {
          inst.varValue += Number(delta) || 0;
        },
        moveItem: (dx: number, dy: number) => {
          inst.elem.x += Number(dx) || 0;
          inst.elem.y += Number(dy) || 0;
        },
        oscillate: (axis: 'horizontal' | 'vertical', range: number, speed: number) => {
          inst.oscPhase += (Number(speed) || 2) * 0.045;
          const offset = Math.sin(inst.oscPhase) * (Number(range) || 40);
          if (axis === 'horizontal') {
            inst.elem.x = inst.initialX + offset;
          } else {
            inst.elem.y = inst.initialY + offset;
          }
        },
        chasePlayer: (speed: number) => {
          const spd = Math.max(0.2, Math.min(14, Number(speed) || 2.2));
          const px = player.x + player.width / 2;
          const py = player.y + player.height / 2;
          const ix = inst.elem.x + inst.elem.width / 2;
          const iy = inst.elem.y + inst.elem.height / 2;
          const dx = px - ix;
          const dy = py - iy;
          const dist = Math.hypot(dx, dy);
          if (dist > 2) {
            inst.elem.x += (dx / dist) * spd;
            inst.elem.y += (dy / dist) * spd;
          }
        },
        resetPosition: () => {
          inst.elem.x = inst.initialX;
          inst.elem.y = inst.initialY;
        },
        launchPlayer: (vx: number, vy: number) => {
          if (typeof vx === 'number' && !Number.isNaN(vx) && vx !== 0) {
            player.vx = vx;
          }
          player.vy = typeof vy === 'number' && !Number.isNaN(vy) ? vy : -16;
          player.isGrounded = false;
          player.squashX = 0.65;
          player.squashY = 1.4;
        },
        giveCoin: (amount: number) => {
          const add = Math.round(Number(amount) || 1);
          coinsEarned = Math.max(0, coinsEarned + add);
          setCoinsCollected(coinsEarned);
        },
        hurtPlayer: () => {
          triggerDeath('spike');
        },
        winLevel: () => {
          const currentParty = partyRef.current;
          if (currentParty) {
            if (currentParty.gameMode === 'race') {
              triggerPartyRaceVictory();
            } else if (currentParty.gameMode === 'coop') {
              triggerPartyCoopArrival();
            } else {
              triggerPartyFreeArrival();
            }
          } else {
            triggerVictory();
          }
        },
        setGravity: (scale: number) => {
          gravityScale = Math.max(0.15, Math.min(3.5, Number(scale) || 1));
        },
        setSpeed: (scale: number) => {
          speedScale = Math.max(0.25, Math.min(3.5, Number(scale) || 1));
        },
        grantShield: (seconds: number) => {
          shieldTimer = Math.max(shieldTimer, Math.max(0.5, Number(seconds) || 4));
        },
        spawnParticles: (color: string, count: number) => {
          const n = Math.max(1, Math.min(40, Math.round(Number(count) || 10)));
          const cx = inst.elem.x + inst.elem.width / 2;
          const cy = inst.elem.y + inst.elem.height / 2;
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 4.5;
            particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 1,
              color: color || '#38bdf8',
              size: 3 + Math.random() * 3,
              alpha: 1,
              life: 0,
              maxLife: 22 + Math.random() * 14,
            });
          }
        },
        playSound: (soundName: string) => {
          const s = String(soundName || '').toLowerCase();
          if (s === 'jump') sounds.playJump();
          else if (s === 'spring') sounds.playSpring();
          else if (s === 'checkpoint') sounds.playCheckpoint();
          else if (s === 'victory') sounds.playVictory();
          else if (s === 'hurt' || s === 'spike') sounds.playSpikeDeath();
          else if (s === 'lava') sounds.playLavaDeath();
          else if (s === 'click') sounds.playClick();
          else sounds.playCoin();
        },
        showMessage: (text: string) => {
          showPluginToast(text);
        },
        hideItem: () => {
          inst.visible = false;
        },
        showItem: () => {
          inst.visible = true;
        },
      };
    };

    const runPluginHandler = (
      fn: ((api: PluginRuntimeApi) => unknown) | undefined,
      api: PluginRuntimeApi,
      setBusy?: (busy: boolean) => void
    ) => {
      if (!fn) return;
      try {
        const res = fn(api);
        if (res && typeof (res as Promise<unknown>).then === 'function') {
          if (setBusy) setBusy(true);
          (res as Promise<unknown>)
            .catch(() => {})
            .finally(() => {
              if (setBusy) setBusy(false);
            });
        }
      } catch {}
    };

    const startPluginInstances = () => {
      const tokenSnapshot = pluginRunToken;
      for (const inst of pluginInstances) {
        inst.api = createPluginApi(inst, () => tokenSnapshot);
        runPluginHandler(inst.compiled.onStart, inst.api);
      }
    };

    const resetPluginsState = () => {
      pluginRunToken += 1;
      gravityScale = 1;
      speedScale = 1;
      shieldTimer = 0;
      pluginJustJumped = false;
      advancePluginCoroutines(999);
      for (const inst of pluginInstances) {
        inst.elem.x = inst.initialX;
        inst.elem.y = inst.initialY;
        inst.visible = true;
        inst.varValue = 0;
        inst.oscPhase = 0;
        inst.touchActive = false;
        inst.nearActive = false;
        inst.onTickBusy = false;
        inst.onTouchBusy = false;
        inst.onNearBusy = false;
        inst.onJumpBusy = false;
      }
      startPluginInstances();
    };

    for (const elem of elements) {
      const hasEmbeddedPlugin =
        Boolean(elem.pluginId) ||
        Boolean(elem.pluginBlocks && elem.pluginBlocks.length > 0) ||
        Boolean(elem.pluginCode && elem.pluginCode.trim().length > 0);
      const fallbackItem = !hasEmbeddedPlugin && elem.pluginItemId
        ? findPluginItemById(elem.pluginItemId)
        : !hasEmbeddedPlugin && elem.type.startsWith('plugitem_')
        ? findPluginItemById(elem.type)
        : null;

      if (hasEmbeddedPlugin || fallbackItem) {
        let scriptCode = '';
        const useCustom = elem.pluginUseCustomCode ?? fallbackItem?.useCustomCode ?? false;
        const rawCode = elem.pluginCode ?? fallbackItem?.code ?? '';
        const blocks = elem.pluginBlocks ?? fallbackItem?.blocks ?? [];
        if (useCustom && rawCode.trim()) {
          scriptCode = rawCode;
        } else if (blocks.length > 0) {
          scriptCode = compileBlocksToCode(blocks);
        } else if (rawCode.trim()) {
          scriptCode = rawCode;
        }
        if (!scriptCode) continue;

        const compiled = compilePluginCodeString(scriptCode);
        const inst: PluginInstance = {
          elem,
          initialX: elem.x,
          initialY: elem.y,
          visible: true,
          varValue: 0,
          oscPhase: 0,
          touchActive: false,
          nearActive: false,
          compiled,
          api: null as unknown as PluginRuntimeApi,
          onTickBusy: false,
          onTouchBusy: false,
          onNearBusy: false,
          onJumpBusy: false,
        };
        pluginInstances.push(inst);
        pluginInstanceById.set(elem.id, inst);
      }
    }

    const triggerDeath = (cause: 'spike' | 'lava' | 'fall' | 'reset') => {
      if (player.dead) return;
      if (cause !== 'fall' && cause !== 'reset' && shieldTimer > 0) {
        shieldTimer = 0;
        player.vy = -7 * gravityDir;
        sounds.playCheckpoint();
        spawnLandDust(player.x, player.y);
        showPluginToast('Shield Blocked Hazard!');
        return;
      }
      player.dead = true;
      player.deathTimer = 35;
      currentDeaths += 1;
      setDeaths(currentDeaths);
      screenShake = 12;

      const currentParty = partyRef.current;
      if (currentParty) {
        updatePlayerPosition(currentParty.id, isHostRef.current, {
          x: Math.round(player.x),
          y: Math.round(player.y),
          vx: 0,
          vy: 0,
          faceRight: player.facing === 'right',
          isDead: true,
          finished: hasArrivedAtFlag,
          finishTime: flagFinishTimeMs,
          updatedAt: Date.now(),
        });
      }

      if (cause === 'lava') {
        sounds.playLavaDeath();
        spawnDeathParticles(player.x + 15, player.y + 15, '#f97316');
      } else if (cause === 'spike') {
        sounds.playSpikeDeath();
        spawnDeathParticles(player.x + 15, player.y + 15, '#ef4444');
      } else {
        sounds.playSpikeDeath();
        spawnDeathParticles(player.x + 15, player.y + 15, avatarRef.current.color);
      }
    };

    const triggerVictory = () => {
      if (gameCleared) return;
      gameCleared = true;
      sounds.playVictory();

      // Confetti burst
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#4ade80', '#facc15', '#fb923c', '#f43f5e', '#a855f7'],
      });

      const clearTime = Math.floor(performance.now() - startTime);
      setTimeout(() => {
        onVictoryRef.current(clearTime, currentDeaths);
      }, 700);
    };

    const triggerPartyRaceVictory = () => {
      if (gameCleared) return;
      gameCleared = true;
      sounds.playVictory();
      confetti({
        particleCount: 140,
        spread: 90,
        origin: { y: 0.6 },
        colors: ['#facc15', '#fbbf24', '#f59e0b', '#38bdf8', '#a855f7'],
      });
      const clearTime = Math.floor(performance.now() - startTime);
      const currentParty = partyRef.current;
      if (currentParty) {
        updatePlayerPosition(currentParty.id, isHostRef.current, {
          x: Math.round(player.x),
          y: Math.round(player.y),
          vx: 0,
          vy: 0,
          faceRight: player.facing === 'right',
          isDead: false,
          finished: true,
          finishTime: clearTime,
          updatedAt: Date.now(),
        });
        reportPartyPlayerFinish(currentParty.id, isHostRef.current, clearTime, avatarRef.current.name || 'Player');
      }
    };

    const triggerPartyCoopArrival = () => {
      if (hasArrivedAtFlag) return;
      hasArrivedAtFlag = true;
      setLocalFinished(true);
      sounds.playVictory();
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#4ade80', '#facc15'],
      });
      const clearTime = Math.floor(performance.now() - startTime);
      flagFinishTimeMs = clearTime;
      const currentParty = partyRef.current;
      if (currentParty) {
        updatePlayerPosition(currentParty.id, isHostRef.current, {
          x: Math.round(player.x),
          y: Math.round(player.y),
          vx: 0,
          vy: 0,
          faceRight: player.facing === 'right',
          isDead: false,
          finished: true,
          finishTime: clearTime,
          updatedAt: Date.now(),
        });
        reportPartyPlayerFinish(currentParty.id, isHostRef.current, clearTime, avatarRef.current.name || 'Player');
      }
    };

    const triggerPartyFreeArrival = () => {
      if (hasArrivedAtFlag) return;
      hasArrivedAtFlag = true;
      setLocalFinished(true);
      setFreeFlagBanner(true);
      window.setTimeout(() => setFreeFlagBanner(false), 3200);
      sounds.playVictory();
      confetti({
        particleCount: 80,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#4ade80', '#facc15', '#a855f7'],
      });
      const clearTime = Math.floor(performance.now() - startTime);
      flagFinishTimeMs = clearTime;
      const currentParty = partyRef.current;
      if (currentParty) {
        updatePlayerPosition(currentParty.id, isHostRef.current, {
          x: Math.round(player.x),
          y: Math.round(player.y),
          vx: 0,
          vy: 0,
          faceRight: player.facing === 'right',
          isDead: false,
          finished: true,
          finishTime: clearTime,
          updatedAt: Date.now(),
        });
      }
    };

    // Boot plugin onStart scripts after triggerDeath & victory helpers are declared
    startPluginInstances();

    // Main Update Function
    const update = (dt: number) => {
      if (gameCleared || showConsolePauseMenuRef.current) return;

      if (shieldTimer > 0) {
        shieldTimer = Math.max(0, shieldTimer - dt);
      }
      if (gravityFlipCooldown > 0) {
        gravityFlipCooldown = Math.max(0, gravityFlipCooldown - dt);
      }
      if (portalCooldown > 0) {
        portalCooldown = Math.max(0, portalCooldown - dt);
      }
      advancePluginCoroutines(dt);

      // Smoothly interpolate all Wi-Fi peer positions in 60fps frame loop
      for (const [pid, targetPeer] of Object.entries(peerPositionsRef.current)) {
        if (pid === myId || !targetPeer) continue;
        const currentRender = peerRenderMapRef.current[pid];
        if (!currentRender) {
          peerRenderMapRef.current[pid] = {
            x: targetPeer.x,
            y: targetPeer.y,
            faceRight: targetPeer.faceRight,
            isDead: targetPeer.isDead,
            finished: targetPeer.finished,
          };
        } else {
          currentRender.x += (targetPeer.x - currentRender.x) * 0.48;
          currentRender.y += (targetPeer.y - currentRender.y) * 0.48;
          currentRender.faceRight = targetPeer.faceRight;
          currentRender.isDead = targetPeer.isDead;
          currentRender.finished = targetPeer.finished;
        }
      }

      // Freeze movements during race 3..2..1 countdown
      if (countdownRef.current !== null && countdownRef.current > 0) {
        startTime = performance.now();
        if (timerDisplayRef.current) {
          timerDisplayRef.current.textContent = '0.00s';
        }
        return;
      }

      // Update timer display at 60fps directly on DOM without causing component re-render loops
      const elapsed = Math.floor(performance.now() - startTime);
      if (activeGameMode === 'speed_trial') {
        const remaining = Math.max(0, speedLimitMs - elapsed);
        if (timerDisplayRef.current) {
          timerDisplayRef.current.textContent = formattedTime(remaining);
        }
        if (!player.dead && remaining <= 0) {
          triggerDeath('reset');
        }
      } else if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = formattedTime(elapsed);
      }

      // Throttled live position broadcast over Wi-Fi WebSocket (~22Hz)
      const currentParty = partyRef.current;
      const currentIsHost = isHostRef.current;
      if (currentParty && (!hasArrivedAtFlag || currentParty.gameMode === 'free')) {
        const now = performance.now();
        if (now - lastPositionSyncTime > 45) {
          lastPositionSyncTime = now;
          updatePlayerPosition(currentParty.id, currentIsHost, {
            x: Math.round(player.x),
            y: Math.round(player.y),
            vx: Math.round(player.vx * 10) / 10,
            vy: Math.round(player.vy * 10) / 10,
            faceRight: player.facing === 'right',
            isDead: player.dead,
            finished: hasArrivedAtFlag,
            finishTime: flagFinishTimeMs,
            updatedAt: Date.now(),
          });
        }
      }

      // Read live controller / gamepad inputs (joysticks move, A jumps, X resets to start)
      const gp = readGamepadSnapshot();
      if (gp.connected) {
        if (gp.buttonX && !prevGamepadX) {
          prevGamepadX = true;
          prevGamepadJump = gp.jumpA;
          resetToStart();
          return;
        }
        prevGamepadX = gp.buttonX;
      } else {
        prevGamepadX = false;
      }

      // Handle Death State & Respawn
      if (player.dead) {
        prevGamepadJump = gp.connected ? gp.jumpA : false;
        player.deathTimer -= 1;
        if (player.deathTimer <= 0) {
          player.dead = false;
          if (activeGameMode === 'hardcore' || activeGameMode === 'speed_trial') {
            respawnX = initialSpawnX;
            respawnY = initialSpawnY;
            collectedCoins.clear();
            coinsEarned = 0;
            wasVaultUnlocked = coinCount === 0;
            setCoinsCollected(0);
            setVaultLockedNotice(null);
            reachedCheckpoints.clear();
            resetEnemiesState();
            resetPluginsState();
            startTime = performance.now();
          }
          player.x = respawnX;
          player.y = respawnY;
          player.vx = 0;
          player.vy = 0;
          player.squashX = 1;
          player.squashY = 1;
          gravityDir = 1;
          gravityFlipCooldown = 0;
          portalCooldown = 0;
        }
        return;
      }

      const stickActive = Math.abs(gp.moveX) > 0.24;
      if (gp.connected) {
        if (gp.jumpA && !prevGamepadJump && !hasControllerFocus()) {
          inputRef.current.jumpPressed = true;
        }
        if (!gp.jumpA && prevGamepadJump && !inputRef.current.up && player.vy * gravityDir < -3) {
          player.vy *= 0.45;
        }
        prevGamepadJump = gp.jumpA;
      } else {
        prevGamepadJump = false;
      }

      // Horizontal Movement Physics (Keyboard / Touch + Controller Joysticks + Plugin Speed Scale)
      const accel = 0.85 * Math.max(0.7, speedScale);
      const maxSpeed = 5.6 * speedScale;
      const friction = 0.82;

      if (inputRef.current.left || (stickActive && gp.moveX < -0.24)) {
        const targetMax = inputRef.current.left
          ? maxSpeed
          : maxSpeed * Math.min(1, Math.abs(gp.moveX) * 1.15);
        player.vx = Math.max(player.vx - accel, -targetMax);
        player.facing = 'left';
      } else if (inputRef.current.right || (stickActive && gp.moveX > 0.24)) {
        const targetMax = inputRef.current.right
          ? maxSpeed
          : maxSpeed * Math.min(1, Math.abs(gp.moveX) * 1.15);
        player.vx = Math.min(player.vx + accel, targetMax);
        player.facing = 'right';
      } else {
        player.vx *= friction;
        if (Math.abs(player.vx) < 0.1) player.vx = 0;
      }

      // Gravity (Moon Physics in low_gravity mode + Plugin Gravity Scale + Gravity Flip direction)
      const gravity = (activeGameMode === 'low_gravity' ? 0.28 : 0.52) * gravityScale;
      const maxFallSpeed = (activeGameMode === 'low_gravity' ? 8.5 : 13.5) * Math.max(0.6, Math.sqrt(gravityScale));
      player.vy += gravity * gravityDir;
      player.vy =
        gravityDir === 1
          ? Math.min(player.vy, maxFallSpeed)
          : Math.max(player.vy, -maxFallSpeed);

      // Coyote time & Jump buffer logic
      if (player.isGrounded) {
        player.coyoteTimer = 7; // frames of grace
      } else if (player.coyoteTimer > 0) {
        player.coyoteTimer -= 1;
      }

      if (inputRef.current.jumpPressed) {
        player.jumpBufferTimer = 6;
        inputRef.current.jumpPressed = false;
      } else if (player.jumpBufferTimer > 0) {
        player.jumpBufferTimer -= 1;
      }

      // Execute Jump
      pluginJustJumped = false;
      if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
        player.vy = (activeGameMode === 'low_gravity' ? -10.2 : -11.2) * gravityDir;
        player.coyoteTimer = 0;
        player.jumpBufferTimer = 0;
        player.isGrounded = false;
        player.squashX = 0.72;
        player.squashY = 1.35;
        pluginJustJumped = true;
        sounds.playJump();
      }

      // Natural squash recovery
      player.squashX += (1 - player.squashX) * 0.15;
      player.squashY += (1 - player.squashY) * 0.15;

      // Spawn movement trails if avatar config has one
      if (avatar.trail !== 'none' && (Math.abs(player.vx) > 2 || Math.abs(player.vy) > 2)) {
        let tColor = avatar.color;
        let tShape: Particle['shape'] = 'square';
        let tSize = 5 + Math.random() * 4;
        if (avatar.trail === 'rainbow') {
          const hue = (performance.now() / 8) % 360;
          tColor = `hsl(${hue}, 90%, 60%)`;
        } else if (avatar.trail === 'fire') {
          tColor = Math.random() > 0.5 ? '#f97316' : '#ef4444';
          tShape = 'circle';
        } else if (avatar.trail === 'sparkle') {
          tColor = '#facc15';
          tShape = 'spark';
          tSize = 3 + Math.random() * 3;
        } else if (avatar.trail === 'confetti') {
          const confettiPalette = ['#ef4444', '#3b82f6', '#10b981', '#facc15', '#ec4899'];
          tColor = confettiPalette[Math.floor(Math.random() * confettiPalette.length)];
          tShape = 'square';
          tSize = 4 + Math.random() * 3.5;
        } else if (avatar.trail === 'bubbles') {
          tColor = '#7dd3fc';
          tShape = 'bubble';
          tSize = 4 + Math.random() * 4;
        } else if (avatar.trail === 'lightning') {
          tColor = Math.random() > 0.4 ? '#facc15' : '#22d3ee';
          tShape = 'spark';
          tSize = 4 + Math.random() * 3;
        } else if (avatar.trail === 'hearts') {
          tColor = Math.random() > 0.4 ? '#f43f5e' : '#fb7185';
          tShape = 'heart';
          tSize = 4.5 + Math.random() * 2.5;
        }
        trailParticles.push({
          x: player.x + (player.facing === 'left' ? player.width : 0) + (Math.random() - 0.5) * 6,
          y: player.y + player.height * 0.5 + (Math.random() - 0.5) * 6,
          vx: -player.vx * 0.15,
          vy: avatar.trail === 'bubbles' || avatar.trail === 'hearts' ? -0.6 - Math.random() * 0.8 : -player.vy * 0.15,
          color: tColor,
          size: tSize,
          alpha: 0.78,
          life: 0,
          maxLife: 16,
          shape: tShape,
        });
      }

      // Horizontal Collision Resolution
      player.x += player.vx;
      for (const elem of elements) {
        if (elem.type === 'ground' || elem.type === 'grass' || elem.type === 'haybale') {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            if (player.vx > 0) {
              player.x = elem.x - player.width;
              player.vx = 0;
            } else if (player.vx < 0) {
              player.x = elem.x + elem.width;
              player.vx = 0;
            }
          }
        }
      }

      // Vertical Collision Resolution
      const wasGrounded = player.isGrounded;
      player.isGrounded = false;
      player.y += player.vy;

      for (const elem of elements) {
        // Solid Ground / Grass / Hay Bale blocks (supports normal & inverted gravity)
        if (elem.type === 'ground' || elem.type === 'grass' || elem.type === 'haybale') {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            if (gravityDir === 1) {
              if (player.vy > 0) {
                player.y = elem.y - player.height;
                player.vy = 0;
                player.isGrounded = true;
                if (!wasGrounded) {
                  sounds.playLand();
                  player.squashX = 1.35;
                  player.squashY = 0.72;
                  spawnLandDust(player.x, player.y);
                }
              } else if (player.vy < 0) {
                player.y = elem.y + elem.height;
                player.vy = 0;
              }
            } else {
              if (player.vy < 0) {
                player.y = elem.y + elem.height;
                player.vy = 0;
                player.isGrounded = true;
                if (!wasGrounded) {
                  sounds.playLand();
                  player.squashX = 1.35;
                  player.squashY = 0.72;
                  spawnLandDust(player.x, player.y);
                }
              } else if (player.vy > 0) {
                player.y = elem.y - player.height;
                player.vy = 0;
              }
            }
          }
        }

        // Floating Platforms (One-way jump through)
        if (elem.type === 'platform') {
          if (
            gravityDir === 1 &&
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y + player.height >= elem.y &&
            player.y + player.height <= elem.y + 14 &&
            player.vy > 0
          ) {
            player.y = elem.y - player.height;
            player.vy = 0;
            player.isGrounded = true;
            if (!wasGrounded) {
              sounds.playLand();
              player.squashX = 1.25;
              player.squashY = 0.8;
              spawnLandDust(player.x, player.y);
            }
          } else if (
            gravityDir === -1 &&
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y <= elem.y + elem.height &&
            player.y >= elem.y + elem.height - 14 &&
            player.vy < 0
          ) {
            player.y = elem.y + elem.height;
            player.vy = 0;
            player.isGrounded = true;
            if (!wasGrounded) {
              sounds.playLand();
              player.squashX = 1.25;
              player.squashY = 0.8;
              spawnLandDust(player.x, player.y);
            }
          }
        }

        // Springs (works in both normal & inverted gravity)
        if (elem.type === 'spring') {
          const hitNormal =
            gravityDir === 1 &&
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y + player.height >= elem.y &&
            player.y + player.height <= elem.y + elem.height + 10 &&
            player.vy > 0;
          const hitInverted =
            gravityDir === -1 &&
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y <= elem.y + elem.height &&
            player.y >= elem.y - 10 &&
            player.vy < 0;
          if (hitNormal || hitInverted) {
            player.vy = (activeGameMode === 'low_gravity' ? -13.5 : -16.5) * gravityDir;
            player.isGrounded = false;
            player.squashX = 0.6;
            player.squashY = 1.45;
            sounds.playSpring();
          }
        }

        // Portals (Teleport between matching channels A/B/C/D)
        if (elem.type === 'portal' && portalCooldown <= 0) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            const channel = elem.portalChannel || 'A';
            const sameChannel = elements.filter(
              (p) => p.type === 'portal' && (p.portalChannel || 'A') === channel
            );
            if (sameChannel.length >= 2) {
              const currentIdx = sameChannel.findIndex((p) => p.id === elem.id);
              const target = sameChannel[(currentIdx + 1) % sameChannel.length];
              const pColor = PORTAL_CHANNEL_COLORS[channel].glow;

              for (let i = 0; i < 14; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 1.5 + Math.random() * 4;
                particles.push({
                  x: elem.x + elem.width / 2,
                  y: elem.y + elem.height / 2,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  color: pColor,
                  size: 3 + Math.random() * 2.5,
                  alpha: 1,
                  life: 0,
                  maxLife: 20,
                });
              }

              player.x = target.x + target.width / 2 - player.width / 2;
              player.y = target.y + target.height / 2 - player.height / 2;
              player.squashX = 0.7;
              player.squashY = 1.35;
              portalCooldown = 0.55;
              sounds.playPortalWarp();

              for (let i = 0; i < 16; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 1.5 + Math.random() * 4.5;
                particles.push({
                  x: target.x + target.width / 2,
                  y: target.y + target.height / 2,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  color: pColor,
                  size: 3 + Math.random() * 3,
                  alpha: 1,
                  life: 0,
                  maxLife: 22,
                });
              }
            }
          }
        }

        // Gravity Flip Block
        if (elem.type === 'gravityflip' && gravityFlipCooldown <= 0) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            const mode = elem.flipDirection || 'toggle';
            const nextDir: 1 | -1 =
              mode === 'up' ? -1 : mode === 'down' ? 1 : gravityDir === 1 ? -1 : 1;
            if (nextDir !== gravityDir) {
              gravityDir = nextDir;
              gravityFlipCooldown = 0.42;
              player.vy = Math.abs(player.vy) > 2 ? player.vy * 0.25 : 2.2 * gravityDir;
              player.isGrounded = false;
              player.squashX = 0.72;
              player.squashY = 1.35;
              sounds.playGravityFlip();
              for (let i = 0; i < 14; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 1.5 + Math.random() * 4;
                particles.push({
                  x: player.x + player.width / 2,
                  y: player.y + player.height / 2,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  color: nextDir === -1 ? '#38bdf8' : '#f472b6',
                  size: 3 + Math.random() * 2.5,
                  alpha: 1,
                  life: 0,
                  maxLife: 20,
                });
              }
            }
          }
        }

        // Coins
        if (elem.type === 'coin' && !collectedCoins.has(elem.id)) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            collectedCoins.add(elem.id);
            coinsEarned += 1;
            setCoinsCollected(coinsEarned);
            sounds.playCoin();
            // Coin burst particles
            for (let i = 0; i < 10; i++) {
              particles.push({
                x: elem.x + elem.width / 2,
                y: elem.y + elem.height / 2,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 4,
                color: '#facc15',
                size: 3 + Math.random() * 2,
                alpha: 1,
                life: 0,
                maxLife: 20,
              });
            }
          }
        }

        // Christmas Presents (Collectible Reward)
        if (elem.type === 'present' && !collectedCoins.has(elem.id)) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            collectedCoins.add(elem.id);
            coinsEarned += 1;
            setCoinsCollected(coinsEarned);
            sounds.playCoin();
            // Festive present gift burst
            const festiveColors = ['#ef4444', '#22c55e', '#facc15', '#f8fafc', '#38bdf8'];
            for (let i = 0; i < 14; i++) {
              particles.push({
                x: elem.x + elem.width / 2,
                y: elem.y + elem.height / 2,
                vx: (Math.random() - 0.5) * 5,
                vy: -Math.random() * 5,
                color: festiveColors[Math.floor(Math.random() * festiveColors.length)],
                size: 3 + Math.random() * 3,
                alpha: 1,
                life: 0,
                maxLife: 24,
              });
            }
          }
        }

        // Thanksgiving Pumpkin Pie (Collectible Reward)
        if (elem.type === 'pumpkinpie' && !collectedCoins.has(elem.id)) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            collectedCoins.add(elem.id);
            coinsEarned += 1;
            setCoinsCollected(coinsEarned);
            sounds.playCoin();
            const harvestColors = ['#f97316', '#facc15', '#b45309', '#fde68a', '#dc2626'];
            for (let i = 0; i < 14; i++) {
              particles.push({
                x: elem.x + elem.width / 2,
                y: elem.y + elem.height / 2,
                vx: (Math.random() - 0.5) * 5,
                vy: -Math.random() * 5,
                color: harvestColors[Math.floor(Math.random() * harvestColors.length)],
                size: 3 + Math.random() * 3,
                alpha: 1,
                life: 0,
                maxLife: 24,
              });
            }
          }
        }

        // Checkpoint Flag (disabled in hardcore mode)
        if (elem.type === 'checkpoint' && activeGameMode !== 'hardcore' && !reachedCheckpoints.has(elem.id)) {
          if (
            player.x < elem.x + elem.width &&
            player.x + player.width > elem.x &&
            player.y < elem.y + elem.height &&
            player.y + player.height > elem.y
          ) {
            reachedCheckpoints.add(elem.id);
            respawnX = elem.x;
            respawnY = elem.y;
            sounds.playCheckpoint();
          }
        }

        // Checkered Flag OR Coin Vault Goal
        if (elem.type === 'flag' || elem.type === 'coinvault') {
          const actsAsCoinVault = elem.type === 'coinvault' || activeGameMode === 'coin_hunt';
          const goalX = actsAsCoinVault && elem.type === 'flag' ? elem.x - 4 : elem.x;
          const goalY = actsAsCoinVault && elem.type === 'flag' ? elem.y + elem.height - 64 : elem.y;
          const goalW = actsAsCoinVault && elem.type === 'flag' ? 48 : elem.width;
          const goalH = actsAsCoinVault && elem.type === 'flag' ? 64 : elem.height;

          if (
            player.x < goalX + goalW &&
            player.x + player.width > goalX &&
            player.y < goalY + goalH &&
            player.y + player.height > goalY
          ) {
            const vaultUnlocked = coinCount === 0 || collectedCoins.size >= coinCount;
            if (actsAsCoinVault && !vaultUnlocked) {
              const now = performance.now();
              if (now - lastLockedNoticeTime > 1200) {
                lastLockedNoticeTime = now;
                setVaultLockedNotice(
                  `Coin Vault Locked! Collect all coins (${collectedCoins.size}/${coinCount}) to open it.`
                );
                setTimeout(() => setVaultLockedNotice(null), 2200);
              }
            } else {
              const currentParty = partyRef.current;
              if (currentParty) {
                if (currentParty.gameMode === 'race') {
                  triggerPartyRaceVictory();
                } else if (currentParty.gameMode === 'coop') {
                  triggerPartyCoopArrival();
                } else {
                  triggerPartyFreeArrival();
                }
              } else {
                triggerVictory();
              }
            }
          }
        }

        // Spikes Hazard
        if (elem.type === 'spike') {
          // Accurate inner hitbox check
          const pad = 4;
          if (
            player.x + pad < elem.x + elem.width - pad &&
            player.x + player.width - pad > elem.x + pad &&
            player.y + pad < elem.y + elem.height - pad &&
            player.y + player.height - pad > elem.y + pad
          ) {
            triggerDeath('spike');
          }
        }

        // Lava Hazard
        if (elem.type === 'lava') {
          if (
            player.x + 3 < elem.x + elem.width - 3 &&
            player.x + player.width - 3 > elem.x + 3 &&
            player.y + player.height > elem.y + 6 &&
            player.y < elem.y + elem.height
          ) {
            triggerDeath('lava');
          }
        }

        // Custom Addon & Plugin Elements Behavior
        const pluginInst = pluginInstanceById.get(elem.id);
        if (elem.customImg && elem.behavior && (!pluginInst || pluginInst.visible)) {
          if (elem.behavior === 'solid') {
            if (
              gravityDir === 1 &&
              player.x < elem.x + elem.width &&
              player.x + player.width > elem.x &&
              player.y + player.height >= elem.y &&
              player.y + player.height <= elem.y + 14 &&
              player.vy > 0
            ) {
              player.y = elem.y - player.height;
              player.vy = 0;
              player.isGrounded = true;
              if (!wasGrounded) {
                sounds.playLand();
                player.squashX = 1.25;
                player.squashY = 0.8;
                spawnLandDust(player.x, player.y);
              }
            } else if (
              gravityDir === -1 &&
              player.x < elem.x + elem.width &&
              player.x + player.width > elem.x &&
              player.y <= elem.y + elem.height &&
              player.y >= elem.y + elem.height - 14 &&
              player.vy < 0
            ) {
              player.y = elem.y + elem.height;
              player.vy = 0;
              player.isGrounded = true;
              if (!wasGrounded) {
                sounds.playLand();
                player.squashX = 1.25;
                player.squashY = 0.8;
                spawnLandDust(player.x, player.y);
              }
            }
          } else if (elem.behavior === 'hazard') {
            if (
              player.x + 4 < elem.x + elem.width - 4 &&
              player.x + player.width - 4 > elem.x + 4 &&
              player.y + player.height > elem.y + 4 &&
              player.y < elem.y + elem.height - 4
            ) {
              triggerDeath('spike');
            }
          } else if (elem.behavior === 'spring') {
            const cHitNormal =
              gravityDir === 1 &&
              player.x < elem.x + elem.width &&
              player.x + player.width > elem.x &&
              player.y + player.height >= elem.y &&
              player.y + player.height <= elem.y + elem.height + 10 &&
              player.vy > 0;
            const cHitInverted =
              gravityDir === -1 &&
              player.x < elem.x + elem.width &&
              player.x + player.width > elem.x &&
              player.y <= elem.y + elem.height &&
              player.y >= elem.y - 10 &&
              player.vy < 0;
            if (cHitNormal || cHitInverted) {
              player.vy = (activeGameMode === 'low_gravity' ? -14.5 : -18) * gravityDir;
              player.isGrounded = false;
              player.squashX = 0.6;
              player.squashY = 1.45;
              sounds.playSpring();
            }
          } else if (elem.behavior === 'coin' && !collectedCoins.has(elem.id)) {
            if (
              player.x < elem.x + elem.width &&
              player.x + player.width > elem.x &&
              player.y < elem.y + elem.height &&
              player.y + player.height > elem.y
            ) {
              collectedCoins.add(elem.id);
              coinsEarned += 1;
              setCoinsCollected(coinsEarned);
              sounds.playCoin();
              for (let i = 0; i < 10; i++) {
                particles.push({
                  x: elem.x + elem.width / 2,
                  y: elem.y + elem.height / 2,
                  vx: (Math.random() - 0.5) * 4,
                  vy: -Math.random() * 4,
                  color: '#facc15',
                  size: 3 + Math.random() * 2,
                  alpha: 1,
                  life: 0,
                  maxLife: 20,
                });
              }
            }
          }
        }
      }

      // Execute Advanced Plugin Word Blocks / Live Scripts (onTick, onTouch, onJump, onNear)
      if (!player.dead && pluginInstances.length > 0) {
        for (const inst of pluginInstances) {
          const prog = inst.compiled;
          if (!prog || prog.error) continue;

          if (prog.onTick && !inst.onTickBusy) {
            runPluginHandler(prog.onTick, inst.api, (b) => {
              inst.onTickBusy = b;
            });
          }

          const touching = inst.api.touchingPlayer();
          if (touching && !inst.touchActive) {
            inst.touchActive = true;
            if (prog.onTouch && !inst.onTouchBusy) {
              runPluginHandler(prog.onTouch, inst.api, (b) => {
                inst.onTouchBusy = b;
              });
            }
          } else if (!touching) {
            inst.touchActive = false;
          }

          const near = inst.api.distanceToPlayer() < 150;
          if (near && !inst.nearActive) {
            inst.nearActive = true;
            if (prog.onNear && !inst.onNearBusy) {
              runPluginHandler(prog.onNear, inst.api, (b) => {
                inst.onNearBusy = b;
              });
            }
          } else if (!near) {
            inst.nearActive = false;
          }

          if (pluginJustJumped && prog.onJump && !inst.onJumpBusy) {
            runPluginHandler(prog.onJump, inst.api, (b) => {
              inst.onJumpBusy = b;
            });
          }
        }
      }

      // Announce Coin Vault unlock as soon as every collectible coin is gathered!
      if (!wasVaultUnlocked && coinCount > 0 && collectedCoins.size >= coinCount) {
        wasVaultUnlocked = true;
        sounds.playCheckpoint();
        setVaultLockedNotice(null);
        setVaultJustUnlocked(true);
        setTimeout(() => setVaultJustUnlocked(false), 3200);
      }

      // Enemies Simulation & AI (Chaser, Hopper, Flyer, Turret, Spikeball)
      const solidBlocks = elements.filter(
        (e) =>
          e.type === 'ground' ||
          e.type === 'grass' ||
          e.type === 'haybale' ||
          (e.customImg && e.behavior === 'solid')
      );

      const dtMs = dt * 1000;
      const playerCenterX = player.x + player.width / 2;
      const playerCenterY = player.y + player.height / 2;

      for (const enemy of runtimeEnemies) {
        if (enemy.isSquished) {
          enemy.squishTimer -= 1;
          continue;
        }

        const enemyCenterX = enemy.x + enemy.width / 2;
        const enemyCenterY = enemy.y + enemy.height / 2;
        const dx = playerCenterX - enemyCenterX;
        const dy = playerCenterY - enemyCenterY;
        const dist = Math.hypot(dx, dy);

        if (enemy.kind === 'chaser') {
          enemy.vy = Math.min(enemy.vy + 0.5, 9.8);
          const seesPlayer = !player.dead && dist <= enemy.detectionRange && Math.abs(dy) <= 220;

          if (seesPlayer) {
            enemy.isAlert = true;
            enemy.facing = dx > 0 ? 'right' : 'left';
            const targetVx = (dx > 0 ? 1 : -1) * enemy.chaseSpeed;
            enemy.vx += (targetVx - enemy.vx) * 0.14;
          } else {
            enemy.isAlert = false;
            const minX = enemy.patrolStartX - enemy.patrolRange / 2;
            const maxX = enemy.patrolStartX + enemy.patrolRange / 2;
            if (enemy.x <= minX) enemy.facing = 'right';
            else if (enemy.x >= maxX) enemy.facing = 'left';
            const patrolSpeed = Math.min(1.2, enemy.chaseSpeed * 0.45);
            enemy.vx = enemy.facing === 'right' ? patrolSpeed : -patrolSpeed;
          }

          enemy.x += enemy.vx;
          enemy.walkTimer += Math.abs(enemy.vx) * 0.15;

          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vx > 0) {
                enemy.x = block.x - enemy.width;
                if (enemy.isAlert && enemy.isGrounded && playerCenterY < enemy.y) {
                  enemy.vy = -7.5;
                  enemy.isGrounded = false;
                } else {
                  enemy.facing = 'left';
                }
              } else if (enemy.vx < 0) {
                enemy.x = block.x + block.width;
                if (enemy.isAlert && enemy.isGrounded && playerCenterY < enemy.y) {
                  enemy.vy = -7.5;
                  enemy.isGrounded = false;
                } else {
                  enemy.facing = 'right';
                }
              }
              enemy.vx = 0;
            }
          }

          enemy.y += enemy.vy;
          enemy.isGrounded = false;
          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vy > 0 && enemy.y + enemy.height - enemy.vy <= block.y + 6) {
                enemy.y = block.y - enemy.height;
                enemy.vy = 0;
                enemy.isGrounded = true;
              } else if (enemy.vy < 0) {
                enemy.y = block.y + block.height;
                enemy.vy = 0;
              }
            }
          }
        } else if (enemy.kind === 'hopper') {
          enemy.vy = Math.min(enemy.vy + 0.48, 10.5);
          enemy.walkTimer += dt * 4;
          const seesPlayer = !player.dead && dist <= enemy.detectionRange && Math.abs(dy) <= 260;
          enemy.isAlert = seesPlayer;

          if (enemy.isGrounded) {
            enemy.vx *= 0.72;
            enemy.hopCooldownMs -= dtMs;
            if (enemy.hopCooldownMs <= 0) {
              enemy.hopCooldownMs = seesPlayer ? 360 : 620;
              if (seesPlayer) {
                enemy.facing = dx >= 0 ? 'right' : 'left';
              } else {
                const minX = enemy.patrolStartX - enemy.patrolRange / 2;
                const maxX = enemy.patrolStartX + enemy.patrolRange / 2;
                if (enemy.x <= minX) enemy.facing = 'right';
                else if (enemy.x >= maxX) enemy.facing = 'left';
              }
              enemy.vy = -9.4;
              enemy.vx = (enemy.facing === 'right' ? 1 : -1) * Math.min(4.2, enemy.chaseSpeed * 1.15);
              enemy.isGrounded = false;
            }
          }

          enemy.x += enemy.vx;
          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vx > 0) {
                enemy.x = block.x - enemy.width;
                enemy.facing = 'left';
              } else if (enemy.vx < 0) {
                enemy.x = block.x + block.width;
                enemy.facing = 'right';
              }
              enemy.vx = -enemy.vx * 0.5;
            }
          }

          enemy.y += enemy.vy;
          enemy.isGrounded = false;
          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vy > 0 && enemy.y + enemy.height - enemy.vy <= block.y + 8) {
                enemy.y = block.y - enemy.height;
                enemy.vy = 0;
                enemy.isGrounded = true;
              } else if (enemy.vy < 0) {
                enemy.y = block.y + block.height;
                enemy.vy = 0;
              }
            }
          }
        } else if (enemy.kind === 'flyer') {
          enemy.walkTimer += dt;
          const seesPlayer = !player.dead && dist <= enemy.detectionRange;
          enemy.isAlert = seesPlayer;
          if (seesPlayer && dist > 1) {
            enemy.facing = dx >= 0 ? 'right' : 'left';
            const speed = Math.min(3.4, enemy.chaseSpeed * 0.85);
            const targetVx = (dx / dist) * speed;
            const targetVy = (dy / dist) * speed;
            enemy.vx += (targetVx - enemy.vx) * 0.1;
            enemy.vy += (targetVy - enemy.vy) * 0.1;
          } else {
            const minX = enemy.patrolStartX - enemy.patrolRange / 2;
            const maxX = enemy.patrolStartX + enemy.patrolRange / 2;
            if (enemy.x <= minX) enemy.facing = 'right';
            else if (enemy.x >= maxX) enemy.facing = 'left';
            const patrolSpeed = Math.min(1.5, enemy.chaseSpeed * 0.55);
            enemy.vx = enemy.facing === 'right' ? patrolSpeed : -patrolSpeed;
            const hoverTargetY = enemy.initialY + Math.sin(enemy.walkTimer * 3) * 14;
            enemy.vy = (hoverTargetY - enemy.y) * 0.12;
          }
          enemy.x += enemy.vx;
          enemy.y += enemy.vy;
        } else if (enemy.kind === 'turret') {
          const turretMuzzleOriginY = enemy.y + enemy.height * 0.44;
          const seesPlayer = !player.dead && dist <= enemy.detectionRange;
          enemy.isAlert = seesPlayer;
          if (seesPlayer) {
            enemy.aimAngle = Math.atan2(playerCenterY - turretMuzzleOriginY, playerCenterX - enemyCenterX);
            enemy.fireCooldownMs -= dtMs;
            if (enemy.fireCooldownMs <= 0) {
              enemy.fireCooldownMs = enemy.fireIntervalMs;
              const boltSpeed = 5.2;
              enemyProjectiles.push({
                x: enemyCenterX + Math.cos(enemy.aimAngle) * (enemy.width * 0.55),
                y: turretMuzzleOriginY + Math.sin(enemy.aimAngle) * (enemy.width * 0.55),
                vx: Math.cos(enemy.aimAngle) * boltSpeed,
                vy: Math.sin(enemy.aimAngle) * boltSpeed,
                radius: 5,
                life: 165,
              });
            }
          } else {
            enemy.fireCooldownMs = Math.min(enemy.fireCooldownMs, 500);
          }
        } else if (enemy.kind === 'spikeball') {
          enemy.vy = Math.min(enemy.vy + 0.52, 10);
          const minX = enemy.patrolStartX - enemy.patrolRange / 2;
          const maxX = enemy.patrolStartX + enemy.patrolRange / 2;
          if (enemy.x <= minX) enemy.facing = 'right';
          else if (enemy.x >= maxX) enemy.facing = 'left';
          enemy.vx = (enemy.facing === 'right' ? 1 : -1) * enemy.chaseSpeed;
          enemy.x += enemy.vx;
          enemy.spinAngle += enemy.vx * 0.14;

          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vx > 0) {
                enemy.x = block.x - enemy.width;
                enemy.facing = 'left';
              } else if (enemy.vx < 0) {
                enemy.x = block.x + block.width;
                enemy.facing = 'right';
              }
            }
          }

          enemy.y += enemy.vy;
          enemy.isGrounded = false;
          for (const block of solidBlocks) {
            if (
              enemy.x < block.x + block.width &&
              enemy.x + enemy.width > block.x &&
              enemy.y < block.y + block.height &&
              enemy.y + enemy.height > block.y
            ) {
              if (enemy.vy > 0 && enemy.y + enemy.height - enemy.vy <= block.y + 8) {
                enemy.y = block.y - enemy.height;
                enemy.vy = 0;
                enemy.isGrounded = true;
              } else if (enemy.vy < 0) {
                enemy.y = block.y + block.height;
                enemy.vy = 0;
              }
            }
          }
        }

        // Player stomp or death interaction
        if (!player.dead) {
          const overlapX =
            player.x + 4 < enemy.x + enemy.width - 4 &&
            player.x + player.width - 4 > enemy.x + 4;
          const overlapY =
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y;

          if (overlapX && overlapY) {
            const canStomp =
              enemy.kind !== 'spikeball' &&
              (gravityDir === 1
                ? player.vy > 0 && player.y + player.height <= enemy.y + 16
                : player.vy < 0 && player.y >= enemy.y + enemy.height - 16);

            if (canStomp) {
              enemy.isSquished = true;
              enemy.squishTimer = 45;
              enemy.vx = 0;
              player.vy = -10.5 * gravityDir;
              player.isGrounded = false;
              player.squashX = 1.35;
              player.squashY = 0.7;
              sounds.playJump();
              const popColor =
                enemy.kind === 'hopper'
                  ? '#34d399'
                  : enemy.kind === 'flyer'
                  ? '#c084fc'
                  : enemy.kind === 'turret'
                  ? '#f97316'
                  : '#dc2626';
              spawnDeathParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, popColor);
            } else {
              triggerDeath('spike');
            }
          }
        }
      }

      // Update Turret Plasma Projectiles
      for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
        const bolt = enemyProjectiles[i];
        bolt.x += bolt.vx;
        bolt.y += bolt.vy;
        bolt.life -= 1;

        let removeBolt = bolt.life <= 0;

        if (!removeBolt) {
          for (const block of solidBlocks) {
            if (
              bolt.x + bolt.radius > block.x &&
              bolt.x - bolt.radius < block.x + block.width &&
              bolt.y + bolt.radius > block.y &&
              bolt.y - bolt.radius < block.y + block.height
            ) {
              removeBolt = true;
              break;
            }
          }
        }

        if (
          !removeBolt &&
          !player.dead &&
          bolt.x + bolt.radius > player.x + 3 &&
          bolt.x - bolt.radius < player.x + player.width - 3 &&
          bolt.y + bolt.radius > player.y + 3 &&
          bolt.y - bolt.radius < player.y + player.height - 3
        ) {
          removeBolt = true;
          triggerDeath('spike');
        }

        if (removeBolt) {
          enemyProjectiles.splice(i, 1);
        }
      }

      // Void Fall / Sky Ceiling Death
      if (player.y > 1800 || player.y < -2200) {
        triggerDeath('fall');
      }

      // Smooth Camera Tracking (Lerp) scaled cleanly for mobile zoom-out
      const worldScale = getWorldScale();
      const targetCamX = player.x - (canvas.width / worldScale) * 0.42;
      const targetCamY = player.y - (canvas.height / worldScale) * 0.56;
      camera.x += (targetCamX - camera.x) * 0.12;
      camera.y += (targetCamY - camera.y) * 0.12;

      // Update Screen Shake
      if (screenShake > 0) {
        screenShake *= 0.85;
        if (screenShake < 0.2) screenShake = 0;
      }
    };

    // Render Canvas
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();

      // Apply screen shake
      if (screenShake > 0) {
        const sx = (Math.random() - 0.5) * screenShake * 2;
        const sy = (Math.random() - 0.5) * screenShake * 2;
        ctx.translate(sx, sy);
      }

      const animSec = performance.now() * 0.001;
      const renderWorldScale = getWorldScale();

      // 1. Background sky & scenery with multi-theme zone fade blending
      const pX = -camera.x * 0.2;
      drawBlendedSkyAndScenery(
        ctx,
        canvas.width,
        canvas.height,
        camera.x,
        renderWorldScale,
        pX,
        theme,
        activeCustomTheme,
        map.themeZones,
        addonThemes
      );

      // Apply Phone Zoom-Out Scale & World Camera offset
      if (renderWorldScale !== 1) {
        ctx.scale(renderWorldScale, renderWorldScale);
      }
      ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

      // 2. Render Map Elements
      for (const elem of elements) {
        if (enemyTypesSet.has(elem.type)) continue;
        // Ground & Grass (smoothly blended across multi-theme fade zones)
        if (elem.type === 'ground' || elem.type === 'grass') {
          ctx.fillStyle = getBlendedHorizontalFill(
            ctx,
            elem.x,
            elem.width,
            theme,
            activeCustomTheme,
            map.themeZones,
            (pal) => pal.groundColor,
            addonThemes
          );
          ctx.fillRect(elem.x, elem.y, elem.width, elem.height);

          // Subtle dirt speckle pattern
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          for (let sx = elem.x + 8; sx < elem.x + elem.width; sx += 24) {
            for (let sy = elem.y + 16; sy < elem.y + elem.height; sy += 24) {
              ctx.fillRect(sx, sy, 4, 4);
            }
          }

          // Top border
          if (elem.type === 'grass') {
            ctx.fillStyle = getBlendedHorizontalFill(
              ctx,
              elem.x,
              elem.width,
              theme,
              activeCustomTheme,
              map.themeZones,
              (pal) => pal.grassTopColor,
              addonThemes
            );
            ctx.fillRect(elem.x, elem.y, elem.width, 14);

            const centerPal = getThemePaletteAtX(
              theme,
              activeCustomTheme,
              map.themeZones,
              elem.x + elem.width * 0.5,
              addonThemes
            );

            if (centerPal.isChristmasSnowDrifts) {
              ctx.fillStyle = '#ffffff';
              for (let gx = elem.x; gx < elem.x + elem.width; gx += 16) {
                ctx.beginPath();
                ctx.arc(gx + 8, elem.y + 1, 6, 0, Math.PI);
                ctx.fill();
              }
            } else {
              ctx.fillStyle = getBlendedHorizontalFill(
                ctx,
                elem.x,
                elem.width,
                theme,
                activeCustomTheme,
                map.themeZones,
                (pal) => pal.grassHighlight,
                addonThemes
              );
              for (let gx = elem.x; gx < elem.x + elem.width - 6; gx += 10) {
                ctx.beginPath();
                ctx.moveTo(gx, elem.y);
                ctx.lineTo(gx + 5, elem.y - 4);
                ctx.lineTo(gx + 10, elem.y);
                ctx.fill();
              }
            }
          } else {
            // Solid ground stone top trim
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(elem.x, elem.y, elem.width, 4);
          }

          // Block outline
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 2;
          ctx.strokeRect(elem.x, elem.y, elem.width, elem.height);
        }

        // Floating Platform
        if (elem.type === 'platform') {
          ctx.fillStyle = getBlendedHorizontalFill(
            ctx,
            elem.x,
            elem.width,
            theme,
            activeCustomTheme,
            map.themeZones,
            (pal) => pal.platformColor,
            addonThemes
          );
          ctx.fillRect(elem.x, elem.y, elem.width, elem.height);

          // Highlight & trim
          ctx.fillStyle = getBlendedHorizontalFill(
            ctx,
            elem.x,
            elem.width,
            theme,
            activeCustomTheme,
            map.themeZones,
            (pal) => pal.platformHighlight,
            addonThemes
          );
          ctx.fillRect(elem.x, elem.y, elem.width, 4);

          ctx.strokeStyle = 'rgba(0,0,0,0.4)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(elem.x, elem.y, elem.width, elem.height);
        }

        // Portal
        if (elem.type === 'portal') {
          drawPortalElement(ctx, elem.x, elem.y, elem.width, elem.height, elem.portalChannel || 'A', animSec);
        }

        // Gravity Flip Block
        if (elem.type === 'gravityflip') {
          drawGravityFlipElement(ctx, elem.x, elem.y, elem.width, elem.height, elem.flipDirection || 'toggle', animSec);
        }

        // Spikes
        if (elem.type === 'spike') {
          const dir = elem.spikeDir || 'up';
          const spikeCount = Math.max(1, Math.round(dir === 'up' || dir === 'down' ? elem.width / 16 : elem.height / 16));
          const step = (dir === 'up' || dir === 'down' ? elem.width : elem.height) / spikeCount;

          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;

          for (let i = 0; i < spikeCount; i++) {
            ctx.beginPath();
            if (dir === 'up') {
              const sx = elem.x + i * step;
              ctx.moveTo(sx, elem.y + elem.height);
              ctx.lineTo(sx + step / 2, elem.y);
              ctx.lineTo(sx + step, elem.y + elem.height);
            } else if (dir === 'down') {
              const sx = elem.x + i * step;
              ctx.moveTo(sx, elem.y);
              ctx.lineTo(sx + step / 2, elem.y + elem.height);
              ctx.lineTo(sx + step, elem.y);
            } else if (dir === 'left') {
              const sy = elem.y + i * step;
              ctx.moveTo(elem.x + elem.width, sy);
              ctx.lineTo(elem.x, sy + step / 2);
              ctx.lineTo(elem.x + elem.width, sy + step);
            } else {
              const sy = elem.y + i * step;
              ctx.moveTo(elem.x, sy);
              ctx.lineTo(elem.x + elem.width, sy + step / 2);
              ctx.lineTo(elem.x, sy + step);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Blood/danger tip accent
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            if (dir === 'up') {
              const sx = elem.x + i * step;
              ctx.moveTo(sx + step * 0.35, elem.y + elem.height * 0.3);
              ctx.lineTo(sx + step / 2, elem.y);
              ctx.lineTo(sx + step * 0.65, elem.y + elem.height * 0.3);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
          }
        }

        // Lava
        if (elem.type === 'lava') {
          // Deep fiery gradient
          const lavaGrad = ctx.createLinearGradient(elem.x, elem.y, elem.x, elem.y + elem.height);
          lavaGrad.addColorStop(0, '#f97316');
          lavaGrad.addColorStop(0.3, '#ea580c');
          lavaGrad.addColorStop(1, '#991b1b');
          ctx.fillStyle = lavaGrad;
          ctx.fillRect(elem.x, elem.y, elem.width, elem.height);

          // Animated boiling wavy surface
          const time = performance.now() * 0.005;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(elem.x, elem.y);
          for (let lx = 0; lx <= elem.width; lx += 12) {
            const waveY = elem.y + Math.sin(lx * 0.08 + time) * 3;
            ctx.lineTo(elem.x + lx, waveY);
          }
          ctx.lineTo(elem.x + elem.width, elem.y + 6);
          ctx.lineTo(elem.x, elem.y + 6);
          ctx.closePath();
          ctx.fill();
        }

        // Springs
        if (elem.type === 'spring') {
          // Metal base plate
          ctx.fillStyle = '#475569';
          ctx.fillRect(elem.x + 2, elem.y + elem.height - 6, elem.width - 4, 6);

          // Coiled spring
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(elem.x + 8, elem.y + elem.height - 6);
          ctx.lineTo(elem.x + elem.width - 8, elem.y + elem.height - 12);
          ctx.lineTo(elem.x + 8, elem.y + elem.height - 18);
          ctx.lineTo(elem.x + elem.width - 8, elem.y + 8);
          ctx.stroke();

          // Red bouncy pad top
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(elem.x + 4, elem.y + 2, elem.width - 8, 8);
        }

        // Coins (Rotating Star)
        if (elem.type === 'coin' && !collectedCoins.has(elem.id)) {
          const coinPhase = (performance.now() * 0.004) % (Math.PI * 2);
          const cx = elem.x + elem.width / 2;
          const cy = elem.y + elem.height / 2 + Math.sin(coinPhase * 2) * 3;
          const scaleX = Math.abs(Math.cos(coinPhase));

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(scaleX, 1);

          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.arc(0, 0, elem.width / 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(0, 0, elem.width / 2 - 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ca8a04';
          ctx.beginPath();
          for (let s = 0; s < 5; s++) {
            const rot = (Math.PI / 5) * (s * 2);
            const innerRot = (Math.PI / 5) * (s * 2 + 1);
            const ox = Math.cos(rot - Math.PI / 2) * 5;
            const oy = Math.sin(rot - Math.PI / 2) * 5;
            const ix = Math.cos(innerRot - Math.PI / 2) * 2.5;
            const iy = Math.sin(innerRot - Math.PI / 2) * 2.5;
            if (s === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
            ctx.lineTo(ix, iy);
          }
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }

        // Checkpoint Flag (hidden/locked style in hardcore mode)
        if (elem.type === 'checkpoint') {
          const isReached = reachedCheckpoints.has(elem.id);
          ctx.fillStyle = activeGameMode === 'hardcore' ? '#475569' : '#64748b';
          ctx.fillRect(elem.x + 6, elem.y, 4, elem.height);
          ctx.fillStyle =
            activeGameMode === 'hardcore' ? '#334155' : isReached ? '#22c55e' : '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(elem.x + 10, elem.y + 4);
          ctx.lineTo(elem.x + elem.width, elem.y + 16);
          ctx.lineTo(elem.x + 10, elem.y + 28);
          ctx.closePath();
          ctx.fill();
        }

        // Checkered Flag (Or Coin Vault in coin_hunt mode) / Explicit Coin Vault
        if (elem.type === 'flag' || elem.type === 'coinvault') {
          const isVault = elem.type === 'coinvault' || activeGameMode === 'coin_hunt';
          if (isVault) {
            const vx = elem.type === 'flag' ? elem.x - 4 : elem.x;
            const vy = elem.type === 'flag' ? elem.y + elem.height - 64 : elem.y;
            const vw = elem.type === 'flag' ? 48 : elem.width;
            const vh = elem.type === 'flag' ? 64 : elem.height;
            const vaultOpen = coinCount === 0 || collectedCoins.size >= coinCount;
            drawCoinVault(
              ctx,
              vx,
              vy,
              vw,
              vh,
              collectedCoins.size,
              coinCount,
              vaultOpen,
              performance.now() * 0.001
            );
          } else {
            // Silver flagpole
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(elem.x + 4, elem.y, 5, elem.height);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(elem.x + 6.5, elem.y, 6, 0, Math.PI * 2);
            ctx.fill();

            // Checkered Flag Banner waving
            const fw = elem.width - 8;
            const fh = 36;
            const fx = elem.x + 9;
            const fy = elem.y + 6;

            // Draw Checkered Grid
            const cols = 5;
            const rows = 3;
            const cellW = fw / cols;
            const cellH = fh / rows;

            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
                ctx.fillRect(fx + c * cellW, fy + r * cellH, cellW, cellH);
              }
            }
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(fx, fy, fw, fh);
          }
        }

        // Floating Text Prop (Pass-through)
        if (elem.type === 'text') {
          ctx.save();
          const cx = elem.x + elem.width / 2;
          const cy = elem.y + elem.height / 2;
          ctx.translate(cx, cy);
          ctx.rotate(((elem.rotation || 0) * Math.PI) / 180);
          const content = elem.text !== undefined ? elem.text : 'Text';
          const textColor = elem.color || '#38bdf8';
          const fontSize = elem.fontSize || Math.max(14, Math.floor(elem.height * 0.65));
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillStyle = textColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 5;
          ctx.fillText(content, 0, 0);
          ctx.restore();
        }

        // Arrow Prop (Pass-through)
        if (elem.type === 'arrow') {
          ctx.save();
          const cx = elem.x + elem.width / 2;
          const cy = elem.y + elem.height / 2;
          ctx.translate(cx, cy);
          ctx.rotate(((elem.rotation || 0) * Math.PI) / 180);
          const arrowColor = elem.color || '#38bdf8';

          const hw = elem.width * 0.44;
          const hh = elem.height * 0.44;
          const shaftH = hh * 0.46;
          const headW = hw * 0.88;

          ctx.fillStyle = arrowColor;
          ctx.beginPath();
          ctx.moveTo(-hw, -shaftH / 2);
          ctx.lineTo(hw - headW, -shaftH / 2);
          ctx.lineTo(hw - headW, -hh);
          ctx.lineTo(hw, 0);
          ctx.lineTo(hw - headW, hh);
          ctx.lineTo(hw - headW, shaftH / 2);
          ctx.lineTo(-hw, shaftH / 2);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Render decorative Halloween pumpkins and glowing jack-o'-lanterns on top of grass in Halloween zones (pass-through)
      const pulse = performance.now() * 0.003;
      for (const elem of elements) {
        if (elem.type === 'grass') {
          const grassPal = getThemePaletteAtX(
            theme,
            activeCustomTheme,
            map.themeZones,
            elem.x + elem.width * 0.5,
            addonThemes
          );
          if (grassPal.name === 'Halloween') {
            const decors = getGrassHalloweenDecorations(elem);
            for (const dec of decors) {
              if (dec.type === 'jackolantern') {
                drawJackOLantern(ctx, dec.x, dec.y, 24, pulse + dec.x * 0.05);
              } else {
                drawPumpkin(ctx, dec.x, dec.y, 22);
              }
            }
          }
        }
      }

      // Also render any specifically placed pumpkins or jack-o'-lanterns (pass-through)
      const decorPulse = performance.now() * 0.003;
      for (const elem of elements) {
        if (elem.type === 'pumpkin') {
          drawPumpkin(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
        } else if (elem.type === 'jackolantern') {
          drawJackOLantern(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width, decorPulse);
        }
      }

      // Render specifically placed Christmas & Thanksgiving props
      for (const elem of elements) {
        if (elem.type === 'snowman') {
          drawSnowman(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
        } else if (elem.type === 'christmastree') {
          drawChristmasTree(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width * 1.25);
        } else if (elem.type === 'candycane') {
          drawCandyCane(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.height || 36);
        } else if (elem.type === 'present' && !collectedCoins.has(elem.id)) {
          const presentPhase = (performance.now() * 0.003) % (Math.PI * 2);
          const py = elem.y + elem.height + Math.sin(presentPhase) * 2;
          drawChristmasPresent(ctx, elem.x + elem.width / 2, py, elem.width);
        } else if (elem.type === 'turkey') {
          drawTurkey(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
        } else if (elem.type === 'cornucopia') {
          drawCornucopia(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width);
        } else if (elem.type === 'haybale') {
          drawHayBale(ctx, elem.x + elem.width / 2, elem.y + elem.height, elem.width, elem.height);
        } else if (elem.type === 'pumpkinpie' && !collectedCoins.has(elem.id)) {
          const piePhase = (performance.now() * 0.003) % (Math.PI * 2);
          const py = elem.y + elem.height + Math.sin(piePhase) * 2;
          drawPumpkinPie(ctx, elem.x + elem.width / 2, py, elem.width);
        }
      }

      // Render Custom Add-on & Plugin Blocks (respecting plugin hide/show visibility)
      for (const elem of elements) {
        if (elem.customImg) {
          if (elem.behavior === 'coin' && collectedCoins.has(elem.id)) continue;
          const pluginInst = pluginInstanceById.get(elem.id);
          if (pluginInst && !pluginInst.visible) continue;
          try {
            const img = getCachedImage(elem.customImg);
            if (img.complete && img.naturalWidth > 0) {
              ctx.drawImage(img, elem.x, elem.y, elem.width, elem.height);
            } else {
              ctx.fillStyle = elem.pluginId ? '#38bdf8' : '#a855f7';
              ctx.fillRect(elem.x, elem.y, elem.width, elem.height);
            }
          } catch {}
        }
      }

      // Render Enemies (Chaser, Hopper, Flyer, Turret, Spikeball) & Projectiles
      for (const enemy of runtimeEnemies) {
        if (enemy.isSquished && enemy.squishTimer <= 0) continue;
        const squishRatio = enemy.isSquished ? Math.max(0.15, enemy.squishTimer / 45) : 1;
        if (enemy.kind === 'chaser') {
          drawChaserEnemy(
            ctx,
            enemy.x,
            enemy.y,
            enemy.width,
            enemy.height,
            enemy.facing,
            enemy.isAlert,
            enemy.isSquished,
            squishRatio,
            enemy.walkTimer
          );
        } else if (enemy.kind === 'hopper') {
          drawHopperEnemy(
            ctx,
            enemy.x,
            enemy.y,
            enemy.width,
            enemy.height,
            enemy.facing,
            !enemy.isGrounded,
            enemy.isSquished,
            squishRatio,
            animSec
          );
        } else if (enemy.kind === 'flyer') {
          drawFlyerEnemy(
            ctx,
            enemy.x,
            enemy.y,
            enemy.width,
            enemy.height,
            enemy.facing,
            enemy.isAlert,
            enemy.isSquished,
            squishRatio,
            animSec
          );
        } else if (enemy.kind === 'turret') {
          const isCharging = enemy.isAlert && enemy.fireCooldownMs < 350;
          drawTurretEnemy(
            ctx,
            enemy.x,
            enemy.y,
            enemy.width,
            enemy.height,
            enemy.aimAngle,
            isCharging,
            enemy.isSquished,
            squishRatio
          );
        } else if (enemy.kind === 'spikeball') {
          drawSpikeballEnemy(
            ctx,
            enemy.x,
            enemy.y,
            enemy.width,
            enemy.height,
            enemy.spinAngle
          );
        }
      }

      // Render Turret Plasma Bolts
      for (const bolt of enemyProjectiles) {
        ctx.save();
        ctx.fillStyle = '#f97316';
        ctx.shadowColor = '#fb923c';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(bolt.x, bolt.y, bolt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bolt.x, bolt.y, bolt.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Render Lava Bubbles
      ctx.fillStyle = '#fef08a';
      for (const b of lavaBubbles) {
        b.y -= b.speed;
        b.x += Math.sin(b.phase + performance.now() * 0.003) * 0.4;
        const matchingLava = lavaElements.find(
          (l) => b.x >= l.x && b.x <= l.x + l.width && b.y >= l.y && b.y <= l.y + l.height
        );
        if (!matchingLava || b.y <= matchingLava.y) {
          b.y = matchingLava ? matchingLava.y + matchingLava.height : 0;
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Render Trail Particles
      for (let i = trailParticles.length - 1; i >= 0; i--) {
        const p = trailParticles[i];
        p.x += p.vx * 0.4;
        p.y += p.vy * 0.4;
        p.life += 1;
        p.alpha = 1 - p.life / p.maxLife;
        if (p.life >= p.maxLife) {
          trailParticles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
          ctx.fill();
          ctx.stroke();
        } else if (p.shape === 'heart') {
          const s = p.size * 0.65;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + s);
          ctx.bezierCurveTo(p.x - s * 1.4, p.y, p.x - s * 1.2, p.y - s, p.x, p.y - s * 0.3);
          ctx.bezierCurveTo(p.x + s * 1.2, p.y - s, p.x + s * 1.4, p.y, p.x, p.y + s);
          ctx.fill();
        } else if (p.shape === 'spark') {
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.lineTo(p.x + s * 0.35, p.y - s * 0.35);
          ctx.lineTo(p.x + s, p.y);
          ctx.lineTo(p.x + s * 0.35, p.y + s * 0.35);
          ctx.lineTo(p.x, p.y + s);
          ctx.lineTo(p.x - s * 0.35, p.y + s * 0.35);
          ctx.lineTo(p.x - s, p.y);
          ctx.lineTo(p.x - s * 0.35, p.y - s * 0.35);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.size, p.size, Math.max(1.5, p.size * 0.25));
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Render Active Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2; // slight gravity
        p.life += 1;
        p.alpha = 1 - p.life / p.maxLife;

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Render Local Player Avatar (+ Active Plugin Shield Aura)
      if (!player.dead) {
        if (shieldTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(player.x + player.width / 2, player.y + player.height / 2, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        drawCharacterAvatar(
          ctx,
          player.x,
          player.y,
          player.width,
          player.height,
          player.facing,
          player.squashX,
          player.squashY,
          avatar,
          undefined,
          undefined,
          gravityDir
        );
      }

      // 6. Render All Connected Wi-Fi Party Peers (Live Location Sync)
      const currentParty = partyRef.current;
      if (currentParty && currentParty.players) {
        for (const p of Object.values(currentParty.players)) {
          if (!p || p.id === myId) continue;
          const peer = peerRenderMapRef.current[p.id] || peerPositionsRef.current[p.id] || p.pos;
          const peerX = peer ? peer.x : spawnElem.x;
          const peerY = peer ? peer.y : spawnElem.y;
          const peerFacing = peer ? (peer.faceRight ? 'right' : 'left') : 'right';
          const peerDead = peer ? peer.isDead : false;
          const peerDone = peer ? peer.finished : false;
          const activePeerAvatar: AvatarConfig = p.avatar || {
            name: p.name || 'Player',
            color: '#38bdf8',
            eyeStyle: 'normal',
            hat: 'none',
            trail: 'none',
          };

          if (!peerDead) {
            drawCharacterAvatar(
              ctx,
              peerX,
              peerY,
              30,
              30,
              peerFacing,
              1,
              1,
              activePeerAvatar,
              p.name || 'Player',
              peerDone
            );
          }
        }
      }

      ctx.restore();

      // Screen-space Falling Snowflakes, Autumn Leaves & Custom Theme Particles (respects active multi-theme zone)
      if (snowflakes.length > 0) {
        const centerParticlePal = getThemePaletteAtX(
          theme,
          activeCustomTheme,
          map.themeZones,
          camera.x + (canvas.width * 0.5) / renderWorldScale,
          addonThemes
        );
        const pType = centerParticlePal.particleType;
        if (pType && pType !== 'none') {
          const pColor = centerParticlePal.particleColor || '#ffffff';
          ctx.save();
          for (const sf of snowflakes) {
            sf.y += sf.speedY;
            sf.x += sf.speedX + Math.sin(performance.now() * 0.001 + sf.radius) * 0.35;
            if (sf.rot !== undefined && sf.vRot !== undefined) {
              sf.rot += sf.vRot;
            }
            if (sf.y > canvas.height + 8) {
              sf.y = -5;
              sf.x = Math.random() * canvas.width;
            } else if (sf.y < -8) {
              sf.y = canvas.height + 4;
              sf.x = Math.random() * canvas.width;
            }
            if (sf.x < -10) sf.x = canvas.width + 5;
            if (sf.x > canvas.width + 10) sf.x = -5;

            ctx.globalAlpha = sf.opacity;
            ctx.fillStyle = sf.color || pColor;
            if (pType === 'rain') {
              ctx.fillRect(sf.x, sf.y, 1.5, 10);
            } else if (pType === 'leaves') {
              ctx.save();
              ctx.translate(sf.x, sf.y);
              ctx.rotate(sf.rot || 0);
              ctx.beginPath();
              ctx.ellipse(0, 0, sf.radius, sf.radius * 0.5, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else {
              ctx.beginPath();
              ctx.arc(sf.x, sf.y, sf.radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }
    };

    // Frame Loop
    const loop = (time: number) => {
      if (!isRunning) return;
      const rawDt = (time - lastTime) / 1000;
      lastTime = time;
      const dt = Math.min(rawDt, 0.05);

      update(dt);
      render();

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    const handleResetToStartEvent = () => {
      resetToStart();
    };
    window.addEventListener('cag_reset_to_start', handleResetToStartEvent);

    return () => {
      isRunning = false;
      pluginRunToken += 1;
      advancePluginCoroutines(999);
      if (pluginNoticeTimerRef.current) {
        window.clearTimeout(pluginNoticeTimerRef.current);
      }
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      parentObserver?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('cag_restart_level', handleRestartEvent);
      window.removeEventListener('cag_reset_to_start', handleResetToStartEvent);
    };
  }, [map.id, isVerificationMode]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-black">
      {/* 60fps Isolated Game Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full cursor-default" />

      {/* Top Left: Map Info, Active Game Mode & Verification Badge */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-2xl bg-black/60 backdrop-blur-xl text-white font-bold text-sm tracking-wide border border-white/15 shadow-lg">
            {map.title}
          </span>
          {activeGameMode !== 'classic' && (
            <span className="px-2.5 py-1 rounded-2xl bg-black/65 backdrop-blur-xl text-xs font-extrabold tracking-wide border border-white/15 shadow-lg flex items-center gap-1.5 text-amber-300">
              {activeGameMode === 'coin_hunt' && <Lock className="w-3.5 h-3.5 text-amber-400" />}
              {activeGameMode === 'speed_trial' && <Timer className="w-3.5 h-3.5 text-cyan-400" />}
              {activeGameMode === 'hardcore' && <Flame className="w-3.5 h-3.5 text-rose-400" />}
              {activeGameMode === 'low_gravity' && <Orbit className="w-3.5 h-3.5 text-violet-400" />}
              <span>
                {activeGameMode === 'coin_hunt'
                  ? 'Coin Vault Hunt'
                  : activeGameMode === 'speed_trial'
                  ? `Speed Trial (${map.timeLimitSec || 45}s)`
                  : activeGameMode === 'hardcore'
                  ? 'One-Life Hardcore'
                  : 'Low Gravity'}
              </span>
            </span>
          )}
          {(activeGameMode === 'coin_hunt' || map.elements.some((e) => e.type === 'coinvault')) && (
            <span
              className={`px-2.5 py-1 rounded-2xl backdrop-blur-xl text-xs font-extrabold border shadow-lg flex items-center gap-1.5 ${
                totalCoins === 0 || coinsCollected >= totalCoins
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
              }`}
            >
              {totalCoins === 0 || coinsCollected >= totalCoins ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Vault Unlocked!</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Vault: {coinsCollected}/{totalCoins} Coins</span>
                </>
              )}
            </span>
          )}
          {isVerificationMode && (
            <span className="px-2.5 py-1 rounded-2xl bg-amber-500 text-black font-extrabold text-xs tracking-wider uppercase animate-pulse shadow-md">
              Verify Run (Beat to Publish!)
            </span>
          )}
        </div>
      </div>

      {/* Coin Vault Locked / Unlocked Floating Toast */}
      {vaultLockedNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-2xl bg-black/75 border border-amber-400/50 shadow-2xl flex items-center gap-2 text-amber-200 text-xs font-extrabold">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{vaultLockedNotice}</span>
          </div>
        </div>
      )}
      {vaultJustUnlocked && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-2xl bg-emerald-950/85 border border-emerald-400/60 shadow-2xl flex items-center gap-2 text-emerald-200 text-xs font-extrabold">
            <Unlock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>All coins collected! Coin Vault Unlocked — head to the Vault!</span>
          </div>
        </div>
      )}
      {pluginNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-2xl bg-sky-950/80 border border-sky-400/60 shadow-2xl text-sky-100 text-xs font-extrabold">
            {pluginNotice}
          </div>
        </div>
      )}

      {/* Top Right: Stats Cluster & Control Actions */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {/* Party Badge (hidden in Console Mode since Party Info lives in bottom-left 1/7th) */}
        {party && !consoleMode && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-black/60 backdrop-blur-xl border border-white/20 text-xs font-bold text-emerald-300 shadow-lg">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>{party.scope === 'online' ? 'Online' : 'Wi-Fi'} {party.id}</span>
            <span className="text-[10px] text-neutral-300 font-normal">
              ({party.gameMode === 'race' ? 'Race' : party.gameMode === 'coop' ? 'Co-op' : 'Free Play'} ·{' '}
              {Object.keys(party.players || {}).length})
            </span>
          </div>
        )}

        {/* Leader: Select New Map / Party Lobby */}
        {party && isHost && (
          <button
            onClick={() => {
              sounds.playClick();
              returnPartyToLobby(party.id);
              if (onSelectPartyMapRef.current) {
                onSelectPartyMapRef.current();
              }
            }}
            title="Return to Party Lobby and Pick Another Map"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-500/40 text-indigo-200 text-xs font-bold shadow-lg transition cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Change Map</span>
          </button>
        )}

        {/* Leave Party Button */}
        {party && onLeaveParty && (
          <button
            onClick={() => {
              sounds.playClick();
              onLeaveParty();
            }}
            title="Leave Party"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-xl bg-red-500/20 hover:bg-red-500/35 border border-red-500/40 text-red-200 text-xs font-bold shadow-lg transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Party</span>
          </button>
        )}

        {/* Play Another Random Map Button */}
        {!isVerificationMode && !party && onPlayAnother && (
          <button
            onClick={() => {
              sounds.playClick();
              onPlayAnother();
            }}
            title={consoleMode ? 'Play Another Random Map' : 'Play Another Random Map (Hotkey: K)'}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl backdrop-blur-xl bg-emerald-500/90 hover:bg-emerald-400 text-black font-black text-xs shadow-lg shadow-emerald-500/25 transition transform active:scale-95 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{consoleMode ? 'Play Another' : 'Play Another (K)'}</span>
          </button>
        )}

        {/* Timer */}
        <div className="px-3 py-1.5 rounded-2xl bg-black/50 backdrop-blur-xl text-white font-mono font-bold text-xs sm:text-sm border border-white/15 shadow flex items-center gap-1.5 tabular-nums">
          <Timer className="w-3.5 h-3.5 text-neutral-400" />
          <span ref={timerDisplayRef}>0.00s</span>
        </div>

        {/* Coins if any */}
        {totalCoins > 0 && (
          <div className="px-3 py-1.5 rounded-2xl bg-black/50 backdrop-blur-xl text-yellow-300 font-mono font-bold text-xs sm:text-sm border border-white/15 shadow flex items-center gap-1.5 tabular-nums">
            <CircleDollarSign className="w-3.5 h-3.5 text-yellow-400" />
            <span>
              {coinsCollected} / {totalCoins}
            </span>
          </div>
        )}

        {/* Deaths */}
        <div className="px-3 py-1.5 rounded-2xl bg-black/50 backdrop-blur-xl text-red-300 font-mono font-bold text-xs sm:text-sm border border-white/15 shadow flex items-center gap-1.5 tabular-nums">
          <Skull className="w-3.5 h-3.5 text-red-400" />
          <span>{deaths}</span>
        </div>

        {/* Mute button */}
        <button
          onClick={handleToggleMute}
          title={consoleMode ? 'Toggle Mute' : 'Toggle Mute (M)'}
          className="p-2 rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-black/70 text-white/90 hover:text-white border border-white/15 shadow transition cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        {/* Quick Restart */}
        <button
          onClick={() => {
            sounds.playClick();
            window.dispatchEvent(new CustomEvent('cag_restart_level'));
          }}
          title={consoleMode ? 'Restart Level' : 'Restart Level from Beginning (R)'}
          className="p-2 rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-black/70 text-white/90 hover:text-white border border-white/15 shadow transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Toggle On-screen Controls (hidden in Console Mode) */}
        {!consoleMode && (
          <button
            onClick={() => setTouchEnabled(!touchEnabled)}
            title="Toggle Mobile Touch Controls"
            className={`p-2 rounded-2xl backdrop-blur-xl border shadow transition cursor-pointer ${
              touchEnabled
                ? 'bg-indigo-600 text-white border-indigo-400'
                : 'bg-black/50 hover:bg-black/70 text-white/70 border-white/15'
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
        )}

        {/* Exit back */}
        <button
          onClick={onExit}
          title={consoleMode ? 'Exit to Menu' : 'Exit to Menu (Esc)'}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl backdrop-blur-xl bg-red-600/80 hover:bg-red-600 text-white font-bold text-xs border border-red-500/50 shadow transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>

      {/* Race Countdown Overlay */}
      {party && party.gameMode === 'race' && countdown !== null && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="px-10 py-7 rounded-3xl backdrop-blur-2xl bg-black/70 border border-white/20 shadow-2xl text-center">
            <div
              className={`font-mono font-black ${
                countdown === 0 ? 'text-6xl text-emerald-400 animate-bounce' : 'text-7xl text-amber-400 animate-pulse'
              }`}
            >
              {countdown === 0 ? 'GO' : countdown}
            </div>
            <div className="text-xs uppercase font-extrabold tracking-widest text-neutral-300 mt-2">
              {countdown === 0 ? 'Sprint to the Flag' : 'Race Starting'}
            </div>
          </div>
        </div>
      )}

      {/* Free Play Flag Celebration Banner (Non-blocking) */}
      {party && party.gameMode === 'free' && freeFlagBanner && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-xl bg-black/70 border border-emerald-400/50 shadow-xl flex items-center gap-2 text-white text-xs font-bold">
            <Flag className="w-4 h-4 text-emerald-400" />
            <span>Goal reached! Keep roaming or switch maps anytime.</span>
          </div>
        </div>
      )}

      {/* Co-op Waiting Status Banner */}
      {party && party.gameMode === 'coop' && localFinished && !peerFinished && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-xl bg-black/70 border border-emerald-400/40 shadow-xl flex items-center gap-2 text-white text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>You reached the flag! Waiting for {peerName} to arrive...</span>
          </div>
        </div>
      )}
      {party && party.gameMode === 'coop' && !localFinished && peerFinished && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center">
          <div className="px-5 py-2.5 rounded-2xl backdrop-blur-xl bg-black/70 border border-amber-400/40 shadow-xl flex items-center gap-2 text-white text-xs font-bold">
            <Flag className="w-4 h-4 text-amber-400" />
            <span>{peerName} reached the flag! Reach the checkered flag to complete the level!</span>
          </div>
        </div>
      )}

      {/* Control Hint Banner at Bottom Center (hidden in Console Mode since Controls live in left 1/7th rail) */}
      {!touchEnabled && !consoleMode && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center">
          <span className="text-[11px] font-medium tracking-wide text-neutral-300 backdrop-blur-xl bg-black/60 px-4 py-1.5 rounded-2xl border border-white/15 shadow-lg">
            WASD / Arrows to Move · Space / W to Jump · K for Next Map · R to Reset · Esc to Exit
          </span>
        </div>
      )}

      {/* Mobile Touch Screen Controls (disabled in Console Mode) */}
      {touchEnabled && !consoleMode && (
        <div className="absolute inset-x-0 bottom-6 px-8 flex items-end justify-between pointer-events-auto z-30">
          {/* Left / Right D-Pad Controls */}
          <div className="flex items-center gap-3">
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                inputRef.current.left = true;
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                inputRef.current.left = false;
              }}
              onMouseDown={() => (inputRef.current.left = true)}
              onMouseUp={() => (inputRef.current.left = false)}
              className="w-16 h-16 rounded-3xl backdrop-blur-2xl bg-black/60 active:bg-indigo-600/80 border-2 border-white/20 active:border-white text-white flex items-center justify-center shadow-2xl transition transform active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                inputRef.current.right = true;
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                inputRef.current.right = false;
              }}
              onMouseDown={() => (inputRef.current.right = true)}
              onMouseUp={() => (inputRef.current.right = false)}
              className="w-16 h-16 rounded-3xl backdrop-blur-2xl bg-black/60 active:bg-indigo-600/80 border-2 border-white/20 active:border-white text-white flex items-center justify-center shadow-2xl transition transform active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-8 h-8" />
            </button>
          </div>

          {/* Right Action / Jump Button */}
          <div>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                inputRef.current.jumpPressed = true;
                inputRef.current.up = true;
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                inputRef.current.up = false;
              }}
              onMouseDown={() => {
                inputRef.current.jumpPressed = true;
                inputRef.current.up = true;
              }}
              onMouseUp={() => {
                inputRef.current.up = false;
              }}
              className="w-20 h-20 rounded-3xl backdrop-blur-2xl bg-emerald-600/80 active:bg-emerald-500 border-2 border-emerald-300 text-white flex flex-col items-center justify-center shadow-2xl transition transform active:scale-95 cursor-pointer"
            >
              <ArrowUp className="w-6 h-6" />
              <span className="text-xs font-black tracking-wider">JUMP</span>
            </button>
          </div>
        </div>
      )}
      {/* Full-Screen Console Pause / Quick Menu (Menu or Y button) */}
      {showConsolePauseMenu && (
        <div
          data-console-menu-open="true"
          className="fixed inset-0 z-50 backdrop-blur-3xl bg-slate-950/70 p-6 sm:p-8 flex items-center justify-center text-white"
          onClick={() => setShowConsolePauseMenu(false)}
        >
          <div
            className="w-full max-w-4xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 rounded-3xl backdrop-blur-2xl bg-white/10 border border-white/20 shadow-2xl">
              <div className="min-w-0">
                <h2 className="text-xl font-black tracking-tight truncate">{map.title}</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  D-Pad / L-Stick to Select · A to Confirm · B, Menu, or Y to Resume
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  sounds.playClick();
                  setShowConsolePauseMenu(false);
                }}
                className="px-4 py-2.5 rounded-2xl backdrop-blur-md bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-black transition cursor-pointer shrink-0"
              >
                Resume
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <button
                type="button"
                data-console-menu-primary="true"
                onClick={() => {
                  sounds.playClick();
                  setShowConsolePauseMenu(false);
                }}
                className="p-5 rounded-3xl backdrop-blur-2xl bg-gradient-to-br from-emerald-500/90 to-teal-600/90 hover:from-emerald-400 hover:to-teal-500 border border-white/35 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
              >
                <ArrowUp className="w-5 h-5 rotate-90" />
                <div>
                  <div className="text-base font-black">Resume</div>
                  <div className="text-xs text-white/85">Back to playing</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowConsolePauseMenu(false);
                  window.dispatchEvent(new CustomEvent('cag_reset_to_start'));
                }}
                className="p-5 rounded-3xl backdrop-blur-2xl bg-white/12 hover:bg-white/22 border border-white/20 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
              >
                <ArrowLeft className="w-5 h-5 text-sky-300" />
                <div>
                  <div className="text-base font-black">Reset to Start</div>
                  <div className="text-xs text-slate-300">Return to spawn (X)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowConsolePauseMenu(false);
                  window.dispatchEvent(new CustomEvent('cag_restart_level'));
                }}
                className="p-5 rounded-3xl backdrop-blur-2xl bg-white/12 hover:bg-white/22 border border-white/20 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
              >
                <RotateCcw className="w-5 h-5 text-amber-300" />
                <div>
                  <div className="text-base font-black">Restart Level</div>
                  <div className="text-xs text-slate-300">Reset timer and coins</div>
                </div>
              </button>

              {!isVerificationMode && !party && onPlayAnother && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowConsolePauseMenu(false);
                    onPlayAnother();
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
                >
                  <Shuffle className="w-5 h-5 text-indigo-300" />
                  <div>
                    <div className="text-base font-black">Play Another</div>
                    <div className="text-xs text-indigo-200">Load a random map</div>
                  </div>
                </button>
              )}

              {party && isHost && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowConsolePauseMenu(false);
                    returnPartyToLobby(party.id);
                    if (onSelectPartyMapRef.current) {
                      onSelectPartyMapRef.current();
                    }
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
                >
                  <Compass className="w-5 h-5 text-indigo-300" />
                  <div>
                    <div className="text-base font-black">Change Map</div>
                    <div className="text-xs text-indigo-200">Return to party lobby</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleMute}
                className="p-5 rounded-3xl backdrop-blur-2xl bg-white/12 hover:bg-white/22 border border-white/20 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
              >
                {isMuted ? (
                  <VolumeX className="w-5 h-5 text-rose-400" />
                ) : (
                  <Volume2 className="w-5 h-5 text-emerald-400" />
                )}
                <div>
                  <div className="text-base font-black">{isMuted ? 'Sound: Off' : 'Sound: On'}</div>
                  <div className="text-xs text-slate-300">Toggle audio</div>
                </div>
              </button>

              {party && onLeaveParty && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowConsolePauseMenu(false);
                    onLeaveParty();
                  }}
                  className="p-5 rounded-3xl backdrop-blur-2xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
                >
                  <LogOut className="w-5 h-5 text-rose-300" />
                  <div>
                    <div className="text-base font-black">Leave Party</div>
                    <div className="text-xs text-rose-200">Disconnect from party</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowConsolePauseMenu(false);
                  onExit();
                }}
                className="p-5 rounded-3xl backdrop-blur-2xl bg-rose-600/35 hover:bg-rose-600/50 border border-rose-400/45 text-left flex flex-col justify-between gap-3 shadow-lg transition cursor-pointer min-h-[112px]"
              >
                <LogOut className="w-5 h-5 text-rose-200" />
                <div>
                  <div className="text-base font-black">Exit</div>
                  <div className="text-xs text-rose-100">Back to main screen</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
