const width = 640;
const height = 380;
const growthDuration = 2050;

const brainOutline = 'M139 226 C108 224 89 201 94 176 C77 149 89 124 111 111 C114 90 134 71 160 72 C178 49 209 42 232 53 C255 36 290 39 311 52 C338 38 370 45 392 64 C422 58 453 72 468 95 C496 96 515 112 521 136 C544 152 550 181 533 202 C531 229 505 250 475 249 C454 271 420 277 389 265 C366 282 336 278 312 266 C285 279 255 267 234 252 C207 262 177 252 159 236 C151 234 145 230 139 226 Z';
const cerebellumOutline = 'M381 248 C406 221 470 217 501 240 C526 258 522 290 500 305 C468 325 416 319 391 303 C375 294 368 267 381 248 Z';
const brainstemOutline = 'M327 251 C341 273 340 301 349 320 C355 333 363 343 377 346 C385 348 393 343 389 337 C377 320 378 289 397 268 Z';
const folds = [
  'M117 127 C137 127 143 107 171 109 C196 112 191 87 210 79',
  'M100 174 C127 154 148 168 165 151 C185 132 205 136 211 115 C215 102 237 102 247 84',
  'M134 207 C147 192 158 194 179 201 C197 208 207 188 202 172 C200 162 213 158 222 153',
  'M175 229 C191 235 211 228 218 217 C227 204 241 199 259 202',
  'M247 60 C243 76 273 79 272 96 C270 115 243 117 246 139 C248 153 269 161 261 178',
  'M291 63 C300 79 284 99 303 111 C321 122 310 140 291 147 C272 154 295 180 278 193',
  'M236 244 C259 242 246 224 265 221 C289 219 300 231 313 220 C327 207 308 193 321 182',
  'M333 62 C330 85 355 82 357 101 C358 114 336 124 341 141 C346 156 371 147 373 165',
  'M389 77 C375 96 400 107 393 129 C388 148 413 146 418 162 C422 181 397 189 403 206',
  'M430 84 C450 97 437 117 455 124 C479 133 498 126 510 144',
  'M464 151 C444 143 438 164 449 178 C457 192 485 181 501 197',
  'M493 228 C475 223 447 243 428 230 C413 220 427 201 445 202',
  'M285 247 C312 254 329 239 348 246 C374 257 375 239 374 225 C370 208 352 204 351 188',
  'M378 257 C389 237 412 248 422 242',
  'M483 156 C499 160 513 157 524 175'
];
const cells = [
  {x:281,y:136,born:70,angle:-0.45}, {x:165,y:137,born:310,angle:0.4},
  {x:365,y:96,born:490,angle:-1.1}, {x:409,y:184,born:690,angle:0.15},
  {x:230,y:219,born:885,angle:-0.6}, {x:474,y:143,born:1080,angle:-0.9},
  {x:335,y:219,born:1300,angle:0.6}
];
const axons = [[0,1], [0,2], [2,3], [1,4], [3,5], [3,6], [4,6]];
const clamp = value => Math.max(0, Math.min(1, value));

function drawAnatomy(ctx, outline) {
  const body = ctx.createLinearGradient(140,45,450,303);
  body.addColorStop(0,'#8b79b3');
  body.addColorStop(0.48,'#61598e');
  body.addColorStop(1,'#44446d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = '#49456c';
  ctx.strokeStyle = '#877bab';
  ctx.lineWidth = 2;
  const stem = new Path2D(brainstemOutline);
  ctx.fill(stem);
  ctx.stroke(stem);

  const cerebellum = new Path2D(cerebellumOutline);
  ctx.fillStyle = '#665885';
  ctx.fill(cerebellum);
  ctx.stroke(cerebellum);
  ctx.save();
  ctx.clip(cerebellum);
  ctx.strokeStyle = '#a293c58c';
  for (let y = 248; y < 325; y += 9) {
    ctx.stroke(new Path2D(`M375 ${y} Q443 ${y + 30} 522 ${y - 8}`));
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = '#aa93e47d';
  ctx.shadowBlur = 21;
  ctx.fillStyle = body;
  ctx.fill(outline);
  ctx.restore();
  ctx.strokeStyle = '#b0a0d9';
  ctx.stroke(outline);

  ctx.save();
  ctx.clip(outline);
  for (const fold of folds) {
    const path = new Path2D(fold);
    ctx.strokeStyle = '#24244375';
    ctx.lineWidth = 7;
    ctx.stroke(path);
    ctx.strokeStyle = '#cdbbea56';
    ctx.lineWidth = 1.8;
    ctx.stroke(path);
  }
  ctx.restore();
}

function drawAxon(ctx, first, second, time) {
  const progress = clamp((time - second.born - 100) / 480);
  if (!progress) return;
  const bendX = (first.x + second.x) / 2;
  const bendY = (first.y + second.y) / 2 - 24;
  const controlX = first.x + (bendX - first.x) * progress;
  const controlY = first.y + (bendY - first.y) * progress;
  const edgeX = bendX + (second.x - bendX) * progress;
  const edgeY = bendY + (second.y - bendY) * progress;
  const x = controlX + (edgeX - controlX) * progress;
  const y = controlY + (edgeY - controlY) * progress;
  ctx.strokeStyle = '#a4f6e780';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(first.x,first.y);
  ctx.quadraticCurveTo(controlX,controlY,x,y);
  ctx.stroke();
  if (progress < 1) {
    ctx.fillStyle = '#e5fff7';
    ctx.beginPath();
    ctx.arc(x,y,2.8,0,Math.PI * 2);
    ctx.fill();
  }
}

function drawNeuron(ctx, {x,y,born,angle}, time) {
  const age = time - born;
  if (age <= 0) return;
  const opening = clamp(age / 190);
  const size = 2 + 5.7 * opening;
  const halo = ctx.createRadialGradient(x,y,1,x,y,25 - 9 * opening);
  halo.addColorStop(0,'#d6fff1bb');
  halo.addColorStop(1,'#87efed00');
  ctx.fillStyle = halo;
  ctx.fillRect(x-26,y-26,52,52);

  ctx.strokeStyle = '#a4f6e7';
  for (let limb = 0; limb < 5; limb++) {
    const direction = angle + limb * 1.27;
    const reach = 17 + (x + limb * 7) % 13;
    const grown = clamp((age - 90 - limb * 22) / 435);
    const distance = reach * grown;
    const tipX = x + Math.cos(direction) * distance;
    const tipY = y + Math.sin(direction) * distance;
    const joinX = x + Math.cos(direction - .28) * distance * .58;
    const joinY = y + Math.sin(direction - .28) * distance * .58;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(joinX,joinY,tipX,tipY);
    ctx.stroke();
    const fork = 10 * clamp((grown - .5) * 2);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(joinX,joinY);
    ctx.lineTo(joinX + Math.cos(direction + .72) * fork,joinY + Math.sin(direction + .72) * fork);
    ctx.stroke();
  }

  ctx.fillStyle = '#bdf7e8';
  ctx.beginPath();
  ctx.ellipse(x,y,size,size * .79,angle,0,Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5fffa';
  ctx.beginPath();
  ctx.arc(x-1,y-1,size * .33,0,Math.PI * 2);
  ctx.fill();
}

export function renderCircuitBrain(canvas, animate) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.scale(pixelRatio,pixelRatio);
  ctx.lineCap = 'round';
  const outline = new Path2D(brainOutline);
  const base = document.createElement('canvas');
  base.width = canvas.width;
  base.height = canvas.height;
  const baseContext = base.getContext('2d');
  baseContext.scale(pixelRatio,pixelRatio);
  drawAnatomy(baseContext,outline);

  function paint(time) {
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(base,0,0,width,height);
    ctx.save();
    ctx.clip(outline);
    for (const [first,second] of axons) drawAxon(ctx,cells[first],cells[second],time);
    for (const cell of cells) drawNeuron(ctx,cell,time);
    ctx.restore();
  }

  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paint(growthDuration);
    return;
  }
  const start = performance.now();
  function frame(now) {
    if (!canvas.isConnected) return;
    const elapsed = Math.min(now - start,growthDuration);
    paint(elapsed);
    if (elapsed < growthDuration) requestAnimationFrame(frame);
  }
  paint(0);
  requestAnimationFrame(frame);
}
