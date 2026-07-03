import { CHARACTER_HEIGHT, CHARACTER_WIDTH, CHARACTERS, drawCharacter } from "./characters";

const grid = document.getElementById("grid");

if (!grid) {
  throw new Error("Grid container not found");
}

const dancers: { ctx: CanvasRenderingContext2D; character: (typeof CHARACTERS)[number]; phase: number }[] = [];

CHARACTERS.forEach((character, index) => {
  const card = document.createElement("div");
  card.className = "card";

  const canvas = document.createElement("canvas");
  canvas.width = CHARACTER_WIDTH;
  canvas.height = CHARACTER_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    drawCharacter(ctx, character);
    dancers.push({ ctx, character, phase: index });
  }

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = character.name;

  card.appendChild(canvas);
  card.appendChild(name);
  grid.appendChild(card);
});

const DANCE_TICK_MS = 200;
let tick = 0;
let danceInterval: ReturnType<typeof setInterval> | null = null;

const danceToggleEl = document.getElementById("dance-toggle");
if (!(danceToggleEl instanceof HTMLButtonElement)) {
  throw new Error("Dance toggle button not found");
}
const danceButton: HTMLButtonElement = danceToggleEl;

function startDancing(): void {
  if (danceInterval !== null) return;
  danceInterval = setInterval(() => {
    tick += 1;
    for (const { ctx, character, phase } of dancers) {
      drawCharacter(ctx, character, tick + phase);
    }
  }, DANCE_TICK_MS);
  danceButton.textContent = "Stop";
  danceButton.classList.add("active");
}

function stopDancing(): void {
  if (danceInterval !== null) {
    clearInterval(danceInterval);
    danceInterval = null;
  }
  for (const { ctx, character } of dancers) {
    drawCharacter(ctx, character);
  }
  danceButton.textContent = "Dance";
  danceButton.classList.remove("active");
}

danceButton.addEventListener("click", () => {
  if (danceInterval === null) {
    startDancing();
  } else {
    stopDancing();
  }
});
