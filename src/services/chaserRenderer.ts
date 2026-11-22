// Renderer for Chaser Enemy
// Chases the player when in line of sight, patrols when idle, can be defeated by stomping on top

export function drawChaserEnemy(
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
  const baseY = y + height;

  ctx.translate(centerX, baseY);

  // If squished, flatten down vertically
  if (isSquished) {
    ctx.scale(1.4, Math.max(0.15, squishRatio * 0.25));
  }

  const hw = width / 2;
  const h = height;

  // Walking step wobble
  const stepBob = !isSquished ? Math.sin(animTime * (isAlert ? 16 : 8)) * 2 : 0;
  const stepY = -h + stepBob;

  // Glow aura if chasing
  if (isAlert && !isSquished) {
    ctx.shadowColor = 'rgba(239, 68, 68, 0.7)';
    ctx.shadowBlur = 10;
  }

  // 1. Spiked Top Crest (3 warning spikes)
  if (!isSquished) {
    ctx.fillStyle = isAlert ? '#ef4444' : '#b91c1c';
    ctx.beginPath();
    // Left spike
    ctx.moveTo(-hw + 3, stepY);
    ctx.lineTo(-hw + 7, stepY - 6);
    ctx.lineTo(-hw + 11, stepY);
    // Center spike (taller)
    ctx.moveTo(-4, stepY);
    ctx.lineTo(0, stepY - 8);
    ctx.lineTo(4, stepY);
    // Right spike
    ctx.moveTo(hw - 11, stepY);
    ctx.lineTo(hw - 7, stepY - 6);
    ctx.lineTo(hw - 3, stepY);
    ctx.fill();
  }

  // 2. Chaser Body (Dark Crimson Armor)
  const bodyGrad = ctx.createLinearGradient(-hw, stepY, hw, 0);
  if (isAlert) {
    bodyGrad.addColorStop(0, '#991b1b');
    bodyGrad.addColorStop(0.5, '#7f1d1d');
    bodyGrad.addColorStop(1, '#450a0a');
  } else {
    bodyGrad.addColorStop(0, '#475569');
    bodyGrad.addColorStop(0.5, '#334155');
    bodyGrad.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-hw, stepY, width, h - 4, 6);
  ctx.fill();

  // Edge Border
  ctx.strokeStyle = isAlert ? '#ef4444' : '#64748b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 3. Eyes / Visor Display
  if (!isSquished) {
    const eyeOffsetX = facing === 'left' ? -3 : 3;
    const eyeY = stepY + h * 0.42;

    if (isAlert) {
      // Alert Angry Eyes (Angled sharp red)
      ctx.fillStyle = '#fef2f2';
      ctx.beginPath();
      if (facing === 'right') {
        // Left eye
        ctx.moveTo(-hw + 6 + eyeOffsetX, eyeY - 2);
        ctx.lineTo(-hw + 14 + eyeOffsetX, eyeY + 2);
        ctx.lineTo(-hw + 6 + eyeOffsetX, eyeY + 3);
        // Right eye
        ctx.moveTo(-hw + 16 + eyeOffsetX, eyeY - 3);
        ctx.lineTo(-hw + 24 + eyeOffsetX, eyeY + 3);
        ctx.lineTo(-hw + 16 + eyeOffsetX, eyeY + 4);
      } else {
        // Left eye (looking left)
        ctx.moveTo(-hw + 6 + eyeOffsetX, eyeY + 3);
        ctx.lineTo(-hw + 14 + eyeOffsetX, eyeY - 3);
        ctx.lineTo(-hw + 14 + eyeOffsetX, eyeY + 4);
        // Right eye
        ctx.moveTo(-hw + 16 + eyeOffsetX, eyeY + 2);
        ctx.lineTo(-hw + 24 + eyeOffsetX, eyeY - 2);
        ctx.lineTo(-hw + 24 + eyeOffsetX, eyeY + 3);
      }
      ctx.fill();

      // Glowing pupil cores
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-hw + 11 + eyeOffsetX, eyeY + 1, 2, 0, Math.PI * 2);
      ctx.arc(-hw + 20 + eyeOffsetX, eyeY + 1, 2, 0, Math.PI * 2);
      ctx.fill();

      // Alert marker above head
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.fillRect(-2, stepY - 18, 4, 7);
      ctx.fillRect(-2, stepY - 9, 4, 3);
    } else {
      // Idle / Patrol Eyes (Scanning amber visor)
      ctx.fillStyle = '#fef08a';
      const scanOffset = Math.sin(animTime * 4) * 4;
      ctx.beginPath();
      ctx.roundRect(-hw + 6 + scanOffset, eyeY - 1, 12, 5, 2);
      ctx.fill();

      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(-hw + 12 + scanOffset, eyeY + 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Little mechanical feet / treads at bottom
  if (!isSquished) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a';
    const legPhase = Math.sin(animTime * (isAlert ? 16 : 8));
    // Left foot
    ctx.beginPath();
    ctx.roundRect(-hw + 3, -4 + legPhase * 2, 8, 4, 2);
    ctx.fill();
    // Right foot
    ctx.beginPath();
    ctx.roundRect(hw - 11, -4 - legPhase * 2, 8, 4, 2);
    ctx.fill();
  }

  ctx.restore();
}
