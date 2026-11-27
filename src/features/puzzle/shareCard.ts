/**
 * Cartolina del risultato del Makoka del giorno (formato storia 9:16) con il totem vero del gioco: le teste degli animali impilate,
 * tutte allineate, dal bordo del campo notturno. Si disegna su un canvas e si condivide come immagine; niente soluzione, solo il risultato.
 */
import { totemFor } from '../../domain/model/constants';
import { ATLAS_COLS, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';

export interface ShareCardInput {
  id: number;
  dateLabel: string;
  stars: number;
  moves: number;
  blocks: number;
  streak: number;
  /** Ultimi sette giorni, dal più vecchio a oggi. */
  week: { label: string; state: 'ok' | 'grace' | 'none' }[];
  origin: string;
}

const W = 1080;
const H = 1920;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function star(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, filled: boolean) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.closePath();
  c.fillStyle = filled ? '#ffe27a' : '#2a3b66';
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = '#170f0a';
  c.lineJoin = 'round';
  c.stroke();
}

export async function renderShareCard(d: ShareCardInput): Promise<Blob | null> {
  try {
    await Promise.race([document.fonts?.load('120px "Lilita One"'), new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* si disegna con il carattere di riserva */
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const display = '"Lilita One", "Arial Rounded MT Bold", system-ui, sans-serif';
  const body = 'Nunito, system-ui, sans-serif';

  // cielo notturno che scende verso la terra dell'accampamento
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1630');
  sky.addColorStop(0.55, '#1b3566');
  sky.addColorStop(1, '#6a4630');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % W;
    const y = (i * 311) % 1100;
    c.fillStyle = `rgba(255,255,255,${0.25 + ((i * 7) % 5) / 10})`;
    c.fillRect(x, y, 3, 3);
  }

  // titolo
  c.textAlign = 'center';
  c.font = `160px ${display}`;
  c.lineJoin = 'round';
  c.lineWidth = 22;
  c.strokeStyle = '#170f0a';
  c.strokeText('MAKOKA', W / 2, 215);
  c.fillStyle = '#ffe27a';
  c.fillText('MAKOKA', W / 2, 215);
  c.font = `800 38px ${body}`;
  c.fillStyle = '#aebfe0';
  c.fillText(`DEL GIORNO · N. ${d.id} · ${d.dateLabel.toUpperCase()}`, W / 2, 285);

  // il totem sta in una fascia fissa tra il sottotitolo e le stelle; più blocchi ci sono, più stretto si disegna
  const order = [...totemFor(d.blocks)].reverse();
  const ZONE_TOP = 340;
  const ZONE_BOTTOM = 1170;
  const stack = (TILE_H / TILE_W) * 0.78 * (0.86 * (order.length - 1) + 1); // altezza totale per larghezza 1
  const tileW = Math.min(420, (ZONE_BOTTOM - ZONE_TOP) / stack);
  const tileH = (tileW * TILE_H) / TILE_W;
  const visible = tileH * 0.78;
  const step = visible * 0.86;
  const total = step * (order.length - 1) + visible;
  const cy = (ZONE_TOP + ZONE_BOTTOM) / 2;
  const y = cy - total / 2;

  // alone dietro il totem
  const halo = c.createRadialGradient(W / 2, cy, 40, W / 2, cy, 500);
  halo.addColorStop(0, 'rgba(255,226,122,.85)');
  halo.addColorStop(1, 'rgba(255,226,122,0)');
  c.fillStyle = halo;
  c.fillRect(0, cy - 540, W, 1080);

  const imgs = await Promise.all(order.map((a) => loadImage(BLOCK_SPRITES[a]?.href ?? '')));
  // si disegna dal basso verso l'alto così le teste più alte coprono il bordo di quelle sotto
  for (let i = order.length - 1; i >= 0; i--) {
    const img = imgs[i];
    const yy = y + i * step;
    if (img) c.drawImage(img, 0, 0, TILE_W, TILE_H * 0.78, W / 2 - tileW / 2, yy, tileW, visible);
    else {
      c.fillStyle = '#f3b53a';
      roundRect(c, W / 2 - tileW / 2 + 60, yy, tileW - 120, visible - 10, 24);
      c.fill();
    }
  }
  void ATLAS_COLS;

  // stelle e mosse
  const sy = 1245;
  for (let i = 0; i < 3; i++) star(c, W / 2 + (i - 1) * 140, sy, 58, i < d.stars);
  c.font = `100px ${display}`;
  c.lineWidth = 14;
  c.strokeStyle = '#170f0a';
  c.strokeText(`${d.moves} mosse`, W / 2, sy + 160);
  c.fillStyle = '#ffffff';
  c.fillText(`${d.moves} mosse`, W / 2, sy + 160);

  // sette giorni
  const bw = 104;
  const gap = 14;
  const x0 = (W - (7 * bw + 6 * gap)) / 2;
  d.week.forEach((w, i) => {
    const x = x0 + i * (bw + gap);
    c.font = `800 30px ${body}`;
    c.fillStyle = '#aebfe0';
    c.fillText(w.label.toUpperCase(), x + bw / 2, 1472);
    c.fillStyle = w.state === 'ok' ? '#f3b53a' : w.state === 'grace' ? '#2f9fb8' : '#1d2c52';
    roundRect(c, x, 1488, bw, bw, 22);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = '#170f0a';
    c.stroke();
    c.font = `58px ${display}`;
    c.fillStyle = w.state === 'none' ? '#5d6f9c' : '#170f0a';
    c.fillText(w.state === 'ok' ? '★' : w.state === 'grace' ? '◇' : '', x + bw / 2, 1488 + 72);
  });

  // invito
  c.fillStyle = '#e85a42';
  roundRect(c, 110, 1625, W - 220, 150, 36);
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = '#170f0a';
  c.stroke();
  c.fillStyle = '#ffffff';
  c.font = `70px ${display}`;
  c.fillText('Batti il mio Makoka!', W / 2, 1707);
  if (d.streak > 0) {
    c.font = `800 34px ${body}`;
    c.fillStyle = '#ffe9d8';
    c.fillText(`Serie di ${d.streak} ${d.streak === 1 ? 'giorno' : 'giorni'}`, W / 2, 1753);
  }
  c.font = `800 30px ${body}`;
  c.fillStyle = '#cdd9f1';
  c.fillText(d.origin.replace(/^https?:\/\//, ''), W / 2, 1830);

  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}
