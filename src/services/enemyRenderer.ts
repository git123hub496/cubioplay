// Canvas Vector Renderers for New Enemies (Hopper, Flyer, Turret, Spikeball) and Coin Vault Goal

export function drawHopperEnemy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  facing: 'left' | 'right' = 'right',
  isAirborne = false,
  isSquished = false,
  squishRatio = 1,
  animTime = 0
) {
  ctx.save();
  const centerX = x + width / 2;
  const baseY = y + height;
  ctx.translate(centerX, baseY);

  if (isSquished) {
    ctx.scale(1.4, Math.max(0.15, squishRatio * 0.25));
  } else if (isAirborne) {
    ctx.scale(0.88, 1.15);
  }

  const hw = width / 2;
  const h = height;

  // Coiled spring legs underneath
  if (!isSquished) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.45, -2);
    ctx.lineTo(-hw * 0.2, -7);
    ctx.lineTo(-hw * 0.45, -10);
    ctx.moveTo(hw * 0.45, -2);
    ctx.lineTo(hw * 0.2, -7);
    ctx.lineTo(hw * 0.45, -10);
    ctx.stroke();

    // Foot pads
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-hw * 0.6, -3, hw * 0.45, 3);
    ctx.fillRect(hw * 0.15, -3, hw * 0.45, 3);
  }

  // Spring-slime dome body
  const bodyTop = -h + (isAirborne ? 0 : Math.abs(Math.sin(animTime * 4)) * 2);
  const grad = ctx.createLinearGradient(0, bodyTop, 0, -6);
  grad.addColorStop(0, '#34d399');
  grad.addColorStop(1, '#065f46');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-hw + 1, bodyTop, width - 2, h - 7, [10, 10, 4, 4]);
  ctx.fill();

  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (!isSquished) {
    // Antennae / Bounce Crest
    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.arc(-4, bodyTop - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(4, bodyTop - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Focused Eyes
    const lookX = facing === 'left' ? -3 : 3;
    const eyeY = bodyTop + h * 0.36;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5 + lookX, eyeY, 3.6, 0, Math.PI * 2);
    ctx.arc(5 + lookX, eyeY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.arc(-4.5 + lookX * 1.2, eyeY, 1.8, 0, Math.PI * 2);
    ctx.arc(5.5 + lookX * 1.2, eyeY, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFlyerEnemy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  facing: 'left' | 'right' = 'right',
  isAlert = false,
  isSquished = false,
  squishRatio = 1,
  animTime = 0
) {
  ctx.save();
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  ctx.translate(centerX, centerY);

  if (isSquished) {
    ctx.scale(1.3, Math.max(0.15, squishRatio * 0.25));
  }

  const hw = width / 2;
  const hh = height / 2;
  const wingFlap = isSquished ? 0 : Math.sin(animTime * (isAlert ? 22 : 12)) * 8;

  if (isAlert && !isSquished) {
    ctx.shadowColor = 'rgba(192, 132, 252, 0.75)';
    ctx.shadowBlur = 10;
  }

  // Bat / Drone Wings
  ctx.fillStyle = isAlert ? '#c084fc' : '#9333ea';
  ctx.beginPath();
  ctx.moveTo(-hw * 0.4, 0);
  ctx.lineTo(-hw - 8, -hh + wingFlap);
  ctx.lineTo(-hw - 3, hh * 0.5 + wingFlap * 0.4);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(hw * 0.4, 0);
  ctx.lineTo(hw + 8, -hh + wingFlap);
  ctx.lineTo(hw + 3, hh * 0.5 + wingFlap * 0.4);
  ctx.closePath();
  ctx.fill();

  // Body Core
  const coreGrad = ctx.createRadialGradient(0, -2, 2, 0, 0, hw);
  coreGrad.addColorStop(0, isAlert ? '#e879f9' : '#7e22ce');
  coreGrad.addColorStop(1, '#3b0764');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, hw * 0.78, hh * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isAlert ? '#f5d0fe' : '#a855f7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (!isSquished) {
    // Glowing Eye Slit
    const eyeOffset = facing === 'left' ? -3 : 3;
    ctx.fillStyle = isAlert ? '#fef08a' : '#f472b6';
    ctx.beginPath();
    ctx.ellipse(-4 + eyeOffset, -1, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(4 + eyeOffset, -1, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawTurretEnemy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  aimAngle = 0,
  isCharging = false,
  isSquished = false,
  squishRatio = 1
) {
  ctx.save();
  const centerX = x + width / 2;
  const baseY = y + height;
  ctx.translate(centerX, baseY);

  if (isSquished) {
    ctx.scale(1.3, Math.max(0.15, squishRatio * 0.25));
  }

  const hw = width / 2;
  const h = height;

  // Armored Pedestal Base
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-hw + 2, -10, width - 4, 10, [3, 3, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Turret Dome Housing
  const turretGrad = ctx.createLinearGradient(0, -h, 0, -8);
  turretGrad.addColorStop(0, isCharging ? '#fb923c' : '#ea580c');
  turretGrad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = turretGrad;
  ctx.beginPath();
  ctx.roundRect(-hw + 4, -h + 4, width - 8, h - 12, 7);
  ctx.fill();
  ctx.strokeStyle = isCharging ? '#fed7aa' : '#f97316';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (!isSquished) {
    // Rotating Plasma Barrel
    ctx.save();
    ctx.translate(0, -h * 0.56);
    ctx.rotate(aimAngle);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(2, -4, hw + 6, 8);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(2, -4, hw + 6, 8);

    // Muzzle Glow
    ctx.fillStyle = isCharging ? '#fef08a' : '#f97316';
    ctx.beginPath();
    ctx.arc(hw + 7, 0, isCharging ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Optical Sensor Lens
    ctx.fillStyle = isCharging ? '#fef08a' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -h * 0.56, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSpikeballEnemy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  spinAngle = 0
) {
  ctx.save();
  const cx = x + width / 2;
  const cy = y + height / 2;
  const r = Math.min(width, height) / 2;
  ctx.translate(cx, cy);
  ctx.rotate(spinAngle);

  // Outer Saw / Spike Teeth (8 spikes around perimeter)
  const teeth = 8;
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-3.5, -r * 0.65);
    ctx.lineTo(0, -r - 2);
    ctx.lineTo(3.5, -r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Dark Crimson Armored Core
  const coreGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, r * 0.72);
  coreGrad.addColorStop(0, '#f43f5e');
  coreGrad.addColorStop(1, '#881337');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner hazard core
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCoinVault(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  collected: number,
  total: number,
  isUnlocked: boolean,
  animTime = 0,
  isLockedPreviewOnly = false
) {
  ctx.save();
  const cx = x + width / 2;
  const cy = y + height / 2;

  // Aura glow when unlocked
  if (isUnlocked && !isLockedPreviewOnly) {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
    ctx.shadowBlur = 16 + Math.sin(animTime * 6) * 5;
  }

  // Vault Outer Steel Frame
  const frameGrad = ctx.createLinearGradient(x, y, x + width, y + height);
  frameGrad.addColorStop(0, isUnlocked ? '#facc15' : '#475569');
  frameGrad.addColorStop(0.5, isUnlocked ? '#eab308' : '#334155');
  frameGrad.addColorStop(1, isUnlocked ? '#ca8a04' : '#1e293b');
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();

  ctx.strokeStyle = isUnlocked ? '#fef08a' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Inner Door / Open Portal
  const pad = 6;
  if (isUnlocked && !isLockedPreviewOnly) {
    // Open Glowing Gold-Emerald Portal
    const portalGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, width * 0.55);
    portalGrad.addColorStop(0, '#fef9c3');
    portalGrad.addColorStop(0.55, '#facc15');
    portalGrad.addColorStop(1, '#10b981');
    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, width - pad * 2, height - pad * 2, 5);
    ctx.fill();

    // Open Vault Door Edge on Left
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 2, y + 4, 5, height - 8);
  } else {
    // Sealed Armored Vault Door
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, width - pad * 2, height - pad * 2, 5);
    ctx.fill();

    // Vault Wheel Dial
    const dialR = Math.min(width, height) * 0.24;
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, dialR, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating spokes
    const dialAngle = animTime * 0.8;
    for (let i = 0; i < 4; i++) {
      const a = dialAngle + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 2);
      ctx.lineTo(cx + Math.cos(a) * dialR, cy - 2 + Math.sin(a) * dialR);
      ctx.stroke();
    }

    // Padlock Icon in Center
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(cx - 5, cy - 4, 10, 8, 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 3.2, Math.PI, 0);
    ctx.stroke();
  }

  // Progress / Status Pill above Vault
  if (!isLockedPreviewOnly) {
    const label = isUnlocked
      ? 'OPEN'
      : total > 0
      ? `${collected}/${total}`
      : 'VAULT';
    ctx.font = 'bold 10px monospace';
    const tw = ctx.measureText(label).width;
    const bw = Math.max(36, tw + 12);
    const bh = 16;
    const bx = cx - bw / 2;
    const by = y - bh - 6;

    ctx.fillStyle = isUnlocked ? 'rgba(16, 185, 129, 0.92)' : 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 5);
    ctx.fill();
    ctx.strokeStyle = isUnlocked ? '#6ee7b7' : '#facc15';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by + bh / 2);
  }

  ctx.restore();
}
