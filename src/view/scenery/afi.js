import * as THREE from 'three';
import { glossPatch } from '../gfx/patches.js';
import { Scenery, TRACK_HALF, canvasTexture, lambertVC, merged, part, rand } from './common.js';

/**
 * Level 4, AFI Brașov: inside the shopping mall. A long gallery with a glossy cream floor, three
 * levels of lit shop fronts (stores that really are in AFI Brașov, each window drawn for its kind of
 * shop: clothes racks, shoe walls, cosmetics shelves, TVs, toys, coffee bar...), white slabs with
 * glass balustrades, round white columns, glass bridges between the two sides, and a skylight roof
 * with steel beams. Indoor lighting: warm and even, no sky.
 * The names are written in a plain font on a colored sign band (no logos are copied).
 */
const FOG = 0xf0e8dc;
const LEVEL_H = 5.6;
const SHOP_W = 12;
const CEIL = LEVEL_H * 3 + 0.8;

const SANS = 'Arial, Helvetica, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

// Tenants of AFI Brașov (from the mall's store directory, afibrasov.ro). `theme` picks what is drawn
// in the shop window; bg/sign/glow are the sign band, the letters and the light inside.
const SHOPS = [
  { name: 'ZARA', theme: 'fashion', bg: '#111111', sign: '#ffffff', glow: '#fff4e6', font: SERIF },
  { name: 'DEICHMANN', theme: 'shoes', bg: '#d7262e', sign: '#ffffff', glow: '#fff1ea' },
  { name: 'SEPHORA', theme: 'beauty', bg: '#0b0b0b', sign: '#ffffff', glow: '#fff0f3' },
  { name: 'JD SPORTS', theme: 'sport', bg: '#101010', sign: '#ffd200', glow: '#eef3ff' },
  { name: 'ALTEX', theme: 'tech', bg: '#e30613', sign: '#ffffff', glow: '#e9f4ff' },
  { name: 'NORIEL', theme: 'toys', bg: '#f7c600', sign: '#d4145a', glow: '#fff9e0' },
  { name: 'STARBUCKS', theme: 'coffee', bg: '#00704a', sign: '#ffffff', glow: '#ffe9c7' },
  { name: 'TEILOR', theme: 'jewelry', bg: '#1e2b3a', sign: '#e8c76a', glow: '#fff6dc', font: SERIF },
  { name: 'MANGO', theme: 'fashion', bg: '#2a2a2a', sign: '#f2e8da', glow: '#fff1df', font: SERIF },
  { name: 'SKECHERS', theme: 'shoes', bg: '#1f3b8f', sign: '#ffffff', glow: '#eef4ff' },
  { name: 'YVES ROCHER', theme: 'beauty', bg: '#2e6b34', sign: '#ffffff', glow: '#f2fbe9' },
  { name: 'INTERSPORT', theme: 'sport', bg: '#003a8c', sign: '#ffffff', glow: '#eaf2ff' },
  { name: 'ZARA HOME', theme: 'home', bg: '#3b3a36', sign: '#f4efe6', glow: '#fff3e2', font: SERIF },
  { name: 'INTIMISSIMI', theme: 'lingerie', bg: '#f3d9df', sign: '#7a2a3d', glow: '#fff3f6', font: SERIF },
  { name: 'BERSHKA', theme: 'fashion', bg: '#ffffff', sign: '#111111', glow: '#f1f1f1' },
  { name: 'CARREFOUR', theme: 'market', bg: '#0e4ea3', sign: '#ffffff', glow: '#eef6ff' },
  { name: 'LEVI’S', theme: 'denim', bg: '#c8102e', sign: '#ffffff', glow: '#eef2f8' },
  { name: 'NIKE', theme: 'sport', bg: '#f26b21', sign: '#ffffff', glow: '#fff3ea' },
  { name: 'ECCO', theme: 'shoes', bg: '#4a3a2c', sign: '#f3e6d3', glow: '#fff4e6' },
  { name: 'MAC', theme: 'beauty', bg: '#1a1a1a', sign: '#ffffff', glow: '#fbeef0' },
  { name: 'CALZEDONIA', theme: 'lingerie', bg: '#fdfdfd', sign: '#1f2a44', glow: '#fff4f6' },
  { name: 'THE NORTH FACE', theme: 'outdoor', bg: '#1b1b1b', sign: '#ffffff', glow: '#eef4f1' },
  { name: 'TOMMY HILFIGER', theme: 'fashion', bg: '#0c2340', sign: '#ffffff', glow: '#f2f5fb' },
  { name: 'VODAFONE', theme: 'tech', bg: '#e60000', sign: '#ffffff', glow: '#fff2f2' },
];

/** Little helpers for the window drawings (all in canvas pixels). */
const PALETTE = ['#c0392b', '#2c3e50', '#16a085', '#8e44ad', '#f39c12', '#7f8c8d', '#e9c46a', '#264653', '#e76f51', '#f4f1ea'];
const pick = (r, list = PALETTE) => list[(r() * list.length) | 0];

function rrect(g, x, y, w, h, rad) {
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
  g.fill();
}

function shelves(g, x0, x1, ys, color = 'rgba(90,70,55,0.55)') {
  g.fillStyle = color;
  for (const y of ys) g.fillRect(x0, y, x1 - x0, 4);
}

function tshirt(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + w * 0.3, y);
  g.lineTo(x + w * 0.7, y);
  g.lineTo(x + w, y + h * 0.22);
  g.lineTo(x + w * 0.86, y + h * 0.38);
  g.lineTo(x + w * 0.78, y + h * 0.3);
  g.lineTo(x + w * 0.78, y + h);
  g.lineTo(x + w * 0.22, y + h);
  g.lineTo(x + w * 0.22, y + h * 0.3);
  g.lineTo(x + w * 0.14, y + h * 0.38);
  g.lineTo(x, y + h * 0.22);
  g.closePath();
  g.fill();
}

function dress(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + w * 0.35, y);
  g.lineTo(x + w * 0.65, y);
  g.lineTo(x + w * 0.7, y + h * 0.35);
  g.lineTo(x + w, y + h);
  g.lineTo(x, y + h);
  g.lineTo(x + w * 0.3, y + h * 0.35);
  g.closePath();
  g.fill();
}

function shoe(g, x, y, w, color, sole = '#f4f4f4') {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w * 0.45, y);
  g.quadraticCurveTo(x + w * 0.6, y + w * 0.22, x + w, y + w * 0.3);
  g.lineTo(x + w, y + w * 0.45);
  g.lineTo(x, y + w * 0.45);
  g.closePath();
  g.fill();
  g.fillStyle = sole;
  g.fillRect(x, y + w * 0.4, w, w * 0.08);
}

function mannequin(g, x, y, h, outfit) {
  g.fillStyle = '#f2ece4';
  g.beginPath();
  g.arc(x, y + h * 0.08, h * 0.07, 0, Math.PI * 2);
  g.fill();
  dress(g, x - h * 0.18, y + h * 0.16, h * 0.36, h * 0.62, outfit);
  g.fillStyle = '#8a8a8a';
  g.fillRect(x - 2, y + h * 0.78, 4, h * 0.2);
  g.fillRect(x - h * 0.1, y + h * 0.97, h * 0.2, 3);
}

/** What is drawn inside the window for each kind of shop (area x0..x1, top..bottom). */
const THEMES = {
  fashion(g, r, x0, x1, top, bot) {
    // a clothes rail with hangers + two mannequins near the entrance
    g.fillStyle = 'rgba(60,60,60,0.8)';
    g.fillRect(x0 + 10, top + 30, x1 - x0 - 20, 3);
    for (let x = x0 + 18; x < x1 - 40; x += 30) {
      if (Math.abs(x - (x0 + x1) / 2) < 70) continue;
      g.fillStyle = 'rgba(60,60,60,0.7)';
      g.fillRect(x + 11, top + 26, 2, 8);
      (r() < 0.5 ? tshirt : dress)(g, x, top + 34, 24, 52 + r() * 18, pick(r));
    }
    mannequin(g, (x0 + x1) / 2 - 34, top + 22, bot - top - 26, pick(r));
    mannequin(g, (x0 + x1) / 2 + 34, top + 22, bot - top - 26, pick(r));
  },
  denim(g, r, x0, x1, top, bot) {
    const blues = ['#1f3a68', '#2c5288', '#3e6aa8', '#5b84bf', '#18304f'];
    shelves(g, x0 + 8, x1 - 8, [top + 52, top + 100, top + 148]);
    for (const y of [top + 52, top + 100, top + 148]) {
      for (let x = x0 + 14; x < x1 - 30; x += 22) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        g.fillStyle = pick(r, blues);
        rrect(g, x, y - 14, 18, 14, 2); // folded jeans
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(x + 2, y - 9, 14, 1);
      }
    }
    mannequin(g, (x0 + x1) / 2, top + 22, bot - top - 26, '#2c5288');
  },
  shoes(g, r, x0, x1, top, bot) {
    const ys = [top + 44, top + 82, top + 120, top + 158];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.85)');
    for (const y of ys) {
      for (let x = x0 + 14; x < x1 - 36; x += 34) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        shoe(g, x, y - 13, 28, pick(r, ['#1a1a1a', '#7b4a2b', '#c0392b', '#f4f4f4', '#2c3e50', '#d4a373', '#e76f51']));
      }
    }
    // a bench and a mirror in the middle
    g.fillStyle = '#b07a4c';
    g.fillRect((x0 + x1) / 2 - 40, bot - 26, 80, 10);
    g.fillStyle = 'rgba(200,230,240,0.8)';
    g.fillRect((x0 + x1) / 2 - 14, top + 20, 28, 90);
  },
  sport(g, r, x0, x1, top, bot) {
    // sneaker wall on the left, jerseys on the right, balls on the floor
    const ys = [top + 44, top + 80, top + 116, top + 152];
    shelves(g, x0 + 8, (x0 + x1) / 2 - 50, ys, 'rgba(255,255,255,0.9)');
    for (const y of ys) for (let x = x0 + 14; x < (x0 + x1) / 2 - 80; x += 32) shoe(g, x, y - 12, 26, pick(r, ['#ffffff', '#111111', '#e63946', '#2a9d8f', '#ffd166', '#4361ee']));
    for (let x = (x0 + x1) / 2 + 56; x < x1 - 30; x += 34) {
      tshirt(g, x, top + 36, 30, 60, pick(r, ['#e63946', '#1d3557', '#ffd166', '#2a9d8f', '#111111', '#ffffff']));
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.font = `900 16px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(String(((r() * 30) | 0) + 1), x + 15, top + 72);
    }
    for (let i = 0; i < 4; i++) {
      const bx = (x0 + x1) / 2 + 60 + i * 44;
      g.fillStyle = i % 2 ? '#f77f00' : '#ffffff';
      g.beginPath();
      g.arc(bx, bot - 18, 14, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(bx, bot - 18, 14, 0, Math.PI * 2);
      g.moveTo(bx - 14, bot - 18);
      g.lineTo(bx + 14, bot - 18);
      g.stroke();
    }
  },
  outdoor(g, r, x0, x1, top, bot) {
    // puffer jackets, backpacks, a tent
    for (let x = x0 + 16; x < (x0 + x1) / 2 - 60; x += 36) {
      const c = pick(r, ['#e63946', '#f4a261', '#264653', '#1b1b1b', '#2a9d8f', '#ffd166']);
      tshirt(g, x, top + 34, 32, 74, c);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let k = 1; k < 5; k++) g.fillRect(x + 8, top + 34 + k * 14, 16, 2); // quilting
    }
    g.fillStyle = '#e9a23b';
    g.beginPath();
    g.moveTo((x0 + x1) / 2 + 50, bot - 6);
    g.lineTo((x0 + x1) / 2 + 120, top + 70);
    g.lineTo((x0 + x1) / 2 + 190, bot - 6);
    g.closePath();
    g.fill();
    g.fillStyle = '#3d2b1f';
    g.beginPath();
    g.moveTo((x0 + x1) / 2 + 105, bot - 6);
    g.lineTo((x0 + x1) / 2 + 120, top + 120);
    g.lineTo((x0 + x1) / 2 + 135, bot - 6);
    g.fill();
    for (let i = 0; i < 2; i++) {
      g.fillStyle = pick(r, ['#2a9d8f', '#e63946', '#264653']);
      rrect(g, x1 - 60 + i * 26, bot - 60, 22, 50, 6);
    }
  },
  beauty(g, r, x0, x1, top, bot) {
    // glossy shelves full of bottles and lipsticks, a makeup counter in the middle
    const ys = [top + 50, top + 92, top + 134];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.95)');
    for (const y of ys) {
      for (let x = x0 + 14; x < x1 - 20; x += 14) {
        if (Math.abs(x - (x0 + x1) / 2) < 56) continue;
        const h = 14 + r() * 18;
        g.fillStyle = pick(r, ['#f4a6b8', '#d63384', '#1a1a1a', '#f1c6a8', '#b5179e', '#ffd6a5', '#ffffff', '#c9184a']);
        rrect(g, x, y - h, 9, h, 2);
        g.fillStyle = r() < 0.5 ? '#d4af37' : '#222222';
        g.fillRect(x + 2, y - h - 5, 5, 5);
      }
    }
    g.fillStyle = '#ffffff';
    g.fillRect((x0 + x1) / 2 - 46, bot - 40, 92, 34);
    g.fillStyle = '#111111';
    g.fillRect((x0 + x1) / 2 - 46, bot - 40, 92, 5);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc((x0 + x1) / 2, top + 60, 26, 0, Math.PI * 2); // round mirror with bulbs
    g.fill();
    g.fillStyle = '#ffe9a8';
    for (let k = 0; k < 10; k++) {
      g.beginPath();
      g.arc((x0 + x1) / 2 + Math.cos((k / 10) * Math.PI * 2) * 32, top + 60 + Math.sin((k / 10) * Math.PI * 2) * 32, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  },
  jewelry(g, r, x0, x1, top, bot) {
    // dark velvet displays with gold rings, necklaces and sparkles
    g.fillStyle = 'rgba(25,35,50,0.85)';
    g.fillRect(x0 + 10, top + 10, x1 - x0 - 20, bot - top - 20);
    for (let i = 0; i < 6; i++) {
      const cx = x0 + 40 + i * ((x1 - x0 - 80) / 5);
      if (Math.abs(cx - (x0 + x1) / 2) < 40) continue;
      g.fillStyle = '#f5f0e6';
      g.beginPath(); // neck bust
      g.moveTo(cx - 22, bot - 30);
      g.lineTo(cx - 10, top + 60);
      g.lineTo(cx + 10, top + 60);
      g.lineTo(cx + 22, bot - 30);
      g.fill();
      g.strokeStyle = '#e8c76a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, top + 64, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      g.fillStyle = pick(r, ['#e63946', '#4cc9f0', '#80ed99', '#ffffff']);
      g.beginPath();
      g.arc(cx, top + 81, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    // glass counter with rings
    g.fillStyle = 'rgba(220,240,255,0.5)';
    g.fillRect(x0 + 14, bot - 34, x1 - x0 - 28, 28);
    g.strokeStyle = '#e8c76a';
    g.lineWidth = 2;
    for (let x = x0 + 24; x < x1 - 20; x += 20) {
      g.beginPath();
      g.arc(x, bot - 20, 5, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 18; i++) {
      const sx = x0 + r() * (x1 - x0);
      const sy = top + r() * (bot - top);
      g.fillRect(sx - 4, sy, 9, 1.5); // sparkles
      g.fillRect(sx, sy - 4, 1.5, 9);
    }
  },
  lingerie(g, r, x0, x1, top, bot) {
    g.fillStyle = 'rgba(255,214,224,0.45)';
    g.fillRect(x0 + 10, top + 6, x1 - x0 - 20, bot - top - 12);
    for (let x = x0 + 20; x < x1 - 30; x += 34) {
      if (Math.abs(x - (x0 + x1) / 2) < 70) continue;
      const c = pick(r, ['#d63384', '#ffffff', '#1a1a1a', '#f4a6b8', '#7a2a3d', '#f1c6a8']);
      g.fillStyle = 'rgba(60,60,60,0.7)';
      g.fillRect(x + 12, top + 26, 2, 10);
      dress(g, x, top + 36, 26, 60, c); // nightdresses
      g.fillStyle = pick(r, ['#ffe0e9', '#f8f9fa', '#ffccd5', '#e7c6ff']);
      rrect(g, x + 3, top + 110, 20, 36, 4); // folded socks / tights
    }
    mannequin(g, (x0 + x1) / 2, top + 22, bot - top - 26, '#d63384');
  },
  tech(g, r, x0, x1, top, bot) {
    // a wall of TVs with bright pictures, phones on a counter
    for (let row = 0; row < 2; row++) {
      for (let x = x0 + 16; x < x1 - 70; x += 74) {
        if (Math.abs(x + 32 - (x0 + x1) / 2) < 60) continue;
        const y = top + 16 + row * 62;
        g.fillStyle = '#111111';
        g.fillRect(x, y, 66, 44);
        const gr = g.createLinearGradient(x, y, x + 66, y + 44);
        gr.addColorStop(0, pick(r, ['#4cc9f0', '#f72585', '#80ed99', '#ffd166', '#4361ee']));
        gr.addColorStop(1, pick(r, ['#3a0ca3', '#06d6a0', '#ef476f', '#118ab2']));
        g.fillStyle = gr;
        g.fillRect(x + 3, y + 3, 60, 38);
      }
    }
    g.fillStyle = '#ffffff';
    g.fillRect(x0 + 14, bot - 34, x1 - x0 - 28, 28);
    for (let x = x0 + 26; x < x1 - 26; x += 22) {
      if (Math.abs(x - (x0 + x1) / 2) < 50) continue;
      g.fillStyle = '#1a1a1a';
      rrect(g, x, bot - 52, 12, 22, 2);
      g.fillStyle = pick(r, ['#4cc9f0', '#80ed99', '#ffd166', '#f72585']);
      g.fillRect(x + 1.5, bot - 50, 9, 17);
    }
  },
  toys(g, r, x0, x1, top, bot) {
    const ys = [top + 60, top + 112, top + 164];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.9)');
    for (const y of ys) {
      for (let x = x0 + 16; x < x1 - 30; x += 30) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        const kind = (r() * 3) | 0;
        g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f72585', '#ff9f1c']);
        if (kind === 0) rrect(g, x, y - 34, 22, 34, 3); // toy box
        else if (kind === 1) {
          g.beginPath();
          g.arc(x + 11, y - 12, 12, 0, Math.PI * 2); // ball
          g.fill();
        } else {
          g.fillStyle = '#b07a4c'; // teddy bear
          g.beginPath();
          g.arc(x + 11, y - 12, 11, 0, Math.PI * 2);
          g.arc(x + 11, y - 30, 8, 0, Math.PI * 2);
          g.arc(x + 4, y - 37, 3.5, 0, Math.PI * 2);
          g.arc(x + 18, y - 37, 3.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // balloons over the entrance
    for (let i = 0; i < 5; i++) {
      const bx = (x0 + x1) / 2 - 40 + i * 20;
      g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f72585']);
      g.beginPath();
      g.ellipse(bx, top + 24 + (i % 2) * 8, 9, 11, 0, 0, Math.PI * 2);
      g.fill();
    }
  },
  coffee(g, r, x0, x1, top, bot) {
    // a menu board, a coffee counter with cups, round tables
    g.fillStyle = '#2b2b2b';
    g.fillRect(x0 + 20, top + 14, 150, 70);
    g.fillStyle = '#f4efe6';
    g.font = `700 13px ${SANS}`;
    g.textAlign = 'left';
    ['LATTE', 'CAPPUCCINO', 'FRAPPUCCINO', 'ESPRESSO'].forEach((t, i) => g.fillText(t, x0 + 30, top + 32 + i * 15));
    g.fillStyle = '#7a4b2a';
    g.fillRect(x0 + 14, bot - 46, 200, 40);
    for (let x = x0 + 22; x < x0 + 206; x += 18) {
      g.fillStyle = '#ffffff';
      g.fillRect(x, bot - 62, 11, 16);
      g.fillStyle = '#00704a';
      g.fillRect(x, bot - 56, 11, 4);
    }
    for (let i = 0; i < 3; i++) {
      const tx = (x0 + x1) / 2 + 70 + i * 52;
      g.fillStyle = '#3b2a1e';
      g.fillRect(tx - 2, bot - 40, 4, 34);
      g.beginPath();
      g.ellipse(tx, bot - 42, 18, 5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(tx - 8, bot - 54, 7, 10);
    }
  },
  home(g, r, x0, x1, top, bot) {
    // a sofa, lamps, vases and cushions
    g.fillStyle = '#c9b79c';
    rrect(g, x0 + 24, bot - 60, 150, 50, 8);
    g.fillStyle = '#b3a080';
    rrect(g, x0 + 24, bot - 84, 150, 30, 8);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = pick(r, ['#e9c46a', '#264653', '#e76f51', '#f4f1ea']);
      rrect(g, x0 + 36 + i * 46, bot - 76, 32, 26, 5);
    }
    for (const lx of [(x0 + x1) / 2 + 70, x1 - 50]) {
      g.fillStyle = '#3b3a36';
      g.fillRect(lx - 2, top + 60, 4, bot - top - 66);
      g.fillStyle = '#fff1cf';
      g.beginPath();
      g.moveTo(lx - 22, top + 62);
      g.lineTo(lx - 12, top + 30);
      g.lineTo(lx + 12, top + 30);
      g.lineTo(lx + 22, top + 62);
      g.fill();
    }
    shelves(g, (x0 + x1) / 2 + 100, x1 - 80, [top + 90, top + 130], 'rgba(120,100,80,0.8)');
    for (let x = (x0 + x1) / 2 + 106; x < x1 - 90; x += 18) {
      g.fillStyle = pick(r, ['#f4f1ea', '#d4a373', '#a3b18a', '#6c757d']);
      rrect(g, x, top + 70, 12, 20, 5);
      rrect(g, x, top + 112, 12, 18, 5);
    }
  },
  market(g, r, x0, x1, top, bot) {
    // supermarket aisles full of colorful products, a cart
    const ys = [top + 42, top + 78, top + 114, top + 150];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(140,150,160,0.9)');
    for (const y of ys) {
      for (let x = x0 + 12; x < x1 - 14; x += 11) {
        if (Math.abs(x - (x0 + x1) / 2) < 52) continue;
        g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f4a261', '#ffffff', '#8338ec']);
        const h = 16 + r() * 14;
        g.fillRect(x, y - h, 9, h);
      }
    }
    g.strokeStyle = '#555555';
    g.lineWidth = 3;
    const cx = (x0 + x1) / 2 - 22;
    g.strokeRect(cx, bot - 46, 44, 28);
    g.beginPath();
    g.arc(cx + 8, bot - 10, 5, 0, Math.PI * 2);
    g.arc(cx + 36, bot - 10, 5, 0, Math.PI * 2);
    g.stroke();
  },
};

function shopTexture(s, seed, aniso) {
  return canvasTexture(512, 240, (g, w, h) => {
    const r = rand(seed);
    const top = 66;
    g.fillStyle = s.bg;
    g.fillRect(0, 0, w, h);
    // Satin lettering on a recessed, backlit fascia.
    const steel = g.createLinearGradient(0, 0, 0, top);
    steel.addColorStop(0, '#100b0e88');
    steel.addColorStop(0.25, '#fff3d924');
    steel.addColorStop(0.8, '#221a180a');
    steel.addColorStop(1, '#1c100f6b');
    g.fillStyle = steel;
    g.fillRect(0, 0, w, top);
    g.save();
    g.fillStyle = s.sign;
    g.shadowColor = s.sign;
    g.shadowBlur = 7;
    g.font = (s.font ? '600 45px ' : '800 39px ') + (s.font ?? SANS);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s.name, w / 2, 35, w - 80);
    g.restore();

    const glow = g.createLinearGradient(0, top, 0, h);
    glow.addColorStop(0, '#473934');
    glow.addColorStop(0.16, s.glow);
    glow.addColorStop(0.8, '#dfc7ab');
    glow.addColorStop(1, '#927c72');
    g.fillStyle = glow;
    g.fillRect(0, top, w, h - top);
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#4f392519';
      g.fillRect(x, top, 2, h - top);
    }
    g.save();
    g.shadowColor = '#29131565';
    g.shadowBlur = 4;
    g.shadowOffsetY = 3;
    THEMES[s.theme](g, r, 14, w - 14, top, h - 6);
    g.restore();
    // Pool of light below each spotlight. Baked once, even on mobile.
    for (let x = 32; x < w; x += 64) {
      const beam = g.createRadialGradient(x, top + 8, 1, x, top + 8, 74);
      beam.addColorStop(0, '#ffffedff');
      beam.addColorStop(0.25, '#ffe4a983');
      beam.addColorStop(1, '#ffc86b00');
      g.fillStyle = beam;
      g.fillRect(x - 74, top, 148, h - top);
      g.fillStyle = '#fffefa';
      g.fillRect(x - 6, top + 6, 12, 3);
    }
    const shade = g.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, '#342433af');
    shade.addColorStop(0.18, '#24182200');
    shade.addColorStop(0.49, '#221b2e44');
    shade.addColorStop(0.82, '#24182200');
    shade.addColorStop(1, '#342433af');
    g.fillStyle = shade;
    g.fillRect(0, top, w, h - top);
  }, 1, 1, aniso);
}

// The back wall, illuminated header and both faces of the projecting sign share
// one texture and one draw per tenant. Local +X always points into the gallery.
function shopGeometry() {
  const pos = [], uv = [];
  function panel(x, y, z, dx, dz, height, top, bottom) {
    for (const [u, v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      pos.push(x + u * dx, y + v * height, z + u * dz);
      uv.push(0.01 + u * 0.98, 1 - (v ? top : bottom) / 240);
    }
  }
  panel(-0.88, 0, 6, 0, -12, 3.9, 67, 239);
  panel(0.14, 3.78, 5.79, 0, -11.58, 1.14, 2, 63);
  panel(0.25, 3.55, 4.77, 1.94, 0, 0.56, 2, 63);
  panel(2.19, 3.55, 4.63, -1.94, 0, 0.56, 2, 63);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function shopFrame() {
  const parts = [];
  const box = (x,y,z,dx,dy,dz,color) => parts.push(part(new THREE.BoxGeometry(dx,dy,dz), color,x,y,z));
  // Blackened bronze, satin brass reveals and the blade sign supports.
  box(-0.4, 2.45, 5.9, 1.33, 4.9, 0.2, 0x594139);
  box(-0.4, 4.31, 0, 1.05, 1.22, 11.8, 0x443336);
  box(1.22, 3.83, 4.7, 2.04, 0.64, 0.12, 0x342c30);
  for (const x of [0.42, 2]) box(x, 4.53, 4.7, 0.046, 0.78, 0.046, 0x473731);
  for (const z of [-5.79,-3.6,-1.45,1.45,3.6,5.79]) {
    box(0, 1.87, z, 0.1, 3.74, 0.068, 0x655553);
    box(0.055, 1.87, z, 0.02, 3.74, 0.038, 0xffdfa1);
  }
  for (const side of [-1,1]) {
    box(-0.37, 0.11, 3.62*side, 1, 0.22, 4.36, 0x5d493f);
    box(-0.37, 0.24, 3.62*side, 1, 0.05, 4.36, 0xffe6bf);
    box(-0.25, 1.4, side*0.14, 0.06, 0.91, 0.05, 0xffdb94);
  }
  box(-0.33, 1.8, 0, 0.05, 3.6, 0.05, 0xa59c96);
  box(-0.31, 3.37, 0, 0.07, 0.11, 2.9, 0x645146);
  box(0.03, 3.71, 0, 0.38, 0.12, 11.8, 0xb18757);
  return merged(parts);
}
// A shared alpine campaign on the suspended posters and the freestanding light boxes.
function posterTexture(aniso) {
  return canvasTexture(256, 384, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#14243d');
    sky.addColorStop(0.52, '#457999');
    sky.addColorStop(1, '#f2b492');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcb81';
    g.beginPath();
    g.arc(157, 181, 65, 0, Math.PI * 2);
    g.fill();
    const r = rand(247);
    for (let layer = 0; layer < 4; layer++) {
      g.fillStyle = ['#e7e2db', '#70aec0', '#295371', '#132539'][layer];
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const y = 204 + 30 * layer + Math.sin(x / 47 + layer * 4) * 32 - r() * 12;
        g.lineTo(x, y);
      }
      g.lineTo(w, h);
      g.fill();
    }
    g.textAlign = 'center';
    g.fillStyle = '#fff6e2';
    g.font = 'bold 22px ' + SANS;
    g.fillText('A F I', 128, 46);
    g.font = 'bold 47px ' + SERIF;
    g.fillText('Brașov', 128, 101);
    g.font = 'bold 16px ' + SANS;
    g.fillText('F A S H I O N   W E E K', 128, 351);
    g.strokeStyle = '#fff0d9bb';
    g.lineWidth = 2;
    g.strokeRect(9, 9, w - 18, h - 18);
  }, 1, 1, aniso);
}

function floorTexture(aniso) {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      const r = rand(31);
      for (let y = 0; y < h; y += 64) {
        for (let x = 0; x < w; x += 64) {
          g.fillStyle = ['#efe7da', '#ebe2d3', '#f3ece1', '#e6dccb'][(r() * 4) | 0];
          g.fillRect(x, y, 64, 64);
          // marble veins
          g.strokeStyle = 'rgba(160,140,120,0.18)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x + r() * 64, y);
          g.bezierCurveTo(x + r() * 64, y + 20, x + r() * 64, y + 44, x + r() * 64, y + 64);
          g.stroke();
          g.fillStyle = 'rgba(120,105,90,0.35)';
          g.fillRect(x, y, 64, 1);
          g.fillRect(x, y, 1, 64);
        }
      }
    },
    8,
    12,
    aniso,
  );
}

export class AfiScenery extends Scenery {
  constructor(ctx) {
    super(ctx);
    this.env = {
      fog: FOG,
      fogNear: this.mobile ? 36 : 46,
      fogFar: this.mobile ? 140 : 175,
      sky: null, // indoor
      clouds: false,
      sunGlow: false,
      hemi: { sky: 0xfff7ec, ground: 0xc9b8a2, intensity: 1.75 },
      sun: { color: 0xfff6e6, intensity: 1.25, offset: [-4, 24, 3] },
      exposure: 1.0,
      marks: { color: 0xb9a68e, opacity: 0.45 },
      weather: 'none',
      confetti: [0xff4fa3, 0x5ad1ff, 0xffd166, 0xffffff, 0x9b5de5],
    };
    // v3: polished marble: the skylight and its beams are reflected as light streaks at grazing angles
    const floor = glossPatch(new THREE.MeshPhongMaterial({ map: floorTexture(this.aniso), specular: 0x6a5a48, shininess: 70 }), { ceilY: CEIL + 0.45, halfW: TRACK_HALF + 1.5 });
    this.ground(floor, null, { width: 40 });
    // A slim brass border paired with a charcoal inlay along each edge of the run.
    const inset = [];
    for (const side of [-1, 1]) {
      for (const [offset, width, color] of [[0, 0.1, 0x705952], [0.12, 0.04, 0xd49d61]]) {
        inset.push(part(new THREE.PlaneGeometry(width, 256).rotateX(-Math.PI / 2),
          color, side * (TRACK_HALF + offset), 0.012, -104));
      }
    }
    this.group.add(new THREE.Mesh(merged(inset), lambertVC()));
    this._shops();
    this._levels();
    this._ceiling();
    this._furniture();
  }

  _shops() {
    const span = SHOP_W * 22;
    const by = SHOPS.map(() => []);
    for (const side of [-1, 1]) {
      for (let lvl = 0; lvl < 3; lvl++) {
        const front = TRACK_HALF + 5 + lvl * 0.9;
        for (let i = 0; i < 22; i++) {
          const k = (i * 7 + lvl * 5 + (side > 0 ? 11 : 0)) % SHOPS.length; // 7 is coprime with 24: every row shows all the shops
          by[k].push({ o: i * SHOP_W + (side > 0 ? 5 : 0), x: side * front, y: lvl * LEVEL_H, rot: side < 0 ? 0 : Math.PI });
        }
      }
    }
    const geo = shopGeometry();
    SHOPS.forEach((s, k) => {
      const map = shopTexture(s, k + 9, this.aniso);
      this.recycler(geo, new THREE.MeshBasicMaterial({ map }), by[k], span, 30);
    });
    const all = by.flat();
    this.recycler(shopFrame(), lambertVC(), all, span, 30);
    // Close the gap above the last row where there is no balcony overhead.
    const upper = all.filter(it => it.y === 2 * LEVEL_H);
    this.recycler(new THREE.BoxGeometry(2.6, 2, SHOP_W).translate(1.05, 5.9, 0),
      new THREE.MeshLambertMaterial({ color: 0xe7d6bc }), upper, span, 30);
    const glass = canvasTexture(256, 128, (g, w, h) => {
      const reflection = g.createLinearGradient(0, 0, w, 80);
      for (const [stop, alpha] of [[0,0.2],[0.2,0.09],[0.23,0.45],[0.3,0.18],[0.6,0.04],[0.8,0.28],[1,0.06]]) {
        reflection.addColorStop(stop, 'rgba(217,243,255,' + alpha + ')');
      }
      g.fillStyle = reflection;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff88';
      g.fillRect(0, 20, w, 2);
      for (let x = 4; x < w; x += 16) g.fillRect(x, 15, 5, 2);
    }, 1, 1, this.aniso);
    this.recycler(new THREE.PlaneGeometry(11.57, 3.63).rotateY(Math.PI / 2).translate(0, 1.83, 0),
      new THREE.MeshBasicMaterial({ map: glass, transparent: true, depthWrite: false }), all, span, 30);
    // Warm cove lighting and strips reflected in the brass trim.
    const light = new THREE.Color(0xffdfaa).multiplyScalar(2.4);
    const leds = merged([
      part(new THREE.BoxGeometry(0.055, 0.045, 11.8), light, 0.23, 3.72),
      part(new THREE.BoxGeometry(0.08, 0.035, 12), light, 1.23, 4.84),
      part(new THREE.BoxGeometry(0.08, 0.035, 12), light, 2.26, 4.84),
    ]);
    this.recycler(leds, new THREE.MeshBasicMaterial({ vertexColors: true }), all, span, 30);
    const pil = all.map(it => ({ ...it, o: it.o + SHOP_W / 2 }));
    this.recycler(merged([
      part(new THREE.BoxGeometry(0.52, LEVEL_H, 0.4), 0xede0cb, 0, LEVEL_H / 2),
      part(new THREE.BoxGeometry(0.035, LEVEL_H, 0.15), 0xb48a5c, 0.27, LEVEL_H / 2),
    ]), lambertVC(), pil, span, 30);
  }
  _levels() {
    const span = 24 * 11;
    const slabs = [];
    const glass = [];
    const rails = [];
    for (const side of [-1, 1]) {
      for (let lvl = 1; lvl < 3; lvl++) {
        const edge = TRACK_HALF + 2.6 + lvl * 0.5;
        for (let i = 0; i < 11; i++) {
          const o = i * 24;
          slabs.push({ o, x: side * (edge + 4), y: lvl * LEVEL_H - 0.35 });
          glass.push({ o, x: side * (edge + 0.1), y: lvl * LEVEL_H });
          rails.push({ o, x: side * (edge + 0.1), y: lvl * LEVEL_H + 1.1 });
        }
      }
    }
    this.recycler(new THREE.BoxGeometry(8, 0.7, 24.02), new THREE.MeshLambertMaterial({ color: 0xfbf8f3 }), slabs, span, 30, { cast: true });
    this.recycler(
      new THREE.BoxGeometry(0.06, 1.1, 24).translate(0, 0.55, 0),
      new THREE.MeshPhongMaterial({ color: 0xbfe3ea, transparent: true, opacity: 0.32, shininess: 90, specular: 0xffffff, depthWrite: false }),
      glass,
      span,
      30,
    );
    this.recycler(new THREE.BoxGeometry(0.12, 0.08, 24), new THREE.MeshLambertMaterial({ color: 0xb8bcc2 }), rails, span, 30);
    // Wood-lined footbridges, with a glazed railing and warm light below.
    const bridges = [31, 98, 167, 229].map((o, i) => ({
      o, x: 0, y: LEVEL_H * (1 + i % 2) - 0.35,
    }));
    const width = (TRACK_HALF + 3.65) * 2;
    const beam = [
      part(new THREE.BoxGeometry(width, 0.56, 4), 0xf6f2ea),
      part(new THREE.BoxGeometry(width, 0.11, 4), 0x653d2c, 0, -0.33),
    ];
    for (const z of [-1.94, 1.94]) {
      beam.push(part(new THREE.BoxGeometry(width, 0.09, 0.11), 0x715249, 0, 1.35, z));
      for (let i = -4; i <= 4; i++) {
        beam.push(part(new THREE.BoxGeometry(0.055, 1.1, 0.055), 0x775946, i * width / 9, 0.8, z));
      }
    }
    for (let z = -1.75; z <= 1.75; z += 0.5) {
      beam.push(part(new THREE.BoxGeometry(width, 0.035, 0.39), 0xb57541, 0, -0.4, z));
    }
    this.recycler(merged(beam), lambertVC(), bridges, span, 30, { cast: true });
    this.recycler(new THREE.BoxGeometry(width, 1.05, 0.03).translate(0, 0.8, 1.94),
      new THREE.MeshPhongMaterial({ color: 0x96cedf, opacity: 0.44, transparent: true, depthWrite: false }),
      bridges, span, 30);
    this.recycler(new THREE.BoxGeometry(width, 0.04, 0.06).translate(0, -0.26, 2.01),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffdfaa).multiplyScalar(2.2) }),
      bridges, span, 30);
    // round white columns
    const cols = [];
    for (const side of [-1, 1]) for (let i = 0; i < 11; i++) cols.push({ o: i * 24 + 12, x: side * (TRACK_HALF + 2.2) });
    this.recycler(new THREE.CylinderGeometry(0.45, 0.45, CEIL, 14).translate(0, CEIL / 2, 0), new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 40 }), cols, span, 30, { cast: true });
  }

  _ceiling() {
    const span = 6 * 44;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(60, 400).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xf4efe7 }));
    ceil.position.set(0, CEIL + 0.5, -150);
    this.group.add(ceil);
    // skylight: bright glass panels between steel beams
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_HALF * 2 + 3, 400).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdff3ff).multiplyScalar(2.6) })); // HDR: the bloom pass makes it glow
    sky.position.set(0, CEIL + 0.45, -150);
    this.group.add(sky);
    const beams = [];
    for (let i = 0; i < 44; i++) beams.push({ o: i * 6, x: 0, y: CEIL });
    this.recycler(new THREE.BoxGeometry(TRACK_HALF * 2 + 4, 0.35, 0.25), new THREE.MeshLambertMaterial({ color: 0x9aa3ad }), beams, span, 30);
    // The light boxes sit outside the lanes, between the planters and benches.
    const stands = [];
    const prints = [];
    for (let i = 0; i < 11; i++) {
      const side = i % 2 ? 1 : -1;
      const stand = { o: i * 24 + (side < 0 ? 10 : 21), x: side * (TRACK_HALF + 1.25), rot: -side * 0.25 };
      stands.push(stand);
      prints.push({ ...stand, y: 1.48 });
      prints.push({ o: i * 24 + 7, x: -side * (TRACK_HALF - 0.5), y: 9.05, s: 2 });
    }
    this.recycler(merged([
      part(new THREE.BoxGeometry(1.68, 0.2, 0.71), 0x4a3731, 0, 0.1),
      part(new THREE.BoxGeometry(1.52, 2.38, 0.22), 0x2a2330, 0, 1.48),
      part(new THREE.BoxGeometry(1.54, 0.08, 0.24), 0xf0cd91, 0, 0.26),
    ]), lambertVC(), stands, span, 30);
    this.recycler(new THREE.PlaneGeometry(1.39, 2.12).translate(0, 0, 0.12),
      new THREE.MeshBasicMaterial({ map: posterTexture(this.aniso) }), prints, span, 30);
    const supports = prints.filter(p => p.s);
    this.recycler(merged([
      part(new THREE.BoxGeometry(1.42, 0.06, 0.07), 0x665045, 0, 1.08, 0.1),
      part(new THREE.BoxGeometry(0.02, 3.4, 0.02), 0x40393e, -0.57, 2.8, 0.1),
      part(new THREE.BoxGeometry(0.02, 3.4, 0.02), 0x40393e, 0.57, 2.8, 0.1),
    ]), lambertVC(), supports, span, 30);
  }

  _furniture() {
    const r = rand(34);
    // big planters with palms and benches along the edges
    const palms = [];
    const benches = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        palms.push({ o: i * 24 + 4 + (side > 0 ? 8 : 0), x: side * (TRACK_HALF + 1.2), s: 0.85 + r() * 0.2, rot: r() * 6 });
        benches.push({ o: i * 24 + (side > 0 ? 5 : 18), x: side * (TRACK_HALF + 1.0), rot: side < 0 ? 0 : Math.PI });
      }
    }
    const palm = [part(new THREE.CylinderGeometry(0.7, 0.55, 0.9, 10), 0xd9d2c6, 0, 0.45, 0), part(new THREE.CylinderGeometry(0.1, 0.14, 2.2, 6), 0x7a5a3a, 0, 2.0, 0)];
    for (let k = 0; k < 7; k++) {
      const leaf = new THREE.ConeGeometry(0.25, 1.9, 4);
      leaf.rotateZ(Math.PI / 2 - 0.5);
      leaf.translate(0.95, 0, 0);
      leaf.rotateY((k / 7) * Math.PI * 2);
      palm.push(part(leaf, k % 2 ? 0x3e8a3c : 0x4e9e44, 0, 3.0, 0));
    }
    this.recycler(merged(palm), lambertVC(), palms, 264, 30, { cast: true });
    const bench = merged([
      part(new THREE.BoxGeometry(0.8, 0.45, 2.4), 0xb07a4c, 0, 0.42, 0),
      part(new THREE.BoxGeometry(0.7, 0.2, 2.2), 0x8b8f96, 0, 0.1, 0),
    ]);
    this.recycler(bench, lambertVC(), benches, 264, 30, { cast: true });
  }
}
