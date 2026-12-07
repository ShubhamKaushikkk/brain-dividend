const preferenceKey = 'brain-dividend.sound';

// Each note specifies its offset in ms, pitch in Hz, length in ms, waveform, gain and optional final pitch.
const effects = {
  correct:[[0,523,110],[75,784,130]],
  wrong:[[0,260,130,'triangle'],[65,196,150]],
  timeout:[[0,330,180]],
  finish:[[0,392,170],[95,523,170],[190,659,170],[285,784,240]],
  add:[[0,588,70,'sine',.055,660]],
  subtract:[[0,494,70,'sine',.055,392]],
  clear:[[0,293,60,'triangle',.04]],
  hint:[[0,370,85,'sine',.048],[80,554,125,'sine',.05]],
  turn:[[0,245,60,'triangle',.053,176]],
  power:[[0,152,320,'triangle',.05,386],[160,532,150],[260,798,165]],
  memoryTile:[[0,554,125,'sine',.055]],
  memoryTap:[[0,440,90,'triangle',.055]],
  memoryReady:[[0,330,100,'sine',.05],[105,440,125,'sine',.05]],
  creatureSelect:[[0,392,75,'triangle',.045]],
  creaturePlace:[[0,320,105,'triangle',.055,220]],
  sequenceMatch:[[0,440,85],[65,554,85],[125,660,115]],
  wind:[[0,265,140,'sine',.028,440]]
};

const celebrations = {
  chromatic:[
    [130,392,140],[315,494,145],[510,587,145],[715,698,165],
    [1080,784,320],[1250,988,320],[1440,1175,390,'sine',.046]
  ],
  target:[
    [510,820,90,'triangle',.045],[640,690,100,'triangle',.046],
    [750,880,90,'triangle',.045],[880,740,105,'triangle',.048],
    [990,920,115,'triangle',.045],[1120,790,120,'triangle',.045],
    [1460,440,260],[1520,660,330],[1620,880,360,'sine',.052]
  ],
  sequence:[
    [130,294,100,'triangle'],[434,349,100,'triangle'],[738,440,100,'triangle'],
    [1042,523,100,'triangle'],[1346,659,100,'triangle'],[1650,784,305]
  ],
  circuit:[
    [165,196,350,'sine',.045,250],[390,294,170],[630,392,185],
    [890,494,180],[1110,587,225],[1360,784,325],[1530,988,350,'sine',.047]
  ],
  'memory-grid':[
    [185,113,135,'sawtooth',.022,83],[510,122,155,'sawtooth',.022,169],
    [975,349,260,'sine',.058,523],[1130,659,300],[1310,880,400,'sine',.054]
  ],
  'clue-grid':[
    [155,159,250,'triangle',.04,268],[390,208,250,'triangle',.037,337],
    [940,420,100],[1130,484,100],[1320,555,115],[1500,645,115],
    [1630,784,220],[1730,1046,285,'sine',.047]
  ],
  'signal-switch':[
    [140,115,920,'triangle',.045,493],[420,222,130,'sine',.043,275],
    [710,310,125,'sine',.05,396],[940,453,95],
    [1180,588,390,'sine',.065,840],[1360,1046,390,'sine',.055]
  ],
  'quick-compare':[
    [70,172,78,'triangle',.05],[240,211,81,'triangle',.048],[425,179,80,'triangle',.05],
    [640,380,210,'sine',.05,672],[850,192,78,'triangle',.05],
    [1015,220,75,'triangle',.05],[1190,185,82,'triangle',.05],
    [1500,523,250,'sine',.06,660],[1720,784,285],[1825,1046,215,'sine',.047]
  ]
};

function loadPreference() {
  try {
    const saved = localStorage.getItem(preferenceKey) ?? localStorage.getItem('brain-dividend.dynamic.sound')
      ?? localStorage.getItem('brain-dividend.signal-switch.sound');
    return saved !== 'off';
  } catch { return true; }
}

let enabled = loadPreference();
let context, output;
const voices = new Set();

export function unlockSound() {
  if (!enabled) return;
  try {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = .72;
      output.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch { /* The games still work when audio is unavailable. */ }
}

export function stopSounds() {
  for (const voice of voices) voice.stop();
  voices.clear();
}

export function bindSoundToggle(button) {
  function update() {
    button.title = enabled ? 'Sound on' : 'Sound off';
    button.setAttribute('aria-checked', String(enabled));
  }
  update();
  button.onclick = () => {
    enabled = !enabled;
    try { localStorage.setItem(preferenceKey, enabled ? 'on' : 'off'); } catch { /* Keep the session setting. */ }
    if (enabled) unlockSound();
    else stopSounds();
    update();
  };
}

function playNotes(notes) {
  if (!enabled || context?.state !== 'running') return;
  const now = context.currentTime;
  for (const [offset, pitch, duration, wave = 'sine', gain = .07, finalPitch] of notes) {
    const start = now + offset/1000;
    const end = start + duration/1000;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(pitch, start);
    if (finalPitch) oscillator.frequency.exponentialRampToValueAtTime(finalPitch, end);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, end);
    oscillator.connect(envelope).connect(output);
    voices.add(oscillator);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(end + .015);
  }
}

export function playSound(effect) {
  playNotes(effects[effect]);
}

export function playCelebrationSound(scene, motion, games) {
  if (motion && scene === 'daily') {
    const stamps = games.flatMap((_,i) => {
      const at = 285+i*215;
      return [[at,150+i*21,82,'triangle',.063],[at+22,310+i*46,110,'sine',.049]];
    });
    playNotes([...stamps,[1550,523,230],[1650,659,245],[1750,880,290]]);
    return;
  }
  playNotes(motion && celebrations[scene] ? celebrations[scene] : effects.finish);
}
