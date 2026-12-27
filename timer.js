// A sitting timer with a soft bell. It counts to a clock time, so it stays
// accurate even if the phone slows the page down.
const dialog = () => document.getElementById('timer');
let tick;
let audio;
let lock;

function bell() {
  if (!audio) return;
  for (const [delay, pitch] of [[0, 528], [1.2, 528], [2.4, 396]]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const at = audio.currentTime + delay;
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.4, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 2);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 2);
  }
}

function stop() {
  clearInterval(tick);
  lock?.release().catch(() => {});
  lock = null;
}

const label = (en, hi) => [['en', en], ['hi', hi]].map(([lang, text]) => {
  const span = document.createElement('span');
  span.lang = lang;
  span.className = lang;
  span.textContent = text;
  return span;
});

const make = (tag, className, ...children) => {
  const el = document.createElement(tag);
  el.className = className;
  el.append(...children);
  return el;
};

export function openTimer() {
  const clock = make('p', 'clock', '10:00');
  const status = make('p', 'sub', ...label('Choose a length and sit comfortably.', 'समय चुनें और आराम से बैठें।'));
  const start = (minutes) => {
    stop();
    // Sound must be unlocked by a tap on iPhone.
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    const end = Date.now() + minutes * 60000;
    status.replaceChildren(...label('Breathe easily. A bell will ring at the end.', 'सहज साँस लें। अंत में घंटी बजेगी।'));
    const show = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (left > 0) return;
      stop();
      bell();
      status.replaceChildren(...label('Your sitting is complete.', 'आपका ध्यान पूरा हुआ।'));
    };
    show();
    tick = setInterval(show, 500);
  };
  const lengths = make('div', 'row', ...[5, 10, 20, 30].map((m) => {
    const b = make('button', 'chip', ...label(`${m} min`, `${m} मिनट`));
    b.type = 'button';
    b.addEventListener('click', () => start(m));
    return b;
  }));
  const close = make('button', 'primary wide', ...label('Close', 'बंद करें'));
  close.type = 'button';
  close.addEventListener('click', () => dialog().close());
  dialog().replaceChildren(make('h1', '', ...label('Meditation', 'ध्यान')), clock, status, lengths, close);
  dialog().onclose = stop;
  dialog().showModal();
}
