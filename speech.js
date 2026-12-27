// Read-aloud using the voices built into the phone or computer.
let run = 0;
let speaking = false;
let onStop = null;

export const canSpeak = () => 'speechSynthesis' in globalThis;
export const isSpeaking = () => speaking;

// Short pieces, because long utterances are cut off on some phones.
export function sentences(text) {
  return (text.match(/[^.!?।]+[.!?।]*["”’)]*\s*/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

export function stopSpeaking() {
  run += 1;
  if (!speaking) return;
  speaking = false;
  speechSynthesis.cancel();
  onStop?.();
}

export function speak(items, lang, done) {
  stopSpeaking();
  speechSynthesis.cancel();
  const mine = ++run;
  const queue = items.flatMap(sentences);
  const tag = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const voices = speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.replace('_', '-') === tag) ?? voices.find((v) => v.lang.startsWith(lang));
  speaking = true;
  onStop = done;
  const next = () => {
    if (mine !== run) return;
    const text = queue.shift();
    if (!text) return stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = tag;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onend = next;
    utterance.onerror = () => { if (mine === run) stopSpeaking(); };
    speechSynthesis.speak(utterance);
  };
  next();
}
