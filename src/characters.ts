export type HairStyle = "short" | "long" | "afro" | "bald" | "ponytail";

export interface CharacterConfig {
  name: string;
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
  shirtColor: string;
  pantsColor?: string;
  shoeColor?: string;
  glasses?: boolean;
  facialHair?: boolean;
}

export const CHARACTER_WIDTH = 32;
export const CHARACTER_HEIGHT = 48;

const DEFAULT_PANTS = "#3b4a63";
const DEFAULT_SHOES = "#2b241d";

interface DancePose {
  raisedArm: "none" | "left" | "right";
  legsSpread: boolean;
  bounce: number;
  legOffset?: number;
  sway?: number;
}

const DANCE_FRAMES: DancePose[] = [
  { raisedArm: "none", legsSpread: false, bounce: 0 },
  { raisedArm: "left", legsSpread: true, bounce: -2 },
  { raisedArm: "none", legsSpread: false, bounce: 0 },
  { raisedArm: "right", legsSpread: true, bounce: -2 },
];

// Simple 2-frame walk cycle: legs alternate forward/back with a slight bob.
const WALK_FRAMES: DancePose[] = [
  { raisedArm: "none", legsSpread: false, bounce: -1, legOffset: 2 },
  { raisedArm: "none", legsSpread: false, bounce: 0, legOffset: -2 },
];

// A subtle in-place shuffle: small side-to-side sway, feet barely lifting.
const SHUFFLE_FRAMES: DancePose[] = [
  { raisedArm: "none", legsSpread: false, bounce: 0, legOffset: 1, sway: -1 },
  { raisedArm: "none", legsSpread: false, bounce: -1, legOffset: -1, sway: 1 },
];

// Slouched, mostly still — the tear drop (drawn in drawFace) does the animating.
const CRY_FRAMES: DancePose[] = [
  { raisedArm: "none", legsSpread: false, bounce: 1 },
  { raisedArm: "none", legsSpread: false, bounce: 1 },
];

const STILL_POSE: DancePose = { raisedArm: "none", legsSpread: false, bounce: 0 };

export type CharacterMode = "dance" | "walk" | "shuffle" | "cry";

const FRAMES_BY_MODE: Record<CharacterMode, DancePose[]> = {
  dance: DANCE_FRAMES,
  walk: WALK_FRAMES,
  shuffle: SHUFFLE_FRAMES,
  cry: CRY_FRAMES,
};

/**
 * Pass a `frame` to animate a loop (dance/walk/shuffle/cry); omit it (or use
 * `frame = 0`) for the character's normal standing pose. Callers typically
 * drive `frame` from a setInterval/requestAnimationFrame tick, e.g.
 * `drawCharacter(ctx, config, tick, "shuffle")`.
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  frame?: number,
  mode: CharacterMode = "dance",
): void {
  const frames = FRAMES_BY_MODE[mode];
  const pose = frame === undefined ? STILL_POSE : frames[((frame % frames.length) + frames.length) % frames.length];

  ctx.clearRect(0, 0, CHARACTER_WIDTH, CHARACTER_HEIGHT);
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.translate(pose.sway ?? 0, pose.bounce);

  drawHairBack(ctx, config);
  drawLegs(ctx, config, pose);
  drawArms(ctx, config, pose);
  drawTorso(ctx, config);
  drawNeck(ctx, config);
  drawHead(ctx, config);
  drawHairFront(ctx, config);
  drawFace(ctx, config, mode === "cry", frame ?? 0);

  ctx.restore();
}

function drawTorso(ctx: CanvasRenderingContext2D, config: CharacterConfig): void {
  ctx.fillStyle = config.shirtColor;
  ctx.fillRect(9, 25, 14, 13);
  ctx.fillRect(6, 22, 20, 4);
}

function drawArms(ctx: CanvasRenderingContext2D, config: CharacterConfig, pose: DancePose = STILL_POSE): void {
  const leftUp = pose.raisedArm === "left";
  const rightUp = pose.raisedArm === "right";

  ctx.fillStyle = config.shirtColor;
  ctx.fillRect(4, leftUp ? 18 : 26, 5, 11);
  ctx.fillRect(23, rightUp ? 18 : 26, 5, 11);

  ctx.fillStyle = config.skin;
  ctx.fillRect(4, leftUp ? 27 : 35, 5, 3);
  ctx.fillRect(23, rightUp ? 27 : 35, 5, 3);
}

function drawLegs(ctx: CanvasRenderingContext2D, config: CharacterConfig, pose: DancePose = STILL_POSE): void {
  const spread = pose.legsSpread ? 2 : 0;
  const offset = pose.legOffset ?? 0;

  ctx.fillStyle = config.pantsColor ?? DEFAULT_PANTS;
  ctx.fillRect(10 - spread - offset, 38, 5, 8);
  ctx.fillRect(17 + spread + offset, 38, 5, 8);

  ctx.fillStyle = config.shoeColor ?? DEFAULT_SHOES;
  ctx.fillRect(9 - spread - offset, 45, 6, 3);
  ctx.fillRect(17 + spread + offset, 45, 6, 3);
}

function drawNeck(ctx: CanvasRenderingContext2D, config: CharacterConfig): void {
  ctx.fillStyle = shade(config.skin, -10);
  ctx.fillRect(13, 20, 6, 5);
}

function drawHead(ctx: CanvasRenderingContext2D, config: CharacterConfig): void {
  ctx.fillStyle = config.skin;
  ctx.fillRect(9, 6, 14, 16);
  ctx.fillRect(8, 8, 16, 12);
}

function drawHairBack(ctx: CanvasRenderingContext2D, config: CharacterConfig): void {
  if (config.hairStyle === "long") {
    ctx.fillStyle = config.hairColor;
    ctx.fillRect(6, 10, 4, 16);
    ctx.fillRect(22, 10, 4, 16);
  }
  if (config.hairStyle === "ponytail") {
    ctx.fillStyle = config.hairColor;
    ctx.fillRect(24, 10, 4, 10);
  }
}

function drawHairFront(ctx: CanvasRenderingContext2D, config: CharacterConfig): void {
  if (config.hairStyle === "bald") return;

  ctx.fillStyle = config.hairColor;

  switch (config.hairStyle) {
    case "afro":
      ctx.fillRect(6, 3, 20, 10);
      ctx.fillRect(5, 6, 22, 8);
      break;
    case "short":
      ctx.fillRect(8, 4, 16, 6);
      ctx.fillRect(7, 7, 4, 6);
      ctx.fillRect(21, 7, 4, 6);
      break;
    case "long":
    case "ponytail":
      ctx.fillRect(8, 4, 16, 6);
      ctx.fillRect(7, 7, 4, 10);
      ctx.fillRect(21, 7, 4, 10);
      break;
  }
}

function drawFace(ctx: CanvasRenderingContext2D, config: CharacterConfig, crying = false, frame = 0): void {
  ctx.fillStyle = "#20232a";
  ctx.fillRect(11, 15, 2, 2);
  ctx.fillRect(19, 15, 2, 2);

  if (config.glasses) {
    ctx.strokeStyle = "#20232a";
    ctx.lineWidth = 1;
    ctx.strokeRect(9.5, 13.5, 5, 5);
    ctx.strokeRect(17.5, 13.5, 5, 5);
    ctx.beginPath();
    ctx.moveTo(14.5, 15.5);
    ctx.lineTo(17.5, 15.5);
    ctx.stroke();
  }

  if (config.facialHair) {
    ctx.fillStyle = shade(config.hairColor, -10);
    ctx.fillRect(11, 18, 10, 3);
  }

  if (crying) {
    ctx.fillStyle = shade(config.skin, -30);
    ctx.fillRect(13, 20, 6, 1);

    const dripping = frame % 2 === 1;
    ctx.fillStyle = "#5cc8f2";
    ctx.fillRect(19, dripping ? 18 : 17, 1, dripping ? 3 : 2);
    ctx.fillRect(11, dripping ? 18 : 17, 1, dripping ? 3 : 2);
    return;
  }

  ctx.fillStyle = shade(config.skin, -30);
  ctx.fillRect(14, 19, 4, 1);
}

function shade(hex: string, amount: number): string {
  const clamp = (value: number) => Math.max(0, Math.min(255, value));
  const num = parseInt(hex.replace("#", ""), 16);
  const r = clamp(((num >> 16) & 0xff) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const CHARACTERS: CharacterConfig[] = [
  {
    name: "Maya",
    skin: "#c98a5b",
    hairColor: "#1a1a1a",
    hairStyle: "afro",
    shirtColor: "#2fb8a6",
  },
  {
    name: "Jonah",
    skin: "#f0c8a0",
    hairColor: "#5a3825",
    hairStyle: "short",
    shirtColor: "#d94f4f",
  },
  {
    name: "Ivy",
    skin: "#f7d9c4",
    hairColor: "#e0742a",
    hairStyle: "long",
    shirtColor: "#e879b0",
  },
  {
    name: "Deja",
    skin: "#8a5a3c",
    hairColor: "#0d0d0d",
    hairStyle: "ponytail",
    shirtColor: "#7b5fd6",
    glasses: true,
  },
  {
    name: "Sam",
    skin: "#f0c8a0",
    hairColor: "#e8c15a",
    hairStyle: "short",
    shirtColor: "#3d7fd9",
  },
  {
    name: "Chris",
    skin: "#d9a066",
    hairColor: "#2b2b2b",
    hairStyle: "short",
    shirtColor: "#4caf50",
    facialHair: true,
  },
];
