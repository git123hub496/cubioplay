// Thanksgiving decorative props, collectibles, and harvest rendering helpers
// Turkeys, cornucopias, pumpkin pies, harvest hay bales, and falling autumn leaves

export function drawTurkey(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 36
) {
  ctx.save();

  const scale = size / 36;
  const cx = centerX;
  const by = baseY;

  // Tail feathers fan
  const featherColors = ['#b91c1c', '#d97706', '#eab308', '#92400e', '#ea580c'];
  for (let i = -3; i <= 3; i++) {
    const angle = (i * Math.PI) / 9;
    ctx.save();
    ctx.translate(cx, by - 14 * scale);
    ctx.rotate(angle);
    ctx.fillStyle = featherColors[(i + 3) % featherColors.length];
    ctx.beginPath();
    ctx.ellipse(0, -13 * scale, 3.6 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8 * scale;
    ctx.stroke();
    ctx.restore();
  }

  // Feet / legs
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 4 * scale, by - 6 * scale);
  ctx.lineTo(cx - 5 * scale, by);
  ctx.moveTo(cx + 4 * scale, by - 6 * scale);
  ctx.lineTo(cx + 5 * scale, by);
  ctx.stroke();

  // Plump chestnut body
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.ellipse(cx, by - 11 * scale, 10 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm breast highlight
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.ellipse(cx + 2 * scale, by - 10 * scale, 6.5 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neck & head
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(cx + 7 * scale, by - 20 * scale, 5.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pilgrim collar accent
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(cx + 5 * scale, by - 15 * scale, 4.5 * scale, 1.8 * scale, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx + 9 * scale, by - 21 * scale, 1.3 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + 8.6 * scale, by - 21.4 * scale, 0.45 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Golden beak
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(cx + 11.5 * scale, by - 20 * scale);
  ctx.lineTo(cx + 16.5 * scale, by - 18.5 * scale);
  ctx.lineTo(cx + 11.5 * scale, by - 17 * scale);
  ctx.closePath();
  ctx.fill();

  // Red wattle / snood
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(cx + 12.2 * scale, by - 16 * scale, 1.6 * scale, 2.8 * scale, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCornucopia(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 40
) {
  ctx.save();
  const s = size / 40;
  const cx = centerX;
  const by = baseY;

  // Woven horn of plenty
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 17 * s, by - 4 * s);
  ctx.quadraticCurveTo(cx - 14 * s, by - 18 * s, cx + 8 * s, by - 22 * s);
  ctx.lineTo(cx + 12 * s, by - 2 * s);
  ctx.quadraticCurveTo(cx - 4 * s, by, cx - 17 * s, by - 4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woven ribs
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2 * s;
  for (let i = -8; i <= 4; i += 5) {
    ctx.beginPath();
    ctx.arc(cx + i * s, by - 10 * s, 6 * s, -0.8, 1.1);
    ctx.stroke();
  }

  // Rim opening
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.ellipse(cx + 10 * s, by - 12 * s, 4.5 * s, 10 * s, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Overflowing harvest fruits & squash
  // Pumpkin / squash
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(cx + 12 * s, by - 9 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  // Red apple
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(cx + 7 * s, by - 14 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  // Golden pear / gourd
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(cx + 14 * s, by - 16 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();
  // Cranberry cluster
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(cx + 16 * s, by - 6 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.arc(cx + 18 * s, by - 11 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawPumpkinPie(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 28
) {
  ctx.save();
  const s = size / 28;
  const cx = centerX;
  const by = baseY;

  // Metallic / ceramic pie tin
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 12 * s, by - 8 * s);
  ctx.lineTo(cx + 12 * s, by - 8 * s);
  ctx.lineTo(cx + 9 * s, by - 1 * s);
  ctx.lineTo(cx - 9 * s, by - 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden crimped pie crust rim
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.ellipse(cx, by - 9 * s, 12.5 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm spiced pumpkin filling
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.ellipse(cx, by - 9 * s, 9.8 * s, 3.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy whipped cream dollop
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.ellipse(cx, by - 9.8 * s, 4 * s, 2.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, by - 12 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawHayBale(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.save();

  // Warm golden hay bale body
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x, y, width, height);

  // Sunny straw highlight top
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(x, y, width, Math.min(8, height * 0.25));

  // Straw texture flecks
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.45;
  for (let sx = x + 6; sx < x + width - 6; sx += 14) {
    for (let sy = y + 8; sy < y + height - 6; sy += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 6, sy + 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Binding twine straps
  ctx.fillStyle = '#7c2d12';
  const strap1X = x + Math.round(width * 0.24);
  const strap2X = x + Math.round(width * 0.72);
  ctx.fillRect(strap1X, y, 4, height);
  ctx.fillRect(strap2X, y, 4, height);

  // Outline
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, width, height);

  ctx.restore();
}
