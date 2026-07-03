const BACKGROUND_SCALE = 2;

const canvas = document.getElementById("scene") as HTMLCanvasElement;
const ctx = canvas.getContext("2d");

if (!ctx) {
  throw new Error("2D context not available");
}

const background = new Image();
background.src = "/club_background.png";

background.onload = () => {
  canvas.width = background.naturalWidth * BACKGROUND_SCALE;
  canvas.height = background.naturalHeight * BACKGROUND_SCALE;
  draw();
};

function draw(): void {
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
}
