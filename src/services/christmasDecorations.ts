// Christmas decorative props and rendering helpers
// Snowmen, festive wrapped presents, decorated Christmas pine trees, candy canes, and falling snow

export function drawSnowman(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 32
) {
  ctx.save();

  const bottomR = size * 0.38;
  const midR = size * 0.28;
  const headR = size * 0.20;

  const bottomY = baseY - bottomR;
  const midY = bottomY - bottomR * 0.7 - midR;
  const headY = midY - midR * 0.7 - headR;

  // Bottom snowball
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(centerX, bottomY, bottomR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Middle snowball
  ctx.beginPath();
  ctx.arc(centerX, midY, midR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Coal buttons on middle snowball
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(centerX, midY - midR * 0.3, 1.5, 0, Math.PI * 2);
  ctx.arc(centerX, midY + midR * 0.25, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Red and green festive scarf
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(centerX - midR * 0.8, midY - midR * 0.7, midR * 1.6, 3.5);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(centerX + midR * 0.1, midY - midR * 0.7, 3, 7);

  // Stick arms
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX - midR * 0.8, midY - 2);
  ctx.lineTo(centerX - midR * 1.6, midY - 8);
  ctx.moveTo(centerX + midR * 0.8, midY - 2);
  ctx.lineTo(centerX + midR * 1.6, midY - 8);
  ctx.stroke();

  // Head snowball
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(centerX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Coal eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(centerX - headR * 0.35, headY - headR * 0.15, 1.4, 0, Math.PI * 2);
  ctx.arc(centerX + headR * 0.35, headY - headR * 0.15, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Carrot nose
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(centerX, headY);
  ctx.lineTo(centerX + headR * 0.9, headY + 1);
  ctx.lineTo(centerX, headY + 2.5);
  ctx.closePath();
  ctx.fill();

  // Coal mouth smile
  ctx.fillStyle = '#0f172a';
  for (let i = -2; i <= 2; i++) {
    const angle = (i * Math.PI) / 10;
    const mx = centerX + Math.sin(angle) * (headR * 0.55);
    const my = headY + headR * 0.45 + Math.cos(angle) * 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Black top hat on head
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(centerX - headR * 1.1, headY - headR - 1, headR * 2.2, 2.5);
  ctx.fillRect(centerX - headR * 0.65, headY - headR - 9, headR * 1.3, 8);
  // Red ribbon on hat
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(centerX - headR * 0.65, headY - headR - 3.5, headR * 1.3, 2.5);

  ctx.restore();
}

export function drawChristmasPresent(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 26
) {
  ctx.save();
  const half = size / 2;
  const boxH = size * 0.85;
  const topY = baseY - boxH;

  // Box body
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(centerX - half, topY, size, boxH);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1;
  ctx.strokeRect(centerX - half, topY, size, boxH);

  // Gold vertical ribbon
  const ribbonW = size * 0.22;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(centerX - ribbonW / 2, topY, ribbonW, boxH);

  // Gold horizontal ribbon
  const ribbonH = boxH * 0.22;
  ctx.fillRect(centerX - half, topY + boxH * 0.45, size, ribbonH);

  // Ribbon bow on top
  ctx.beginPath();
  ctx.ellipse(centerX - size * 0.22, topY - 3, size * 0.2, 3.5, -Math.PI / 6, 0, Math.PI * 2);
  ctx.ellipse(centerX + size * 0.22, topY - 3, size * 0.2, 3.5, Math.PI / 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(centerX, topY - 1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawChristmasTree(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 40
) {
  ctx.save();

  // Trunk
  ctx.fillStyle = '#78350f';
  ctx.fillRect(centerX - 3.5, baseY - 7, 7, 7);

  // 3-tiered pine foliage
  const tierH = (size - 7) / 2.7;

  // Bottom tier
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.45, baseY - 6);
  ctx.lineTo(centerX + size * 0.45, baseY - 6);
  ctx.lineTo(centerX, baseY - 6 - tierH * 1.3);
  ctx.closePath();
  ctx.fill();

  // Middle tier
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.35, baseY - 6 - tierH * 0.8);
  ctx.lineTo(centerX + size * 0.35, baseY - 6 - tierH * 0.8);
  ctx.lineTo(centerX, baseY - 6 - tierH * 2.0);
  ctx.closePath();
  ctx.fill();

  // Top tier
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.24, baseY - 6 - tierH * 1.5);
  ctx.lineTo(centerX + size * 0.24, baseY - 6 - tierH * 1.5);
  ctx.lineTo(centerX, baseY - size);
  ctx.closePath();
  ctx.fill();

  // Gold star on top
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(centerX, baseY - size - 1, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Colorful bauble ornaments
  const baubleColors = ['#ef4444', '#3b82f6', '#facc15', '#ec4899', '#f8fafc'];
  const baubles = [
    { x: centerX - 8, y: baseY - 12, col: baubleColors[0] },
    { x: centerX + 7, y: baseY - 13, col: baubleColors[1] },
    { x: centerX - 5, y: baseY - 20, col: baubleColors[2] },
    { x: centerX + 5, y: baseY - 22, col: baubleColors[3] },
    { x: centerX, y: baseY - 28, col: baubleColors[4] },
  ];
  baubles.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

export function drawCandyCane(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  size = 28
) {
  ctx.save();
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';

  ctx.beginPath();
  ctx.moveTo(centerX - 4, baseY);
  ctx.lineTo(centerX - 4, baseY - size * 0.65);
  ctx.arc(centerX, baseY - size * 0.65, 4, Math.PI, 0, false);
  ctx.stroke();

  // Red diagonal stripes
  ctx.strokeStyle = '#dc2626';
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}
