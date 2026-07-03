// Position behind the counter, in source-image (1050x630) coordinates: just
// above the counter's front edge (y:190) and centered along its horizontal
// span (x:40-517), so he reads as standing at the bar facing the floor.
const FEET_X = 270;
const FEET_Y = 175;

const DISPLAY_HEIGHT_RATIO = 0.22;

const IDLE_BOB_HEIGHT = 6;
const IDLE_BOB_DURATION_MS = 300;
const IDLE_BOB_MIN_DELAY_MS = 3000;
const IDLE_BOB_MAX_DELAY_MS = 7000;

const WAVE_AMPLITUDE_RAD = 0.12;
const WAVE_SPEED = 0.006; // radians per ms

export class Bartender {
  private idleImage = new Image();
  private happyImage = new Image();
  private idleLoaded = false;
  private happyLoaded = false;
  private happy = false;
  private elapsedMs = 0;
  private nextBobAt = randomBobDelay();
  private bobStartAt: number | null = null;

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
      this.nextBobAt = this.elapsedMs + randomBobDelay();
    }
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
    ctx.translate(feetX, feetY + bobOffset);

    if (this.happy) {
      ctx.rotate(Math.sin(this.elapsedMs * WAVE_SPEED) * WAVE_AMPLITUDE_RAD);
    }

    ctx.drawImage(image, -displayWidth / 2, -displayHeight, displayWidth, displayHeight);
    ctx.restore();
  }
}

function randomBobDelay(): number {
  return IDLE_BOB_MIN_DELAY_MS + Math.random() * (IDLE_BOB_MAX_DELAY_MS - IDLE_BOB_MIN_DELAY_MS);
}
