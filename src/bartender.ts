// Position behind the counter, in source-image (1050x630) coordinates: just
// above the counter's front edge (y:190) and centered along its horizontal
// span (x:40-517), so he reads as standing at the bar facing the floor.
const FEET_X = 270;
const FEET_Y = 175;

const DISPLAY_HEIGHT_RATIO = 0.14;

const IDLE_BOB_HEIGHT = 6;
const IDLE_BOB_DURATION_MS = 300;
const IDLE_BOB_MIN_DELAY_MS = 3000;
const IDLE_BOB_MAX_DELAY_MS = 7000;

// Occasional step to one side behind the bar, then a pause before the next one.
const SWAY_DISTANCE_PX = 50;
const SWAY_DURATION_MS = 900;
const SWAY_MIN_PAUSE_MS = 3500;
const SWAY_MAX_PAUSE_MS = 8000;

const WAVE_AMPLITUDE_RAD = 0.12;
const WAVE_SPEED = 0.006; // radians per ms

export class Bartender {
  private idleImage = new Image();
  private happyImage = new Image();
  private idleLoaded = false;
  private happyLoaded = false;
  private happy = false;
  private elapsedMs = 0;
  private nextBobAt = randomDelay(IDLE_BOB_MIN_DELAY_MS, IDLE_BOB_MAX_DELAY_MS);
  private bobStartAt: number | null = null;

  private swayFrom = 0;
  private swayTo = 0;
  private swayStartAt = 0;
  private nextSwayAt = randomDelay(SWAY_MIN_PAUSE_MS, SWAY_MAX_PAUSE_MS);
  private swayDirection: 1 | -1 = 1;
  private swayOffset = 0;

  constructor() {
    this.idleImage.onload = () => {
      this.idleLoaded = true;
    };
    this.idleImage.src = "/bartender.png";

    this.happyImage.onload = () => {
      this.happyLoaded = true;
    };
    this.happyImage.src = "/extrahappy_bartender.png";
  }

  setHappy(happy: boolean): void {
    this.happy = happy;
  }

  isHappy(): boolean {
    return this.happy;
  }

  update(dtMs: number): void {
    this.elapsedMs += dtMs;

    if (this.bobStartAt === null && this.elapsedMs > this.nextBobAt) {
      this.bobStartAt = this.elapsedMs;
    } else if (this.bobStartAt !== null && this.elapsedMs - this.bobStartAt > IDLE_BOB_DURATION_MS) {
      this.bobStartAt = null;
      this.nextBobAt = this.elapsedMs + randomDelay(IDLE_BOB_MIN_DELAY_MS, IDLE_BOB_MAX_DELAY_MS);
    }

    if (this.elapsedMs > this.nextSwayAt) {
      this.swayFrom = this.swayOffset;
      this.swayDirection *= -1;
      this.swayTo = this.swayDirection * SWAY_DISTANCE_PX;
      this.swayStartAt = this.elapsedMs;
      this.nextSwayAt = this.elapsedMs + SWAY_DURATION_MS + randomDelay(SWAY_MIN_PAUSE_MS, SWAY_MAX_PAUSE_MS);
    }

    const swayT = Math.min((this.elapsedMs - this.swayStartAt) / SWAY_DURATION_MS, 1);
    const eased = (1 - Math.cos(swayT * Math.PI)) / 2;
    this.swayOffset = this.swayFrom + (this.swayTo - this.swayFrom) * eased;
  }

  draw(ctx: CanvasRenderingContext2D, backgroundScale: number, canvasHeight: number): void {
    const image = this.happy ? this.happyImage : this.idleImage;
    const loaded = this.happy ? this.happyLoaded : this.idleLoaded;
    if (!loaded) return;

    const feetX = FEET_X * backgroundScale;
    const feetY = FEET_Y * backgroundScale;
    const displayHeight = canvasHeight * DISPLAY_HEIGHT_RATIO;
    const displayWidth = displayHeight * (image.naturalWidth / image.naturalHeight);

    let bobOffset = 0;
    if (!this.happy && this.bobStartAt !== null) {
      const t = Math.min((this.elapsedMs - this.bobStartAt) / IDLE_BOB_DURATION_MS, 1);
      bobOffset = -Math.sin(t * Math.PI) * IDLE_BOB_HEIGHT;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(feetX + this.swayOffset, feetY + bobOffset);

    if (this.happy) {
      ctx.rotate(Math.sin(this.elapsedMs * WAVE_SPEED) * WAVE_AMPLITUDE_RAD);
    }

    ctx.drawImage(image, -displayWidth / 2, -displayHeight, displayWidth, displayHeight);
    ctx.restore();
  }
}

function randomDelay(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
