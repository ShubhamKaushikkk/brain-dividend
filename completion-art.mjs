import {renderCircuitBrain} from './brain-celebration.mjs';

const width = 640;
const height = 380;
const sceneDuration = 2050;
const progress = (time,start,length) => Math.max(0,Math.min(1,(time-start)/length));
const arrive = (time,start,length) => 1 - (1 - progress(time,start,length)) ** 3;
const mix = (a,b,amount) => a + (b-a) * amount;

function polygon(ctx, points, color, edge) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.stroke(); }
}

function box(ctx,x,y,w,h,r,fill,stroke) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function dot(ctx,x,y,r,fill) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx,x1,y1,x2,y2,stroke,w=2) {
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.stroke();
}

function label(ctx,text,x,y,fill,font) {
  ctx.fillStyle = fill;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text,x,y);
}

const wingFacets = [
  [[[315,185],[236,91],[178,79]],'#be5798'],
  [[[315,185],[178,79],[144,117]],'#eb8ab0'],
  [[[315,185],[144,117],[171,168]],'#f5b288'],
  [[[315,185],[171,168],[211,196]],'#dc7891'],
  [[[315,185],[211,196],[238,218]],'#ad63b3'],
  [[[315,187],[238,218],[205,269]],'#637dbd'],
  [[[315,187],[205,269],[238,295]],'#81cede'],
  [[[315,187],[238,295],[279,278]],'#667cca'],
  [[[315,187],[279,278],[302,238]],'#ad7fc7']
];

function drawPrism(ctx,time) {
  ctx.globalAlpha = 1-progress(time,160,410);
  box(ctx,280,175,80,80,17,'#593e62','#ecb49c');
  for (const [i,color] of ['#be5798','#dc7891','#f5b288','#ad63b3'].entries()) {
    box(ctx,291+i%2*30,186+Math.floor(i/2)*30,27,27,6,color);
  }
  ctx.globalAlpha = 1;
  for (let side=0;side<2;side++) {
    for (const [i,[points,color]] of wingFacets.entries()) {
      const flight = arrive(time,120+i*95+side*65,690);
      if (!flight) continue;
      ctx.globalAlpha = Math.min(1,flight*1.4);
      ctx.lineWidth = 2;
      const vertices = points.map(([x,y]) => [mix(320+(side ? 20 : -20),side ? 640-x : x,flight),mix(218+i*4,y,flight)]);
      polygon(ctx,vertices,color,'#fff1e694');
    }
  }
  ctx.globalAlpha = arrive(time,1050,500);
  box(ctx,314,153,12,91,6,'#ffebd8');
  dot(ctx,320,150,10,'#ffe2cb');
  for (const side of [-1,1]) {
    ctx.strokeStyle = '#ffebd8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(320,155);
    ctx.quadraticCurveTo(320+side*9,126,320+side*28,118);
    ctx.stroke();
    dot(ctx,320+side*28,118,4,'#ffebd8');
    dot(ctx,320+side*100,153,12,'#ffe0b8');
    dot(ctx,320+side*69,234,7,'#e3fbff');
  }
  ctx.globalAlpha = 1;
}

function drawBalance(ctx,time) {
  const metal = '#e5c487';
  box(ctx,239,290,162,12,6,'#b28d56');
  box(ctx,314,132,12,159,6,metal);
  const tilt = (1-arrive(time,230,1500))*Math.cos(time/235)*.16;
  line(ctx,153,141-167*tilt,487,141+167*tilt,metal,7);
  dot(ctx,320,141,11,'#ffe3ac');
  for (const [side,sign] of [[-1,'+'],[1,'−']]) {
    const x = 320+side*156;
    const y = 141+side*156*tilt;
    line(ctx,x,y,x-44,y+84,'#bc9f72');
    line(ctx,x,y,x+44,y+84,'#bc9f72');
    ctx.beginPath();
    ctx.moveTo(x-44,y+84);
    ctx.quadraticCurveTo(x-32,y+118,x,y+116);
    ctx.quadraticCurveTo(x+32,y+118,x+44,y+84);
    ctx.closePath();
    ctx.fillStyle='#bd9054';
    ctx.fill();
    line(ctx,x-44,y+84,x+44,y+84,metal,4);
    for (const [coin,offset] of [-20,20,0].entries()) {
      const landing = arrive(time,110+coin*240+(side===1 ? 130 : 0),540);
      if (!landing) continue;
      const cy = mix(y-92,y+67-(coin===2 ? 23 : 0),landing);
      dot(ctx,x+offset,cy,18,side===1 ? '#e99881' : '#8dd1bc');
      dot(ctx,x+offset,cy,14,side===1 ? '#ffd2a9' : '#c5f0d9');
      label(ctx,sign,x+offset,cy,'#453644','750 23px system-ui');
    }
  }
  line(ctx,320,119,320,141,metal,5);
  ctx.beginPath();
  ctx.arc(320,118,42,Math.PI,Math.PI*2);
  ctx.closePath();
  ctx.fillStyle='#283d49';
  ctx.fill();
  ctx.strokeStyle=metal;
  ctx.lineWidth=2;
  ctx.stroke();
  for (let tick=-3;tick<=3;tick++) {
    const angle=tick*.32;
    const x=Math.sin(angle), y=-Math.cos(angle);
    const inner=tick===0 ? 27 : 32;
    line(ctx,320+x*inner,118+y*inner,320+x*37,118+y*37,tick===0 ? '#fff1c5' : '#baab90');
  }
  const needle=tilt*3.5;
  line(ctx,320,116,320+Math.sin(needle)*32,116-Math.cos(needle)*32,'#f1b27c',3);
  dot(ctx,320,116,5,'#ffe3ac');
}

const staircase = {x:103,y:284,treads:6,run:70,rise:30,bottom:319};
const ballRadius = 16;

function ballPosition(time) {
  const {x,y,treads,run,rise} = staircase;
  const distance = progress(time,130,1520)*(treads-1);
  const hop = distance-Math.floor(distance);
  return {x:x+(distance+.5)*run,y:y-distance*rise-ballRadius-180*hop*(1-hop),hop};
}

function drawSteps(ctx,time) {
  const {x,y,treads,run,rise,bottom} = staircase;
  const end=x+treads*run;
  const top=y-(treads-1)*rise;
  const face = [[x,bottom],[x,y]];
  const gradient=ctx.createLinearGradient(x,top,end,bottom);
  gradient.addColorStop(0,'#6ca5a4');
  gradient.addColorStop(1,'#244c5e');
  for (let i=0;i<treads;i++) {
    const left=x+i*run, stepY=y-i*rise;
    face.push([left,stepY],[left+run,stepY]);
  }
  face.push([end,bottom]);
  polygon(ctx,[[end,top],[end+17,top-12],[end+17,bottom-12],[end,bottom]],'#183645');
  polygon(ctx,face,gradient,'#83b5b5');
  for (let i=0;i<treads;i++) {
    const left=x+i*run, stepY=y-i*rise;
    polygon(ctx,[[left,stepY],[left+run,stepY],[left+run+17,stepY-12],[left+17,stepY-12]],'#74a7a4','#a1c9c2');
  }
  line(ctx,x-33,bottom+1,end+33,bottom+1,'#588788',2);

  const ball = ballPosition(time);
  if (time>220 && time<1670) {
    for (const [delay,opacity] of [[87,.13],[52,.26]]) {
      const trail=ballPosition(time-delay);
      dot(ctx,trail.x,trail.y,ballRadius*.57,`rgba(218,247,167,${opacity})`);
    }
  }
  const shadowY=y-Math.min(treads-1,Math.floor((ball.x-x)/run))*rise-2;
  ctx.beginPath();
  ctx.ellipse(ball.x,shadowY,15-7*Math.sin(Math.PI*ball.hop),3,0,0,Math.PI*2);
  ctx.fillStyle='#17394470';
  ctx.fill();
  const enamel=ctx.createRadialGradient(ball.x-5,ball.y-6,2,ball.x,ball.y,ballRadius);
  enamel.addColorStop(0,'#fffad2');
  enamel.addColorStop(.55,'#d9ef9d');
  enamel.addColorStop(1,'#80ac72');
  dot(ctx,ball.x,ball.y,ballRadius,enamel);
  dot(ctx,ball.x-5,ball.y-6,3,'#ffffe0');
}

function drawBulb(ctx,time) {
  const sputter = .2*Math.sin(Math.PI*progress(time,185,210)) + .39*Math.sin(Math.PI*progress(time,510,230));
  const powered = arrive(time,975,620);
  const light = sputter+powered;
  const halo=ctx.createRadialGradient(320,184,18,320,184,153);
  halo.addColorStop(0,'#ffc16dcc');
  halo.addColorStop(.48,'#ebb57452');
  halo.addColorStop(1,'#e4a76100');
  ctx.globalAlpha=light;
  ctx.fillStyle=halo;
  ctx.fillRect(163,27,314,314);
  ctx.globalAlpha=1;
  line(ctx,320,0,320,66,'#aaa3ad',6);
  box(ctx,292,63,56,35,7,'#4b5268','#9293a1');
  for (let y=72;y<=90;y+=7) line(ctx,296,y,344,y,'#b0a59d',2);
  ctx.beginPath();
  ctx.moveTo(298,98);
  ctx.bezierCurveTo(296,121,273,126,260,150);
  ctx.bezierCurveTo(227,204,265,257,320,257);
  ctx.bezierCurveTo(375,257,413,204,380,150);
  ctx.bezierCurveTo(367,126,344,121,342,98);
  ctx.closePath();
  ctx.fillStyle='#3b4359';
  ctx.fill();
  ctx.strokeStyle='#a8b0c5';
  ctx.lineWidth=3;
  ctx.stroke();
  ctx.globalAlpha=light;
  const glass=ctx.createRadialGradient(314,173,0,320,183,95);
  glass.addColorStop(0,'#fff6c1');
  glass.addColorStop(.58,'#f8c87d');
  glass.addColorStop(1,'#bd7957');
  ctx.fillStyle=glass;
  ctx.fill();
  ctx.strokeStyle='#ffe8b0';
  ctx.stroke();
  ctx.globalAlpha=1;
  line(ctx,310,105,301,186,'#a59da5',2);
  line(ctx,330,105,339,186,'#a59da5',2);
  const filament = [[301,186],[307,178],[313,190],[320,179],[327,190],[333,178],[339,186]];
  for (const [i,point] of filament.slice(1).entries()) line(ctx,...filament[i],...point,'#b29c87',2);
  ctx.save();
  ctx.globalAlpha=light;
  ctx.shadowColor='#fff0b6';
  ctx.shadowBlur=14;
  for (const [i,point] of filament.slice(1).entries()) line(ctx,...filament[i],...point,'#fff7d7',4);
  ctx.restore();
  ctx.globalAlpha=powered*.65;
  for (let i=0;i<7;i++) {
    const angle=-.23+i*.6;
    const x=Math.cos(angle),y=Math.sin(angle);
    line(ctx,320+x*99,183+y*99,320+x*(101+14*powered),183+y*(101+14*powered),'#ffdb9d',2.5);
  }
  ctx.globalAlpha=1;
}

const parchment = [[107,79],[164,71],[232,79],[283,72],[351,77],[426,70],[491,79],[531,75],[526,126],[534,189],[529,247],[535,302],[480,305],[422,298],[358,309],[301,301],[237,309],[173,301],[105,305],[111,258],[103,201],[110,147]];
const treasureTrail = [[159,240],[209,212],[255,232],[298,176],[342,143],[378,169],[414,200],[464,222]];

function drawMap(ctx,time) {
  const paper=ctx.createLinearGradient(115,77,528,294);
  paper.addColorStop(0,'#d8b681');
  paper.addColorStop(.48,'#f9e2ad');
  paper.addColorStop(1,'#daba82');
  ctx.lineWidth=2.5;
  polygon(ctx,parchment,paper,'#c29c69');
  ctx.strokeStyle='#a4845659';
  ctx.lineWidth=1;
  ctx.setLineDash([4,5]);
  ctx.strokeRect(125,91,392,199);
  ctx.setLineDash([]);
  for (const [x,y] of [[149,138],[178,155],[210,130],[457,260],[481,268],[503,246]]) {
    ctx.beginPath();
    ctx.moveTo(x-10,y);
    ctx.quadraticCurveTo(x-4,y-5,x,y);
    ctx.quadraticCurveTo(x+4,y-5,x+10,y);
    ctx.strokeStyle='#749794';
    ctx.stroke();
    line(ctx,x-4,y+7,x+7,y+7,'#749794',1);
  }
  for (const [x,y] of [[214,178],[235,171],[269,138],[345,263],[374,257]]) {
    polygon(ctx,[[x-16,y+10],[x,y-14],[x+16,y+10]],'#a28c6a','#755c4c');
    polygon(ctx,[[x-5,y-6],[x,y-14],[x+5,y-6],[x,y-3]],'#f4dfb2');
  }
  dot(ctx,471,125,23,'#e6ca91');
  for (let i=0;i<4;i++) {
    ctx.save();
    ctx.translate(471,125);
    ctx.rotate(i*Math.PI/2);
    polygon(ctx,[[0,-22],[-4,-4],[0,0],[4,-4]],i%2 ? '#a58b5c' : '#7c5042');
    ctx.restore();
  }
  const traced=progress(time,880,800)*(treasureTrail.length-1);
  dot(ctx,...treasureTrail[0],3.5,'#985948');
  ctx.beginPath();
  ctx.moveTo(...treasureTrail[0]);
  for (let i=1;i<treasureTrail.length && i-1<traced;i++) {
    const start=treasureTrail[i-1], end=treasureTrail[i], part=Math.min(1,traced-i+1);
    ctx.lineTo(mix(start[0],end[0],part),mix(start[1],end[1],part));
  }
  ctx.strokeStyle='#985948';
  ctx.lineWidth=3;
  ctx.setLineDash([5,6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha=arrive(time,1590,320);
  dot(ctx,464,222,20,'#f1c480');
  line(ctx,455,213,473,231,'#9c4539',5);
  line(ctx,473,213,455,231,'#9c4539',5);
  ctx.globalAlpha=1;
}

function drawTreasureMap(ctx,time) {
  const left=arrive(time,155,780), right=arrive(time,390,670);
  for (const [start,end,hinge,open,direction] of [[100,249,249,left,1],[249,391,249,1,0],[391,538,391,right,-1]]) {
    if (!open) continue;
    ctx.save();
    ctx.translate(hinge,0);
    ctx.transform(open,direction*Math.sin((1-open)*Math.PI/2)*.28,0,1,0,0);
    ctx.translate(-hinge,0);
    ctx.beginPath();
    ctx.rect(start,55,end-start,270);
    ctx.clip();
    drawMap(ctx,time);
    ctx.restore();
  }
  for (const x of [249,391]) line(ctx,x,80,x,301,'#aa875d88',1.4);
  ctx.globalAlpha=1-progress(time,150,450);
  box(ctx,249,181,142,19,2,'#a76650');
  dot(ctx,320,190,17,'#944b40');
  dot(ctx,320,190,10,'#c77b62');
  ctx.globalAlpha=1;
}

const stampMarks = {chromatic:['✦','#ad6177'],target:['±','#4a7c96'],sequence:['↗','#778843'],circuit:['⌁','#8272ac'],'memory-grid':['▦','#437d87'],'clue-grid':['⋮','#b67843']};

function drawPostcard(ctx,time,detail) {
  const completed = detail?.games ?? Object.keys(stampMarks);
  box(ctx,153,59,334,272,15,'#213c32');
  box(ctx,140,47,351,275,15,'#f4e8c8','#d9c58e');
  box(ctx,151,58,329,253,10,'#fbf2d7','#e1cfa2');
  for (const [i,game] of completed.entries()) {
    const row = Math.floor(i/3);
    const columns = Math.min(3,completed.length-row*3);
    const x = 315+((i%3)-(columns-1)/2)*98;
    const y = 129+row*105;
    const [mark,color] = stampMarks[game] ?? ['✓','#567b61'];
    ctx.setLineDash([4,4]);
    box(ctx,x-36,y-35,72,70,10,'#eee3c0','#b7a881');
    ctx.setLineDash([]);
    const press=arrive(time,120+i*215,480);
    if (!press) continue;
    const offset=(1-press)*48;
    ctx.globalAlpha=press;
    box(ctx,x-35,y-34-offset,70,68,9,color,'#fff1d5');
    box(ctx,x-28,y-27-offset,56,54,6,'#fff7e327','#fff6d4a0');
    label(ctx,mark,x,y-offset,'#fff7dd','700 32px system-ui');
    ctx.globalAlpha=1;
  }
}

function drawFlight(ctx,time) {
  const runway = [[122,303],[258,124],[382,124],[518,303]];
  polygon(ctx,runway,'#263e50','#6b9399');
  for (let i=0;i<7;i++) {
    const depth = i/6;
    const y = mix(293,131,depth);
    const inset = mix(135,260,depth);
    const lit = arrive(time,90+i*92,180);
    line(ctx,320-10+4*depth,y,320+10-4*depth,y,'#93a9ac',2);
    for (const x of [inset,width-inset]) {
      dot(ctx,x,y,mix(7,3,depth),'#4f6b77');
      ctx.globalAlpha = lit;
      dot(ctx,x,y,mix(5,2,depth),'#b9eea7');
      ctx.globalAlpha = 1;
    }
  }
  const takeoff = 1180;
  const roll = progress(time,140,takeoff-140);
  const climb = progress(time,takeoff,sceneDuration-takeoff);
  const rollDistance = roll ** 2;
  const climbDistance = 1 - (1-climb) ** 2;
  const bank = climb * climb * (3 - 2*climb);
  const x = mix(320,385,bank);
  const y = mix(277,180,rollDistance) - 75*climbDistance;

  ctx.save();
  ctx.globalAlpha = .45 * (1-climb) ** 2;
  ctx.beginPath();
  ctx.ellipse(mix(320,x,.4),y+14+climb*58,mix(25,16,climb),mix(9,5,climb),0,0,Math.PI*2);
  ctx.fillStyle = '#102332';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(.55*bank);
  const scale = mix(1.12,1,rollDistance);
  ctx.scale(scale,scale);
  for (let i=0;i<5;i++) {
    const wake = mix(.5*rollDistance,1,progress(time,takeoff+i*45,420));
    ctx.globalAlpha = wake*(.52-i*.067);
    line(ctx,-15+i*7,25,-25+i*12,51+wake*51,'#b1e7ed',3);
  }
  ctx.globalAlpha = 1;
  polygon(ctx,[[0,-42],[30,15],[14,12],[8,27],[0,21],[-8,27],[-14,12],[-30,15]],'#d9f18d','#aac876');
  polygon(ctx,[[0,-32],[19,11],[0,4],[-19,11]],'#83b69c');
  polygon(ctx,[[0,-17],[8,0],[0,7],[-8,0]],'#244a52');
  ctx.restore();
}

function ellipse(ctx,x,y,rx,ry,fill) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawBunny(ctx,x,y,facing,step,opacity,blink = 0) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ellipse(ctx,x,266,21,4,'#153b32a0');
  ctx.translate(x,y);
  ctx.scale(facing,1);
  const fur = '#f6e9d8';
  const stride = Math.sin(step);
  line(ctx,-10,10,-19+stride*9,20,'#c2ad9e',7);
  line(ctx,9,9,19-stride*7,17,fur,6);
  ellipse(ctx,-4,0,24,15,fur);
  dot(ctx,-26,-3,8,'#fff6e8');
  dot(ctx,17,-11,14,fur);
  for (const [i,earX] of [9,19].entries()) {
    ctx.save();
    ctx.translate(earX,-20);
    ctx.rotate(-.42+i*.25+Math.sin(step)*.18);
    ellipse(ctx,0,-11,5,17,fur);
    ellipse(ctx,0,-12,2.3,12,'#e4a39b');
    ctx.restore();
  }
  ellipse(ctx,20,-14,2.2,mix(2.2,.6,blink),'#322f39');
  dot(ctx,30,-9,2.5,'#ce8f86');
  dot(ctx,22,-6,3.2,'#ebb9a7');
  ctx.restore();
}

function drawCrocodile(ctx,x,y,facing,step,morph,blink = 0) {
  const stride = Math.sin(step);
  const opening = 22+4*Math.sin(step*.67);
  const hinge = [mix(20,46,morph),mix(-7,0,morph)];
  const topJaw = [mix(82,-56,morph),mix(-opening-8,-54,morph)];
  const bottomJaw = [mix(80,-56,morph),mix(opening-4,54,morph)];
  ctx.save();
  ctx.globalAlpha = 1-morph;
  ellipse(ctx,x-20*facing,268,67,6,'#173b329c');
  ctx.translate(x,y);
  ctx.scale(facing,1);
  polygon(ctx,[[-97,-4+stride*5],[-72,-2],[-54,-12],[-32,-19],[-8,-22],[19,-18],[34,4],[17,19],[-22,21],[-53,11],[-77,6]],'#609a63','#273f35');
  for (const offset of [-41,-28,-14]) {
    polygon(ctx,[[offset-8,-14],[offset,-26],[offset+8,-16]],'#a8c773');
  }
  line(ctx,-34,10,-42+stride*13,26,'#527e4f',10);
  line(ctx,3,10,8-stride*13,24,'#92bc67',10);
  ellipse(ctx,-19,6,39,15,'#83b66a');
  ellipse(ctx,-12,12,31,7,'#b9d180');
  ellipse(ctx,17,-10,20,20,'#83b66a');
  ctx.globalAlpha = 1;

  for (const tip of [topJaw,bottomJaw]) {
    line(ctx,...hinge,...tip,'#29493b',mix(20,36,morph));
    line(ctx,...hinge,...tip,tip===topJaw ? '#c6e887' : '#9fd174',mix(15,28,morph));
  }
  for (const fraction of [.38,.60,.81]) {
    const toothX = mix(hinge[0],topJaw[0],fraction);
    const toothY = mix(hinge[1],topJaw[1],fraction)+mix(4,10,morph);
    polygon(ctx,[[toothX-4,toothY],[toothX+5,toothY+1],[toothX+1,toothY+10]],'#fff2c9');
  }
  ctx.globalAlpha = 1-morph;
  dot(ctx,24,-22,12,'#90bd69');
  ellipse(ctx,28,-24,7.4,mix(7.4,1.2,blink),'#f5ebc1');
  ellipse(ctx,31,-24,3.5,mix(3.5,.6,blink),'#23352c');
  dot(ctx,topJaw[0]-5,topJaw[1]-2,2.7,'#54734b');
  for (const [spotX,spotY] of [[-41,-5],[-31,-9],[-24,-4]]) dot(ctx,spotX,spotY,2.7,'#66955b');
  ctx.restore();
}

export function drawJungleAnimals(ctx,time = 0) {
  const hop = Math.sin(Math.PI*progress(time%8200,2900,610));
  const crocBlink = Math.sin(Math.PI*progress(time%5600,1730,180));
  const bunnyBlink = Math.sin(Math.PI*progress(time%4600,1290,155));
  const breath = Math.sin(time/900);
  drawCrocodile(ctx,292,238+1.4*breath,1,1+.55*breath,0,crocBlink);
  drawBunny(ctx,439-8*hop,242-19*hop,-1,.22*Math.sin(time/470)+hop,1,bunnyBlink);
}

function drawComparison(ctx,time) {
  const turn = progress(time,640,360);
  const hop = Math.sin(turn*Math.PI)*83;
  const bunnyX = mix(337,78,progress(time,0,640)) + 225*turn + 272*progress(time,1000,620);
  const crocX = mix(482,167,progress(time,0,810)) + 171*progress(time,810,660);
  const fade = progress(time,1470,sceneDuration-1470);
  const morph = fade*fade*(3-2*fade);
  const pace = time*.055;

  ctx.save();
  ctx.globalAlpha = 1-morph;
  dot(ctx,477,115,48,'#f1de8b31');
  dot(ctx,477,115,33,'#edda92');
  ellipse(ctx,181,269,271,55,'#527c54');
  ellipse(ctx,507,274,257,43,'#6c8f5c');
  ellipse(ctx,316,268,323,21,'#81a165');
  for (const [x,y] of [[37,267],[79,284],[119,248],[218,289],[433,285],[515,248],[605,270]]) {
    line(ctx,x-5,y-7,x,y,'#c7d58b',2);
    line(ctx,x+6,y-10,x,y,'#c7d58b',2);
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = morph;
  dot(ctx,320,190,116,'#52765a');
  dot(ctx,320,190,105,'#274d3e');
  dot(ctx,320,190,94,'#345e47');
  for (const [x,y,r] of [[221,108,4],[413,272,5],[430,108,3],[202,247,3]]) dot(ctx,x,y,r,'#e2e89d');
  ctx.restore();

  drawCrocodile(ctx,mix(crocX,320,morph),mix(233,190,morph),time<810?-1:1,pace,morph);
  drawBunny(ctx,bunnyX,240-hop-Math.abs(Math.sin(pace))*10,time<640?-1:1,pace,1-morph);
}

const drawScene = {chromatic:drawPrism,target:drawBalance,sequence:drawSteps,'memory-grid':drawBulb,'clue-grid':drawTreasureMap,'signal-switch':drawFlight,'quick-compare':drawComparison,daily:drawPostcard};

export function renderCompletionArt(canvas,scene,detail,animate) {
  if (scene === 'circuit') { renderCircuitBrain(canvas,animate); return; }
  const paint = drawScene[scene];
  const ctx = canvas.getContext('2d');
  if (!paint || !ctx) return;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(width*ratio);
  canvas.height = Math.round(height*ratio);
  ctx.scale(ratio,ratio);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function frame(time) {
    ctx.clearRect(0,0,width,height);
    paint(ctx,time,detail);
  }
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { frame(sceneDuration); return; }
  const start = performance.now();
  function animateFrame(now) {
    if (!canvas.isConnected) return;
    const time = Math.min(now-start,sceneDuration);
    frame(time);
    if (time<sceneDuration) requestAnimationFrame(animateFrame);
  }
  frame(0);
  requestAnimationFrame(animateFrame);
}
