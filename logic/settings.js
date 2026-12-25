const form = document.querySelector('form');
const sky = document.querySelector('#sky');
const cursor = document.querySelector('#cursor');
const statusLine = document.querySelector('[role=status]');
const {volume, speed, light, invert, aim} = form.elements;
const key = 'orpheus.settings.v1';

function settings() {
  return {
    volume: volume.valueAsNumber,
    speed: speed.valueAsNumber,
    light: light.valueAsNumber,
    invert: invert.checked,
    aim: aim.checked
  };
}

try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) {
    for (const input of form.querySelectorAll('input')) {
      const value = saved[input.id];
      if (typeof value === 'boolean') input.checked = value;
      if (typeof value === 'number') input.value = value;
    }
  }
} catch {
  statusLine.textContent = 'Could not load preferences.';
}

function preview() {
  for (const output of form.querySelectorAll('output')) {
    const id = output.htmlFor.item(0);
    output.value = id === 'speed' ? (speed.value / 10).toFixed(1) + '×' : form.elements[id].value + '%';
  }
  sky.style.filter = 'brightness(' + light.value + '%)';
  cursor.hidden = !aim.checked;
}

form.oninput = () => {
  preview();
  statusLine.textContent = 'Unsaved changes';
};
form.onreset = () => requestAnimationFrame(() => form.oninput());
form.onsubmit = event => {
  event.preventDefault();
  try {
    localStorage.setItem(key, JSON.stringify(settings()));
    statusLine.textContent = 'Settings saved on this browser.';
  } catch {
    statusLine.textContent = 'Browser storage unavailable.';
  }
};

const stars = document.createElement('div');
stars.style.cssText = 'width:1px;height:1px';
stars.style.boxShadow = Array.from({length: 240}, () =>
  Math.random()*650 + 'px ' + Math.random()*240 + 'px white'
).join(',');
sky.prepend(stars);

sky.onpointermove = event => {
  const box = sky.getBoundingClientRect();
  const scale = speed.value / 10;
  const position = offset => Math.max(3, Math.min(97, 50 + offset * scale * 100)) + '%';
  cursor.style.left = position((event.clientX - box.left) / box.width - 0.5);
  cursor.style.top = position(((event.clientY - box.top) / box.height - 0.5) * (invert.checked ? -1 : 1));
};

let audio;
document.querySelector('#test').onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = 520;
  gain.gain.value = volume.value / 600;
  gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.35);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.36);
};
preview();
