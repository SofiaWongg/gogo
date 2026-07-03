export interface EffectsToggles {
  lasers: boolean;
  disco: boolean;
}

const LASER_COLORS = ["#ff3b5c", "#33e6ff", "#c04dff", "#ffe93b"];

const DISCO_SPARKLE_FRAME_MS = 150;
const DISCO_SPARKLE_FRAMES = 6;
const DISCO_BALL_SIZE_RATIO = 0.22;
const DISCO_BALL_X_RATIO = 0.5;
const DISCO_BALL_Y_RATIO = 0.16;

const FLOOR_SPARKLE_COUNT = 45;
// Floor sparkles are only placed in this vertical band (ratio of canvas
// height) so they land on the dance floor rather than on the ceiling/bar.
const FLOOR_MIN_Y_RATIO = 0.35;
const FLOOR_MAX_Y_RATIO = 0.97;

// Dot size is a ratio of canvas width so sparkles scale with the ball; based
// on disco.png's own dots, which are ~2.4% of that image's width.
const FLOOR_SPARKLE_SIZE_RATIO = 0.009;

// Colors sampled directly from disco.png's sparkle dots.
const SPARKLE_COLORS = {
  bright: "rgba(250, 239, 253, 0.95)",
  light: "rgba(238, 208, 253, 0.9)",
  periwinkle: "rgba(178, 147, 251, 0.75)",
};

interface FloorSparkle {
  baseXRatio: number;
  baseYRatio: number;
  phase: number;
  sizeMultiplier: number;
  colorSet: [string, string];
}

// Scattered light points across the whole dance floor; `draw` jitters each
// one's position and on/off state across 6 discrete frames per cycle to read
// as the reflections cast by a spinning mirror ball, while keeping the
// pixel-art, non-interpolated look of the rest of the sprites.
const FLOOR_SPARKLES: FloorSparkle[] = buildFloorSparkles();

function buildFloorSparkles(): FloorSparkle[] {
  const dots: FloorSparkle[] = [];
  for (let i = 0; i < FLOOR_SPARKLE_COUNT; i++) {
    const baseXRatio = (i * 0.6180339887) % 1;
    const baseYRatio = FLOOR_MIN_Y_RATIO + (((i * 0.7548776662) % 1) * (FLOOR_MAX_Y_RATIO - FLOOR_MIN_Y_RATIO));
    const phase = (i * 37) % 100;
    const sizeMultiplier = 1 + (i % 3) * 0.5;
    const colorSet: [string, string] =
      i % 3 === 0 ? [SPARKLE_COLORS.bright, SPARKLE_COLORS.periwinkle] : [SPARKLE_COLORS.light, SPARKLE_COLORS.periwinkle];
    dots.push({ baseXRatio, baseYRatio, phase, sizeMultiplier, colorSet });
  }
  return dots;
}

export class DanceFloorEffects {
  private elapsedMs = 0;
  private discoImage: HTMLImageElement;
  private discoImageLoaded = false;

  constructor() {
    this.discoImage = new Image();
    this.discoImage.onload = () => {
      this.discoImageLoaded = true;
    };
    this.discoImage.src = "/disco.png";
  }

  update(dtMs: number): void {
    this.elapsedMs += dtMs;
  }

  draw(ctx: CanvasRenderingContext2D, toggles: EffectsToggles, canvasWidth: number, canvasHeight: number): void {
    if (toggles.disco) {
      this.drawDisco(ctx, canvasWidth, canvasHeight);
    }
    if (toggles.lasers) {
      this.drawLasers(ctx, canvasWidth, canvasHeight);
    }
  }

  private drawDisco(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number): void {
    const centerX = canvasWidth * DISCO_BALL_X_RATIO;
    const centerY = canvasHeight * DISCO_BALL_Y_RATIO;
    const drawWidth = canvasWidth * DISCO_BALL_SIZE_RATIO;

    if (this.discoImageLoaded) {
      // Preserve disco.png's native aspect ratio so the ball renders as a
      // circle instead of being stretched into an oval.
      const drawHeight = drawWidth * (this.discoImage.naturalHeight / this.discoImage.naturalWidth);
      ctx.drawImage(this.discoImage, centerX - drawWidth / 2, centerY - drawHeight / 2, drawWidth, drawHeight);
    }

    const frame = Math.floor(this.elapsedMs / DISCO_SPARKLE_FRAME_MS) % DISCO_SPARKLE_FRAMES;
    const dotSize = Math.max(2, Math.round(canvasWidth * FLOOR_SPARKLE_SIZE_RATIO));

    for (const dot of FLOOR_SPARKLES) {
      const jitterX = Math.sin(frame * 1.7 + dot.phase) * canvasWidth * 0.015;
      const jitterY = Math.cos(frame * 2.3 + dot.phase) * canvasHeight * 0.01;
      const x = dot.baseXRatio * canvasWidth + jitterX;
      const y = dot.baseYRatio * canvasHeight + jitterY;
      const lit = (frame + Math.floor(dot.phase)) % 2 === 0;
      const size = Math.round(dotSize * dot.sizeMultiplier);

      ctx.fillStyle = lit ? dot.colorSet[0] : dot.colorSet[1];
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
  }

  private drawLasers(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number): void {
    const originX = canvasWidth / 2;
    const originY = 16;
    const length = canvasHeight * 1.3;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 3;

    LASER_COLORS.forEach((color, index) => {
      const speed = 0.0009 + index * 0.00025;
      const phase = index * 1.3;
      const sweep = Math.sin(this.elapsedMs * speed + phase);
      const angle = sweep * 0.9 + (index - (LASER_COLORS.length - 1) / 2) * 0.25;

      const endX = originX + Math.sin(angle) * length;
      const endY = originY + Math.cos(angle) * length;

      const gradient = ctx.createLinearGradient(originX, originY, endX, endY);
      gradient.addColorStop(0, `${color}cc`);
      gradient.addColorStop(1, `${color}00`);

      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    });

    ctx.restore();
  }
}
