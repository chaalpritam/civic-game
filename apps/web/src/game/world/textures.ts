import { BoxGeometry, CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/**
 * Procedural textures drawn on canvases, so the prototype ships with no image
 * assets. Each is created once, on the client, the first time it is used.
 */

const cache = new Map<string, Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

/** One window bay: 3 m wide, 3.2 m (one floor) tall. Tinted by the wall colour. */
export function windowTexture() {
  return canvasTexture("window", 128, 128, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 128, 128);
    // Floor slab band.
    g.fillStyle = "#dedad3";
    g.fillRect(0, 120, 128, 8);
    // Sunshade ledge (common on Chennai buildings).
    g.fillStyle = "#c9c4bb";
    g.fillRect(24, 22, 80, 6);
    // Frame and glass.
    g.fillStyle = "#e9e6e0";
    g.fillRect(30, 30, 68, 64);
    const grad = g.createLinearGradient(0, 34, 0, 90);
    grad.addColorStop(0, "#3b5266");
    grad.addColorStop(1, "#24313d");
    g.fillStyle = grad;
    g.fillRect(34, 34, 60, 56);
    // Grille.
    g.strokeStyle = "rgba(230,230,230,0.55)";
    g.lineWidth = 2;
    for (let x = 44; x < 94; x += 10) {
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x, 90);
      g.stroke();
    }
    g.fillStyle = "#d0cbc2";
    g.fillRect(28, 94, 72, 5);
  });
}

/** Footpath paver tiles, 1 m per tile. */
export function paverTexture() {
  return canvasTexture("paver", 64, 64, (g) => {
    g.fillStyle = "#cfc6b6";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#c2b8a6";
    g.fillRect(0, 0, 32, 32);
    g.fillRect(32, 32, 32, 32);
    g.strokeStyle = "#a99f8e";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 62, 62);
  });
}

/** Asphalt with subtle grain. */
export function asphaltTexture() {
  return canvasTexture("asphalt", 256, 256, (g) => {
    g.fillStyle = "#56595e";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = 70 + Math.floor(Math.random() * 40);
      g.fillStyle = `rgba(${v},${v},${v + 4},0.35)`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  });
}

/** Grass with a little variation. */
export function grassTexture() {
  return canvasTexture("grass", 128, 128, (g) => {
    g.fillStyle = "#6fa04a";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.5 ? "rgba(90,140,55,0.6)" : "rgba(130,175,80,0.5)";
      g.fillRect(Math.random() * 128, Math.random() * 128, 2, 3);
    }
  });
}

/** Red and white "kavi" stripes painted on temple compound walls. */
export function templeStripeTexture() {
  return canvasTexture("kavi", 64, 16, (g) => {
    g.fillStyle = "#f6f1e6";
    g.fillRect(0, 0, 64, 16);
    g.fillStyle = "#b5352b";
    g.fillRect(0, 0, 32, 16);
  });
}

export function noticeBoardTexture() {
  return canvasTexture("notice", 512, 300, (g) => {
    g.fillStyle = "#1f4d3a";
    g.fillRect(0, 0, 512, 300);
    g.strokeStyle = "#c79a52";
    g.lineWidth = 14;
    g.strokeRect(7, 7, 498, 286);
    g.fillStyle = "#f6e7b4";
    g.font = "bold 40px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("NOTICE BOARD", 256, 62);
    g.font = "22px system-ui, sans-serif";
    g.fillText("Thiru Nagar Residents' Welfare Association", 256, 94);
    const papers: [number, number, number, string][] = [
      [40, 120, -0.05, "#fffaf0"],
      [190, 115, 0.04, "#ffe08a"],
      [340, 125, -0.03, "#bde0fe"],
    ];
    for (const [x, y, r, c] of papers) {
      g.save();
      g.translate(x + 65, y + 75);
      g.rotate(r);
      g.fillStyle = c;
      g.fillRect(-65, -75, 130, 150);
      g.fillStyle = "rgba(0,0,0,0.35)";
      for (let l = 0; l < 7; l++) g.fillRect(-50, -50 + l * 17, l === 0 ? 70 : 100 - (l % 3) * 12, 5);
      g.fillStyle = "#d62828";
      g.beginPath();
      g.arc(0, -66, 6, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

/**
 * A box whose UVs are in world units divided by the tile size, so a repeating
 * texture keeps the same scale on boxes of any size. Top and bottom faces keep
 * 0–1 UVs (they use an untextured material).
 */
export function tiledBox(w: number, h: number, d: number, tileW: number, tileH: number) {
  const geo = new BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // Face order: +x, -x, +y, -y, +z, -z; four vertices each.
  const faceWidth = [d, d, w, w, w, w];
  for (let face = 0; face < 6; face++) {
    if (face === 2 || face === 3) continue;
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v;
      uv.setXY(i, (uv.getX(i) * faceWidth[face]) / tileW, (uv.getY(i) * h) / tileH);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/** Front label for a sorting-station bin: WET (green) or DRY (blue). */
export function binLabelTexture(kind: "wet" | "dry") {
  return canvasTexture(`bin-${kind}`, 128, 160, (g) => {
    const base = kind === "wet" ? "#2f9e44" : "#1c7ed6";
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 160);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(64, 62, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = base;
    if (kind === "wet") {
      // Leaf.
      g.beginPath();
      g.ellipse(64, 62, 13, 24, 0.6, 0, Math.PI * 2);
      g.fill();
    } else {
      // Bottle.
      g.fillRect(55, 50, 18, 32);
      g.fillRect(60, 40, 8, 12);
    }
    g.fillStyle = "#ffffff";
    g.font = "bold 30px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(kind === "wet" ? "WET" : "DRY", 64, 132);
  });
}

export function stationSignTexture() {
  return canvasTexture("station-sign", 256, 192, (g) => {
    g.fillStyle = "#fff8e7";
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = "#1f4d3a";
    g.fillRect(0, 0, 256, 44);
    g.fillStyle = "#ffffff";
    g.font = "bold 24px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("SORT YOUR WASTE", 128, 31);
    g.font = "bold 20px system-ui, sans-serif";
    g.fillStyle = "#2f9e44";
    g.fillText("WET → GREEN", 128, 86);
    g.font = "15px system-ui, sans-serif";
    g.fillText("food, peels, leaves, shells", 128, 106);
    g.font = "bold 20px system-ui, sans-serif";
    g.fillStyle = "#1c7ed6";
    g.fillText("DRY → BLUE", 128, 144);
    g.font = "15px system-ui, sans-serif";
    g.fillText("plastic, paper, cans", 128, 164);
  });
}

/** Rice-flour kolam drawn on a transparent canvas, for the clean street's footpath. */
export function kolamTexture() {
  return canvasTexture("kolam", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "#ffffff";
    g.fillStyle = "#ffffff";
    g.lineWidth = 4;
    g.lineCap = "round";
    const c = 128;
    // Pulli (dot grid) in a diamond.
    const step = 26;
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(i) + Math.abs(j) > 3) continue;
        g.beginPath();
        g.arc(c + i * step, c + j * step, 3.5, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(c + i * step, c + j * step, 11, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Outer diamond and petals.
    g.beginPath();
    g.moveTo(c, c - 4.4 * step);
    g.lineTo(c + 4.4 * step, c);
    g.lineTo(c, c + 4.4 * step);
    g.lineTo(c - 4.4 * step, c);
    g.closePath();
    g.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      g.beginPath();
      g.ellipse(c + Math.cos(a) * 92, c + Math.sin(a) * 92, 16, 7, a, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

/** A player's name on a rounded dark pill, for the tag above their head. Not cached: one per player. */
export function nameTagTexture(name: string, highlight = false): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "700 54px system-ui, sans-serif";
  const w = Math.min(500, ctx.measureText(name).width + 64);
  const x = (512 - w) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath();
  ctx.roundRect(x, 24, w, 80, 40);
  ctx.fill();
  if (highlight) {
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 256, 66, 460);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Name board for a neighbourhood gateway arch: Tamil-temple maroon with a gold border. Cached per text. */
export function gatewayTexture(title: string, subtitle: string): Texture {
  return canvasTexture(`gateway:${title}:${subtitle}`, 1024, 256, (ctx) => {
    ctx.fillStyle = "#7b1f1f";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.fillStyle = "#fff4d6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 96px system-ui, sans-serif";
    ctx.fillText(title, 512, 112, 940);
    ctx.font = "600 38px system-ui, sans-serif";
    ctx.fillStyle = "#f2c14e";
    ctx.fillText(subtitle, 512, 196, 940);
  });
}

/** A blue-and-white route sign (bus stops). Cached per text. */
export function signTexture(text: string): Texture {
  return canvasTexture(`sign:${text}`, 512, 160, (ctx) => {
    ctx.fillStyle = "#0d47a1";
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 54px system-ui, sans-serif";
    ctx.fillText(text, 256, 82, 470);
  });
}
