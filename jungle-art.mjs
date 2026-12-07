import {drawJungleAnimals} from './completion-art.mjs';

const canopy = ['#739d76','#a1bd86','#bfd399','#8bac7f'];
const fernGreen = ['#2e674e','#4b8a61','#78a66e','#5a9567'];
const foreground = ['#286050','#397554','#649765','#92b278'];
const radians = Math.PI / 180;
const heroWidth = 640;
const heroHeight = 380;
let heroPaused = false;

function canvasContext(canvas, width, height, ratio) {
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.lineCap = 'round';
  }
  return ctx;
}

function line(ctx, x1, y1, x2, y2, color, thickness) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function leaf(ctx, x, y, length, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * radians);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * .68, -length * .32, -width * .72, -length * .72, 0, -length);
  ctx.bezierCurveTo(width * .84, -length * .79, width * .52, -length * .24, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width * .52, -length * .42, 0, -length);
  ctx.bezierCurveTo(width * .84, -length * .79, width * .52, -length * .24, 0, 0);
  ctx.fillStyle = '#193d2825';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width * .52, -length * .42, 0, -length);
  ctx.strokeStyle = '#f4f5c85c';
  ctx.lineWidth = Math.max(.7, width * .028);
  ctx.stroke();
  if (width > 24) {
    for (const t of [.34, .53, .69]) {
      const veinX = width * .94 * t * (1-t);
      line(ctx, veinX, -length*t, -width*.39, -length*(t+.13), '#f2f4ce3a', 1);
      line(ctx, veinX, -length*t, width*.46, -length*(t+.16), '#f2f4ce3a', 1);
    }
  }
  ctx.restore();
}

function frond(ctx, x, y, angle, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle*radians);
  line(ctx, 0, 0, 0, -154, colors[2], 2.4);
  for (let i = 1; i <= 7; i++) {
    const length = 52 - i*4;
    leaf(ctx, 0, -i*20, length, 14, -72+i*5, colors[i%4]);
    leaf(ctx, 0, -i*20-4, length, 14, 72-i*5, colors[(i+2)%4]);
  }
  leaf(ctx, 0, -146, 22, 10, 0, colors[2]);
  ctx.restore();
}

function cluster(ctx, x, y, scale, angle, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, Math.abs(scale));
  ctx.rotate(angle*radians);
  leaf(ctx, 0, 7, 174, 76, -42, colors[0]);
  leaf(ctx, 0, 5, 148, 59, -10, colors[1]);
  leaf(ctx, 3, 5, 176, 70, 28, colors[3]);
  leaf(ctx, 3, 7, 143, 62, 62, colors[0]);
  frond(ctx, 4, 6, 47, colors);
  frond(ctx, -4, 4, -57, colors);
  leaf(ctx, 0, 5, 110, 46, 15, colors[2]);
  ctx.restore();
}

export function renderJungleBackdrop(canvas) {
  const {clientWidth:width, clientHeight:height} = canvas;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000/(width*height)));
  const ctx = canvasContext(canvas, width, height, ratio);
  if (!ctx) return;
  const scale = Math.max(.67, Math.min(1.38, width / 1000));
  ctx.globalAlpha = .27;
  cluster(ctx, -13, height*.45, scale*1.45, 12, canopy);
  cluster(ctx, width+10, height*.79, -scale*1.42, 16, canopy);
  ctx.globalAlpha = .67;
  cluster(ctx, -7, -10, scale*1.17, 125, canopy);
  cluster(ctx, width+25, height*.25, -scale*1.03, 25, canopy);
  cluster(ctx, -16, height*.88, scale, 31, canopy);
  cluster(ctx, width+4, height+17, -scale*1.2, 12, canopy);
  ctx.globalAlpha = .48;
  frond(ctx, 38, height*.7, 38, canopy);
  frond(ctx, width-30, height*.52, -39, canopy);
}

function texture(width, height, ratio, paint) {
  const canvas = document.createElement('canvas');
  paint(canvasContext(canvas, width, height, ratio));
  return canvas;
}

function heroLandscape(ctx) {
  const light = ctx.createRadialGradient(334, 163, 10, 334, 163, 297);
  light.addColorStop(0, '#c2dc8a60');
  light.addColorStop(1, '#c2dc8a00');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, heroWidth, heroHeight);
  oval(ctx, 430, 261, 210, 48, '#497d55');
  oval(ctx, 260, 281, 225, 43, '#81a368');
  oval(ctx, 374, 277, 219, 28, '#a4b980');
}

function heroVignette(ctx) {
  for (const [endX,endY] of [[heroWidth,0],[0,heroHeight]]) {
    const fade = ctx.createLinearGradient(0, 0, endX, endY);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.085, '#000');
    fade.addColorStop(.915, '#000');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, heroWidth, heroHeight);
    ctx.globalCompositeOperation = 'destination-in';
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawPlants(ctx, plants, time) {
  for (const [i,[x,y,scale,angle,image]] of plants.entries()) {
    const breeze = Math.sin(time/(1080+i*140)) * (i%2 ? -3 : 3) + Math.sin(time/(870+i*120));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, Math.abs(scale));
    ctx.rotate((angle+breeze)*radians);
    ctx.drawImage(image, -190, -178, 380, 196);
    ctx.restore();
  }
}

const fireflies = [[234,158,3],[270,107,2.6],[498,154,3],[450,77,2],[504,207,2.4],[199,207,2.1]];

export function mountJungleHero(art) {
  const canvas = art.querySelector('.jungle-hero-canvas');
  const button = art.querySelector('.jungle-motion');
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const ctx = canvasContext(canvas, heroWidth, heroHeight, ratio);
  if (!ctx) return;
  const landscape = texture(heroWidth, heroHeight, ratio, heroLandscape);
  const vignette = texture(heroWidth, heroHeight, ratio, heroVignette);
  const ferns = texture(380,196,ratio,layer => cluster(layer,190,178,1,0,fernGreen));
  const shrubs = texture(380,196,ratio,layer => cluster(layer,190,178,1,0,foreground));
  const canopyPlants = [[45,58,.96,137,ferns],[619,49,-.98,127,shrubs],[115,314,.93,-14,ferns],[598,306,-.94,7,ferns]];
  const foregroundPlants = [[69,345,.65,1,shrubs],[558,347,-.60,7,shrubs]];

  function paint(time) {
    ctx.clearRect(0, 0, heroWidth, heroHeight);
    ctx.drawImage(landscape, 0, 0, heroWidth, heroHeight);
    const halo = 89+Math.sin(time/1350)*6;
    oval(ctx, 377, 129, halo, halo, '#dae49d21');
    oval(ctx, 377, 129, 66, 66, '#e8e4a8');
    drawPlants(ctx, canopyPlants, time);
    drawJungleAnimals(ctx, time);
    drawPlants(ctx, foregroundPlants, time);
    for (const [i,[x,y,size]] of fireflies.entries()) {
      ctx.globalAlpha = .68+.32*Math.cos(time/(420+i*51));
      oval(ctx, x+7*Math.sin(time/(900+i*92)), y+6*Math.sin(time/(660+i*130)), size, size, '#e3db93b8');
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(vignette, 0, 0, heroWidth, heroHeight);
    ctx.globalCompositeOperation = 'source-over';
  }

  let inView = false;
  let frame, lastPaint, time = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const {signal} = events;

  function animate(now) {
    lastPaint ??= now;
    const elapsed = now-lastPaint;
    if (elapsed >= 31) {
      time += Math.min(elapsed, 95);
      paint(time);
      lastPaint = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function stopFrames() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    lastPaint = undefined;
  }

  function updateMotion() {
    const active = inView && art.isConnected && !heroPaused && !reduced.matches && !document.hidden;
    art.toggleAttribute('data-animating', active);
    button.hidden = reduced.matches;
    const label = heroPaused ? 'Resume jungle animation' : 'Pause jungle animation';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.toggleAttribute('data-paused', heroPaused);
    if (active) {
      frame ??= requestAnimationFrame(animate);
    } else stopFrames();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .08;
    updateMotion();
  }, {threshold:.08});
  observer.observe(art);
  button.addEventListener('click', () => {
    heroPaused = !heroPaused;
    updateMotion();
  }, {signal});
  document.addEventListener('visibilitychange', updateMotion, {signal});
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      time = 0;
      paint(time);
    }
    updateMotion();
  }, {signal});
  paint(0);
  updateMotion();
  return () => {
    stopFrames();
    observer.disconnect();
    events.abort();
  };
}
