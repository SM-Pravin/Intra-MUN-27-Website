const TOTAL_FRAMES = 21; // 0.png .. 20.png
const initialImg = document.getElementById("girl-initial");
const canvas = document.getElementById("girl-canvas");
const ctx = canvas.getContext("2d");

// shortcut: resize to display height (max 1400px) so all 21 frames (~100MB GPU) stay resident without cache eviction; raise if 4K zoom needed
const targetH = Math.min(1400, Math.round((window.innerHeight || 900) * (window.devicePixelRatio || 1)));
const targetW = Math.round(targetH * (2388 / 3200));
canvas.width = targetW;
canvas.height = targetH;

function drawFrame(bitmap) {
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
}

async function loadBitmap(index) {
  const img = new Image();
  img.src = `desi_girl_smoking/${index}.png`;
  await img.decode();
  return createImageBitmap(img, {
    resizeWidth: targetW,
    resizeHeight: targetH,
    resizeQuality: "high",
  });
}

// Build sequence [1, 2, ..., 20, 19, ..., 0] (starts from resting frame 0 and returns to 0)
const pingPongSeq = [];
for (let i = 1; i < TOTAL_FRAMES; i++) pingPongSeq.push(i);
for (let i = TOTAL_FRAMES - 2; i >= 0; i--) pingPongSeq.push(i);
console.assert(pingPongSeq.length === 40 && pingPongSeq[19] === 20 && pingPongSeq[39] === 0, "Invalid frame sequence");

Promise.all(Array.from({ length: TOTAL_FRAMES }, (_, i) => loadBitmap(i)))
  .then((frames) => {
    drawFrame(frames[0]);
    canvas.hidden = false;
    initialImg.hidden = true;

    function scheduleNextBurst() {
      const delayMs = 900 + Math.random() * 2600;
      setTimeout(() => {
        let step = 0;
        function tick() {
          drawFrame(frames[pingPongSeq[step++]]);
          if (step < pingPongSeq.length) {
            requestAnimationFrame(tick);
          } else {
            scheduleNextBurst();
          }
        }
        requestAnimationFrame(tick);
      }, delayMs);
    }

    scheduleNextBurst();
  })
  .catch((err) => {
    // Keep initial 0.png visible if frame preload fails
    console.error(err);
  });
