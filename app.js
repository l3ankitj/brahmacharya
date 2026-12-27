import { dayKey, streakStats } from './logic.js';
import { CHAPTERS, parseChapter } from './book.js';
import { canSpeak, isSpeaking, speak, stopSpeaking } from './speech.js';
import { openTimer } from './timer.js';
import { panchang, comingDays } from './panchang.js';

const STORE = 'brahmacharya.v1';
const VERSION = 10; // raise together with the cache name in sw.js
const GROUPS = [['sanatan', 'Daily Sanatan practice', 'नित्य सनातन साधना'], ['morning', 'Morning', 'सुबह'], ['day', 'Day', 'दिन'], ['night', 'Night', 'रात'], ['intense', 'Intense practice', 'कठोर साधना']];
const MOODS = [['Calm', 'शांत'], ['Strong', 'दृढ़'], ['Okay', 'ठीक'], ['Restless', 'बेचैन'], ['Low', 'उदास']];
const DEFAULT_ITEMS = [
  ['morning', 'Wake before sunrise'],
  ['morning', 'Get out of bed at once'],
  ['morning', 'Renew your vow for today'],
  ['morning', 'Prayer and gratitude'],
  ['morning', 'Drink a glass of water'],
  ['morning', 'Cold bath'],
  ['morning', 'Japa: repeat your mantra'],
  ['morning', 'Meditation'],
  ['morning', 'Gentle breathing (pranayama)'],
  ['morning', 'Yoga or exercise'],
  ['morning', 'Read a verse of scripture'],
  ['morning', 'Plan your day’s duties'],

  ['day', 'Study or sacred reading'],
  ['day', 'Do your work with full attention'],
  ['day', 'Keep hands and body usefully busy'],
  ['day', 'Simple, sattvic food'],
  ['day', 'Eat only as much as you need'],
  ['day', 'No alcohol, tobacco or intoxicants'],
  ['day', 'Guard what you watch and read'],
  ['day', 'Guard what you listen to'],
  ['day', 'Look away from what stirs desire'],
  ['day', 'See others with respect, not desire'],
  ['day', 'Speak truthfully and kindly'],
  ['day', 'No vulgar talk or gossip'],
  ['day', 'Stay free of anger and envy'],
  ['day', 'Keep good company'],
  ['day', 'Replace a lustful thought with a higher one'],
  ['day', 'Serve someone without expecting return'],
  ['day', 'Walk in fresh air'],

  ['night', 'Light, early dinner'],
  ['night', 'Keep your body and room clean'],
  ['night', 'No screens in the last hour'],
  ['night', 'No phone in bed'],
  ['night', 'Reflect on the day and write your journal'],
  ['night', 'Forgive others and yourself'],
  ['night', 'Prayer or mantra before sleep'],
  ['night', 'Sleep on time'],

  ['intense', 'Rise before 5 after a full night’s sleep'],
  ['intense', 'No phone for the first hour'],
  ['intense', '108 japa (one full mala)'],
  ['intense', 'Meditate for 30 minutes'],
  ['intense', '12 rounds of surya namaskar'],
  ['intense', '45 minutes of strength or brisk exercise'],
  ['intense', 'Study scripture for 30 minutes'],
  ['intense', 'One hour of complete silence'],
  ['intense', 'Two hours of deep work, phone elsewhere'],
  ['intense', 'No sweets or fried food'],
  ['intense', 'Nothing to eat between meals'],
  ['intense', 'No entertainment screens all day'],
  ['intense', 'No social media today'],
  ['intense', 'No complaining or idle talk'],
  ['intense', 'One act of service nobody knows about'],
  ['intense', 'Evening prayer or meditation at sunset'],
  ['intense', 'Written self-examination for 10 minutes'],
  ['intense', 'In bed by 10'],

  // Added later: keep new items at the end so earlier ids stay the same.
  ['sanatan', 'Offer water to the rising sun (Surya arghya)'],
  ['sanatan', 'Light a diya and pray'],
  ['sanatan', 'Chant the Gayatri Mantra'],
  ['sanatan', 'Recite the Hanuman Chalisa'],
  ['sanatan', 'Bow to your parents and elders'],
  ['sanatan', 'Offer your food to God before eating'],
  ['sanatan', 'Give food or water to a bird or animal'],
];

const HINDI_ITEMS = {
  'Wake before sunrise': 'सूर्योदय से पहले उठें',
  'Get out of bed at once': 'तुरंत बिस्तर छोड़ें',
  'Renew your vow for today': 'आज के लिए अपना संकल्प दोहराएँ',
  'Prayer and gratitude': 'प्रार्थना और कृतज्ञता',
  'Drink a glass of water': 'एक गिलास पानी पिएँ',
  'Cold bath': 'ठंडे पानी से स्नान',
  'Japa: repeat your mantra': 'जप: अपना मंत्र दोहराएँ',
  'Meditation': 'ध्यान',
  'Gentle breathing (pranayama)': 'सहज प्राणायाम',
  'Yoga or exercise': 'योग या व्यायाम',
  'Read a verse of scripture': 'शास्त्र का एक श्लोक पढ़ें',
  'Plan your day’s duties': 'दिन के कर्तव्यों की योजना बनाएँ',
  'Study or sacred reading': 'अध्ययन या स्वाध्याय',
  'Do your work with full attention': 'अपना काम पूरे ध्यान से करें',
  'Keep hands and body usefully busy': 'हाथ और शरीर को अच्छे काम में लगाएँ',
  'Simple, sattvic food': 'सादा, सात्त्विक भोजन',
  'Eat only as much as you need': 'ज़रूरत भर ही खाएँ',
  'No alcohol, tobacco or intoxicants': 'शराब, तंबाकू और नशे से दूर रहें',
  'Guard what you watch and read': 'देखने और पढ़ने में सावधानी रखें',
  'Guard what you listen to': 'सुनने में सावधानी रखें',
  'Look away from what stirs desire': 'वासना जगाने वाली चीज़ों से नज़र हटाएँ',
  'See others with respect, not desire': 'दूसरों को सम्मान से देखें, वासना से नहीं',
  'Speak truthfully and kindly': 'सच और मीठा बोलें',
  'No vulgar talk or gossip': 'अश्लील बातें और निंदा न करें',
  'Stay free of anger and envy': 'क्रोध और ईर्ष्या से बचें',
  'Keep good company': 'अच्छी संगति रखें',
  'Replace a lustful thought with a higher one': 'कामुक विचार की जगह ऊँचा विचार लाएँ',
  'Serve someone without expecting return': 'निःस्वार्थ सेवा करें',
  'Walk in fresh air': 'खुली हवा में टहलें',
  'Light, early dinner': 'हल्का और जल्दी रात का भोजन',
  'Keep your body and room clean': 'शरीर और कमरा साफ़ रखें',
  'No screens in the last hour': 'सोने से एक घंटा पहले स्क्रीन बंद',
  'No phone in bed': 'बिस्तर पर फ़ोन नहीं',
  'Reflect on the day and write your journal': 'दिन पर विचार करें और डायरी लिखें',
  'Forgive others and yourself': 'दूसरों को और खुद को क्षमा करें',
  'Prayer or mantra before sleep': 'सोने से पहले प्रार्थना या मंत्र',
  'Sleep on time': 'समय पर सोएँ',
  'Rise before 5 after a full night’s sleep': 'पूरी नींद के बाद 5 बजे से पहले उठें',
  'No phone for the first hour': 'पहले एक घंटे फ़ोन नहीं',
  '108 japa (one full mala)': '108 बार जप (एक माला)',
  'Meditate for 30 minutes': '30 मिनट ध्यान',
  '12 rounds of surya namaskar': 'सूर्य नमस्कार के 12 चक्र',
  '45 minutes of strength or brisk exercise': '45 मिनट व्यायाम या तेज़ चलना',
  'Study scripture for 30 minutes': '30 मिनट स्वाध्याय',
  'One hour of complete silence': 'एक घंटा पूरा मौन',
  'Two hours of deep work, phone elsewhere': 'दो घंटे एकाग्र काम, फ़ोन दूर',
  'No sweets or fried food': 'मिठाई और तला भोजन नहीं',
  'Nothing to eat between meals': 'भोजन के बीच कुछ न खाएँ',
  'No entertainment screens all day': 'दिन भर मनोरंजन वाली स्क्रीन नहीं',
  'No social media today': 'आज सोशल मीडिया नहीं',
  'No complaining or idle talk': 'शिकायत और व्यर्थ बातें नहीं',
  'One act of service nobody knows about': 'एक गुप्त सेवा',
  'Evening prayer or meditation at sunset': 'सूर्यास्त पर संध्या प्रार्थना या ध्यान',
  'Written self-examination for 10 minutes': '10 मिनट लिखकर आत्म-परीक्षण',
  'In bed by 10': 'रात 10 बजे तक बिस्तर पर',
  'Offer water to the rising sun (Surya arghya)': 'उगते सूर्य को अर्घ्य दें',
  'Light a diya and pray': 'दीपक जलाकर पूजा करें',
  'Chant the Gayatri Mantra': 'गायत्री मंत्र का जप करें',
  'Recite the Hanuman Chalisa': 'हनुमान चालीसा का पाठ करें',
  'Bow to your parents and elders': 'माता-पिता और बड़ों को प्रणाम करें',
  'Offer your food to God before eating': 'भोजन से पहले भगवान को भोग लगाएँ',
  'Give food or water to a bird or animal': 'किसी पशु-पक्षी को अन्न या जल दें',
};

const fresh = () => ({
  start: dayKey(),
  slips: [],
  items: DEFAULT_ITEMS.map(([group, name], i) => ({ id: `d${i}`, group, name })),
  checks: {},
  journal: {},
  intense: false,
  lang: 'both',
  size: 'normal',
  theme: 'auto',
  place: 'bhilwara',
  reading: null,
  mantra: 'ॐ शान्तिः शान्तिः शान्तिः\nOm Shanti Shanti Shanti',
  reasons: 'Clear mind / साफ़ मन\nSteady energy / स्थिर ऊर्जा\nKeeping my word to myself / अपना वचन निभाना',
});

const isState = (s) => Boolean(s) && typeof s.start === 'string' && Array.isArray(s.slips)
  && Array.isArray(s.items) && typeof s.checks === 'object' && typeof s.journal === 'object';

function load() {
  const raw = localStorage.getItem(STORE);
  if (!raw) return fresh();
  try {
    const parsed = JSON.parse(raw);
    if (isState(parsed)) return { ...fresh(), ...parsed };
  } catch { /* handled below */ }
  // Keep the unreadable data instead of overwriting it.
  localStorage.setItem(`${STORE}.damaged`, raw);
  return fresh();
}

let state = load();
// New Delhi used to be the starting city; move anyone who never chose a city.
if (state.place === 'delhi' && !state.placeChosen) state.place = 'bhilwara';
let tab = 'today';
let editing = false;
let month = null; // first day of the month shown in the calendar

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    alert(both('Could not save. Your phone may be out of storage, or Private Browsing is on.', 'सेव नहीं हो सका। फ़ोन में जगह नहीं है, या Private Browsing चालू है।'));
  }
}

// Builds elements with text content only, so typed text is never read as HTML.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el) el[key] = value;
    else el.setAttribute(key, value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== false));
  return el;
}

const button = (label, onclick, props = {}) => h('button', { type: 'button', onclick, ...props }, label);
const longDate = (key, options = { weekday: 'long', day: 'numeric', month: 'long' }, locale = 'en-GB') =>
  new Date(`${key}T12:00:00`).toLocaleDateString(locale, options);

// English with Hindi beneath it, for visible text; `both` is for plain strings.
const bi = (en, hi) => [h('span', { lang: 'en', className: 'en' }, en), h('span', { lang: 'hi', className: 'hi' }, hi)];
const both = (en, hi) => (state.lang === 'en' ? en : state.lang === 'hi' ? hi : `${en} / ${hi}`);

const SIZES = { normal: '17px', large: '20px', xlarge: '23px' };
function applyLook() {
  document.body.dataset.lang = state.lang;
  document.documentElement.style.fontSize = SIZES[state.size] ?? SIZES.normal;
  document.documentElement.dataset.theme = state.theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const shade = state.theme === 'auto' ? (meta.media.includes('dark') ? 'dark' : 'light') : state.theme;
    meta.content = shade === 'dark' ? '#161412' : '#f6f2e9';
  }
}

const isDark = () => state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
function themeToggle() {
  const dark = isDark();
  return button(dark ? '☀' : '☾', () => {
    state.theme = dark ? 'light' : 'dark';
    save();
    applyLook();
    render();
  }, { className: 'theme', 'aria-label': dark ? both('Switch to light theme', 'उजला रूप चुनें') : both('Switch to dark theme', 'गहरा रूप चुनें') });
}

// The short daily list. Everything else built in sits under "More"; items you add are core.
const CORE = new Set(['Wake before sunrise', 'Renew your vow for today', 'Meditation', 'Yoga or exercise',
  'Simple, sattvic food', 'Guard what you watch and read', 'Speak truthfully and kindly', 'No phone in bed',
  'Reflect on the day and write your journal', 'Sleep on time',
  ...DEFAULT_ITEMS.filter(([group]) => group === 'sanatan').map(([, name]) => name)]);
const isExtra = (item) => item.group === 'intense' || (Object.hasOwn(HINDI_ITEMS, item.name) && !CORE.has(item.name));
const openFolds = new Set();
const biDate = (key, options) => bi(longDate(key, options), longDate(key, options, 'hi-IN'));

// ---------- Today ----------

function todayScreen() {
  const today = dayKey();
  const done = new Set(state.checks[today]);
  const active = state.items.filter((i) => state.intense || i.group !== 'intense');
  const core = active.filter((i) => !isExtra(i));
  const count = core.filter((i) => done.has(i.id)).length;
  const extra = active.filter((i) => isExtra(i) && done.has(i.id)).length;

  const toggle = (id) => {
    done.has(id) ? done.delete(id) : done.add(id);
    state.checks[today] = [...done];
    save();
    render();
  };

  const row = (item) => editing
    ? h('li', { className: 'edit' },
      h('input', {
        value: item.name,
        'aria-label': both('Routine item name', 'नियम का नाम'),
        onchange: (e) => { item.name = e.target.value.trim() || item.name; save(); },
      }),
      button(bi('Remove', 'हटाएँ'), () => {
        state.items = state.items.filter((i) => i !== item);
        save();
        render();
      }, { className: 'quiet' }))
    : h('li', {}, button(h('span', {}, HINDI_ITEMS[item.name] ? bi(item.name, HINDI_ITEMS[item.name]) : item.name), () => toggle(item.id), {
      className: 'check',
      'aria-pressed': String(done.has(item.id)),
    }));

  const adder = (group, title, hindi) => h('form', {
    className: 'edit',
    onsubmit: (e) => {
      e.preventDefault();
      const name = e.target.elements.name.value.trim();
      if (!name) return;
      state.items.push({ id: `u${Date.now()}`, group, name });
      save();
      render();
    },
  },
    h('input', { name: 'name', placeholder: both(`Add to ${title.toLowerCase()}`, `${hindi} में जोड़ें`), 'aria-label': both(`Add to ${title}`, `${hindi} में जोड़ें`) }),
    h('button', { type: 'submit', className: 'quiet' }, bi('Add', 'जोड़ें')));

  return [
    h('header', { className: 'hero' },
      themeToggle(),
      h('p', { className: 'om', 'aria-hidden': 'true' }, 'ॐ'),
      h('p', { className: 'sub' }, biDate(today)),
      h('h1', {}, bi('Today', 'आज')),
      tithiLine(today),
      h('p', { className: 'sub' }, bi(`${count} of ${core.length} core done`, `${core.length} में से ${count} मुख्य नियम पूरे`)),
      extra > 0 && h('p', { className: 'sub' }, bi(`Plus ${extra} more`, `और ${extra} अतिरिक्त`)),
      h('progress', { max: core.length || 1, value: count }),
      button(bi('Meditation timer', 'ध्यान टाइमर'), openTimer, { className: 'quiet wide' })),
    ...GROUPS.filter(([group]) => state.intense || group !== 'intense').map(([group, title, hindi]) => h('section', {},
      h('h2', {}, bi(title, hindi)),
      group === 'intense' && h('p', { className: 'sub' }, bi('Start after four steady weeks. Never cut sleep or meals, and stop if you feel dizzy or unwell.', 'चार हफ़्ते नियमित रहने के बाद शुरू करें। नींद या भोजन कभी कम न करें, चक्कर आए या तबीयत बिगड़े तो रुकें।')),
      editing
        ? [h('ul', {}, state.items.filter((i) => i.group === group).map(row)), adder(group, title, hindi)]
        : [h('ul', {}, state.items.filter((i) => i.group === group && !isExtra(i)).map(row)),
          fold(group, state.items.filter((i) => i.group === group && isExtra(i)), row, done)])),
    button(state.intense ? bi('Turn off intense practice', 'कठोर साधना बंद करें') : bi('Turn on intense practice', 'कठोर साधना चालू करें'), () => {
      state.intense = !state.intense;
      save();
      render();
    }, { className: 'wide', 'aria-pressed': String(state.intense) }),
    !state.intense && h('p', { className: 'sub' }, bi('Harder tasks, for after four steady weeks.', 'कठिन नियम, चार हफ़्ते नियमित रहने के बाद।')),
    button(editing ? bi('Finish editing', 'बदलाव पूरे हुए') : bi('Edit routine', 'दिनचर्या बदलें'), () => { editing = !editing; render(); }, { className: 'quiet wide' }),
  ];
}

function fold(group, items, row, done) {
  if (!items.length) return null;
  const ticked = items.filter((i) => done.has(i.id)).length;
  return h('details', {
    className: 'fold',
    open: openFolds.has(group),
    ontoggle: (e) => { e.target.open ? openFolds.add(group) : openFolds.delete(group); },
  },
    h('summary', {}, bi(`More (${ticked} of ${items.length})`, `और नियम (${items.length} में से ${ticked})`)),
    h('ul', {}, items.map(row)));
}

// ---------- Streak ----------

const MILESTONES = [7, 21, 40, 90];

function milestones(current, best) {
  return h('section', {}, h('h2', {}, bi('Milestones', 'पड़ाव')),
    h('ul', { className: 'miles' }, MILESTONES.map((n) => {
      const reached = best >= n;
      return h('li', { className: reached ? 'reached' : '' },
        h('strong', {}, String(n)),
        reached ? bi('Reached', 'पूरा हुआ') : bi(`${n - current} to go`, `${n - current} दिन शेष`));
    })));
}

function toggleSlip(key) {
  const has = state.slips.includes(key);
  const options = { day: 'numeric', month: 'long' };
  const when = key === dayKey() ? 'today' : longDate(key, options);
  const kab = key === dayKey() ? 'आज' : longDate(key, options, 'hi-IN');
  const question = has
    ? `Remove the slip recorded for ${when}?\n${kab} की दर्ज चूक हटाएँ?`
    : `Record a slip for ${when}? Your history stays, and you begin again.\n${kab} की चूक दर्ज करें? आपका इतिहास बना रहेगा और आप फिर से शुरू करेंगे।`;
  if (!confirm(question)) return;
  state.slips = has ? state.slips.filter((s) => s !== key) : [...state.slips, key];
  save();
  render();
}

function calendar() {
  const today = dayKey();
  month ??= new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const year = month.getFullYear();
  const m = month.getMonth();
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const length = new Date(year, m + 1, 0).getDate();
  const move = (by) => { month = new Date(year, m + by, 1); render(); };

  const days = Array.from({ length }, (_, i) => {
    const key = dayKey(new Date(year, m, i + 1));
    const slip = state.slips.includes(key);
    const tracked = key >= state.start && key <= today;
    const kind = !tracked ? 'off' : slip ? 'slip' : key < today ? 'clean' : 'open';
    return button(String(i + 1), () => toggleSlip(key), {
      className: `day ${kind}${key === today ? ' now' : ''}`,
      disabled: !tracked,
      'aria-label': `${longDate(key)}${slip ? ', slip / चूक' : kind === 'clean' ? ', kept / निभाया' : ''}`,
    });
  });

  return h('section', {},
    h('div', { className: 'month' },
      button('‹', () => move(-1), { className: 'quiet', 'aria-label': both('Previous month', 'पिछला महीना') }),
      h('h2', {}, biDate(dayKey(month), { month: 'long', year: 'numeric' })),
      button('›', () => move(1), { className: 'quiet', 'aria-label': both('Next month', 'अगला महीना') })),
    h('div', { className: 'grid' },
      [['M', 'सो'], ['T', 'मं'], ['W', 'बु'], ['T', 'गु'], ['F', 'शु'], ['S', 'श'], ['S', 'र']].map(([en, hi]) => h('span', { className: 'sub' }, bi(en, hi))),
      Array.from({ length: blanks }, () => h('span')),
      days),
    h('p', { className: 'sub' }, bi('Filled days were kept. A crossed day is a slip. Tap a day to change it.', 'भरे हुए दिन निभाए गए। कटा हुआ दिन चूक है। बदलने के लिए किसी दिन को छुएँ।')));
}

function streakScreen() {
  const { current, best, clean } = streakStats(state.start, state.slips, dayKey());
  return [
    h('header', { className: 'hero' },
      h('p', { className: 'big' }, String(current)),
      h('h1', {}, bi(current === 1 ? 'day kept' : 'days kept', 'दिन निभाए'))),
    h('div', { className: 'stats' },
      h('p', {}, h('strong', {}, String(best)), bi('Best streak', 'सबसे लंबा क्रम')),
      h('p', {}, h('strong', {}, String(clean)), bi('Total days kept', 'कुल निभाए दिन'))),
    milestones(current, best),
    calendar(),
    h('label', {}, bi('My vow began on', 'मेरा संकल्प शुरू हुआ'),
      h('input', {
        type: 'date',
        value: state.start,
        max: dayKey(),
        onchange: (e) => {
          if (!e.target.value || e.target.value > dayKey()) return render();
          state.start = e.target.value;
          save();
          render();
        },
      })),
    !state.slips.includes(dayKey()) && button(bi('I slipped today', 'आज मुझसे चूक हुई'), () => toggleSlip(dayKey()), { className: 'quiet wide' }),
  ];
}

// ---------- Journal ----------

function journalScreen() {
  const today = dayKey();
  const entry = state.journal[today] ?? { mood: '', triggers: '', helped: '' };
  const update = (field, value) => {
    entry[field] = value;
    if (entry.mood || entry.triggers || entry.helped) state.journal[today] = entry;
    else delete state.journal[today];
    save();
  };
  const note = (field, label) => h('label', {}, label,
    h('textarea', { rows: 3, value: entry[field], oninput: (e) => update(field, e.target.value) }));

  const past = Object.keys(state.journal).filter((k) => k !== today).sort().reverse();

  return [
    h('header', {}, h('p', { className: 'sub' }, biDate(today)), h('h1', {}, bi('Tonight’s reflection', 'आज रात का आत्मचिंतन'))),
    h('fieldset', {}, h('legend', {}, bi('Mood', 'मनोदशा')),
      MOODS.map(([mood, hindi]) => button(bi(mood, hindi), () => {
        update('mood', entry.mood === mood ? '' : mood);
        render();
      }, { className: 'chip', 'aria-pressed': String(entry.mood === mood) }))),
    note('triggers', bi('What tested you today?', 'आज किस बात ने आपकी परीक्षा ली?')),
    note('helped', bi('What helped?', 'किस बात से मदद मिली?')),
    h('p', { className: 'sub' }, bi('Saved as you type.', 'लिखते ही सेव हो जाता है।')),
    h('section', {}, h('h2', {}, bi('Past entries', 'पिछली प्रविष्टियाँ')),
      past.length === 0 && h('p', { className: 'sub' }, bi('Your earlier reflections will appear here.', 'आपके पुराने आत्मचिंतन यहाँ दिखेंगे।')),
      past.map((key) => {
        const e = state.journal[key];
        return h('details', {},
          h('summary', {}, longDate(key, { day: 'numeric', month: 'short', year: 'numeric' }), e.mood && ` · ${both(e.mood, MOODS.find(([m]) => m === e.mood)?.[1] ?? '')}`),
          e.triggers && h('p', {}, `${both('Tested by', 'परीक्षा')}: ${e.triggers}`),
          e.helped && h('p', {}, `${both('Helped', 'मदद')}: ${e.helped}`));
      })),
  ];
}

// ---------- Panchang ----------

const PLACES = [
  ['bhilwara', 'Bhilwara', 'भीलवाड़ा', 25.35, 74.64],
  ['delhi', 'New Delhi', 'नई दिल्ली', 28.61, 77.21], ['mumbai', 'Mumbai', 'मुंबई', 19.08, 72.88],
  ['kolkata', 'Kolkata', 'कोलकाता', 22.57, 88.36], ['chennai', 'Chennai', 'चेन्नई', 13.08, 80.27],
  ['bengaluru', 'Bengaluru', 'बेंगलुरु', 12.97, 77.59], ['hyderabad', 'Hyderabad', 'हैदराबाद', 17.39, 78.49],
  ['ahmedabad', 'Ahmedabad', 'अहमदाबाद', 23.02, 72.57], ['pune', 'Pune', 'पुणे', 18.52, 73.86],
  ['surat', 'Surat', 'सूरत', 21.17, 72.83], ['jaipur', 'Jaipur', 'जयपुर', 26.91, 75.79],
  ['lucknow', 'Lucknow', 'लखनऊ', 26.85, 80.95], ['kanpur', 'Kanpur', 'कानपुर', 26.45, 80.33],
  ['varanasi', 'Varanasi', 'वाराणसी', 25.32, 82.97], ['patna', 'Patna', 'पटना', 25.59, 85.14],
  ['bhopal', 'Bhopal', 'भोपाल', 23.26, 77.41], ['indore', 'Indore', 'इंदौर', 22.72, 75.86],
  ['ujjain', 'Ujjain', 'उज्जैन', 23.18, 75.78], ['nagpur', 'Nagpur', 'नागपुर', 21.15, 79.09],
  ['raipur', 'Raipur', 'रायपुर', 21.25, 81.63], ['ranchi', 'Ranchi', 'राँची', 23.34, 85.31],
  ['chandigarh', 'Chandigarh', 'चंडीगढ़', 30.73, 76.78], ['haridwar', 'Haridwar', 'हरिद्वार', 29.95, 78.16],
  ['guwahati', 'Guwahati', 'गुवाहाटी', 26.14, 91.74], ['bhubaneswar', 'Bhubaneswar', 'भुवनेश्वर', 20.30, 85.82],
  ['kochi', 'Kochi', 'कोच्चि', 9.93, 76.27],
];
let panchangDay = null; // null means today

// The chosen city (Indian time) or the phone's own position (the phone's time).
function place() {
  if (typeof state.place === 'object' && state.place) return { ...state.place, zone: undefined };
  const [, name, hindi, lat, lon] = PLACES.find(([id]) => id === state.place) ?? PLACES[0];
  return { name, hindi, lat, lon, zone: 'Asia/Kolkata' };
}

function useMyLocation() {
  const failed = () => alert(both('Could not get your location. Choose a city instead.', 'आपका स्थान नहीं मिल सका। कोई शहर चुनें।'));
  if (!navigator.geolocation) return failed();
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    state.place = { name: 'My location', hindi: 'मेरा स्थान', lat: Math.round(coords.latitude * 100) / 100, lon: Math.round(coords.longitude * 100) / 100 };
    state.placeChosen = true;
    save();
    render();
  }, failed, { timeout: 15000 });
}

function tithiLabel({ index, name }) {
  const [en, hi] = index < 15 ? ['Shukla Paksha', 'शुक्ल पक्ष'] : ['Krishna Paksha', 'कृष्ण पक्ष'];
  return [`${en} ${name[0]}`, `${hi} ${name[1]}`];
}

// The tithi and month on the Today screen; tapping it opens the full panchang.
function tithiLine(today) {
  const { lat, lon } = place();
  const data = panchang(today, lat, lon);
  if (!data) return null;
  const [en, hi] = tithiLabel(data.tithi);
  const { adhik, purnimanta } = data.month;
  return button(bi(`${en}, ${adhik ? 'Adhik ' : ''}${purnimanta[0]}`, `${hi}, ${adhik ? 'अधिक ' : ''}${purnimanta[1]}`), () => {
    tab = 'panchang';
    render();
    window.scrollTo(0, 0);
  }, { className: 'tithi' });
}

function panchangScreen() {
  const key = panchangDay ?? dayKey();
  const { lat, lon, zone, name, hindi } = place();
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: zone });
  const dateIn = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(ms);
  // A time on a later date carries that date, so it is not read as this one.
  const moment = (ms) => (dateIn(ms) === key ? clock(ms) : `${clock(ms)}, ${longDate(dateIn(ms), { day: 'numeric', month: 'short' })}`);
  const move = (days) => {
    const date = new Date(`${key}T12:00:00`);
    date.setDate(date.getDate() + days);
    panchangDay = dayKey(date) === dayKey() ? null : dayKey(date);
    render();
  };
  const data = panchang(key, lat, lon);

  const chooser = h('label', {}, bi('Place', 'स्थान'), h('select', {
    onchange: (e) => { state.place = e.target.value; state.placeChosen = true; save(); render(); },
  },
    typeof state.place === 'object' && h('option', { value: '', selected: true }, both(name, hindi)),
    PLACES.map(([id, en, hi]) => h('option', { value: id, selected: state.place === id }, both(en, hi)))));
  const locate = button(bi('Use my location', 'मेरा स्थान लें'), useMyLocation, { className: 'quiet wide' });
  const head = h('div', { className: 'month' },
    button('‹', () => move(-1), { className: 'quiet', 'aria-label': both('Previous day', 'पिछला दिन') }),
    h('h2', {}, biDate(key)),
    button('›', () => move(1), { className: 'quiet', 'aria-label': both('Next day', 'अगला दिन') }));
  const title = h('header', { className: 'hero' }, h('h1', {}, bi('Panchang', 'पंचांग')), h('p', { className: 'sub' }, bi(name, hindi)));
  if (!data) return [title, head, h('p', {}, bi('The sun does not rise or set here on this day.', 'इस दिन यहाँ सूर्य उदय या अस्त नहीं होता।')), chooser, locate];

  const row = (label, value, note, running) => h('div', { className: running ? 'fact running' : 'fact' }, h('dt', {}, label), h('dd', {}, value, note ? h('span', { className: 'sub until' }, note) : null));
  const until = (element, next = element.next.name) => bi(`until ${moment(element.ends)}, then ${next[0]}`, `${moment(element.ends)} तक, फिर ${next[1]}`);
  // A time of day, marked while it is running.
  const period = (label, times) => {
    const running = key === dayKey() && Date.now() >= times[0] && Date.now() < times[1];
    return row(label, span(times), running ? bi('Now', 'अभी') : null, running);
  };
  const span = ([from, to]) => `${clock(from)} – ${clock(to)}`;
  const { tithi, month } = data;
  const extra = month.adhik ? ['Adhik ', 'अधिक '] : ['', ''];
  const ekadashi = tithi.index === 10 || tithi.index === 25;

  return [
    title,
    head,
    panchangDay && button(bi('Back to today', 'आज पर लौटें'), () => { panchangDay = null; render(); }, { className: 'quiet wide' }),
    h('dl', {},
      row(bi('Tithi', 'तिथि'), bi(...tithiLabel(tithi)), until(tithi, tithiLabel(tithi.next))),
      row(bi('Vara', 'वार'), bi(...data.vara)),
      row(bi('Nakshatra', 'नक्षत्र'), bi(...data.nakshatra.name), until(data.nakshatra)),
      row(bi('Yoga', 'योग'), bi(...data.yoga.name), until(data.yoga)),
      row(bi('Karana', 'करण'), bi(...data.karana.name), until(data.karana)),
      row(bi('Month', 'मास'), bi(extra[0] + month.purnimanta[0], extra[1] + month.purnimanta[1]),
        month.purnimanta !== month.amanta && bi(`${month.amanta[0]} by the South and West Indian reckoning`, `अमांत गणना से ${month.amanta[1]}`)),
      row(bi('Vikram Samvat', 'विक्रम संवत'), String(data.vikram))),
    ekadashi && h('p', {}, bi('Today is Ekadashi. If you fast, keep it gentle, and ask a doctor first if you have a health condition.', 'आज एकादशी है। व्रत रखें तो सहज रखें, और कोई बीमारी हो तो पहले डॉक्टर से पूछें।')),
    h('h2', {}, bi('Sun and times', 'सूर्य और समय')),
    h('dl', {},
      period(bi('Brahma muhurta', 'ब्रह्म मुहूर्त'), data.brahma),
      row(bi('Sunrise', 'सूर्योदय'), clock(data.rise)),
      row(bi('Sunset', 'सूर्यास्त'), clock(data.set)),
      period(bi('Abhijit muhurta', 'अभिजित मुहूर्त'), data.abhijit),
      period(bi('Rahu Kaal', 'राहु काल'), data.rahu),
      period(bi('Yamaganda', 'यमगण्ड'), data.yamaganda),
      period(bi('Gulika Kaal', 'गुलिक काल'), data.gulika)),
    h('h2', {}, bi('Coming days', 'आने वाले दिन')),
    h('dl', {}, comingDays(key, lat, lon).map((d) => row(bi(...d.name), biDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })))),
    h('p', { className: 'sub' }, bi('Worked out on your phone (Lahiri ayanamsa), with each value taken at sunrise. Times can differ by a few minutes from a printed panchang, and festival or fast dates can differ by a day. For a ritual or muhurta, confirm with your family’s panchang or priest.',
      'गणना आपके फ़ोन पर होती है (लाहिड़ी अयनांश) और मान सूर्योदय के समय के हैं। छपे पंचांग से समय में कुछ मिनट और व्रत-त्योहार की तारीख़ में एक दिन का अंतर हो सकता है। अनुष्ठान या मुहूर्त के लिए अपने कुल के पंचांग या पुरोहित से पुष्टि करें।')),
    chooser,
    locate,
  ];
}

// ---------- Settings and backup ----------

async function backUp() {
  const file = new File([JSON.stringify(state, null, 2)], `brahmacharya-backup-${dayKey()}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const link = h('a', { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function restore(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch { /* reported below */ }
  if (!isState(data)) return alert(both('That file is not a backup from this app.', 'यह फ़ाइल इस ऐप का बैकअप नहीं है।'));
  if (!confirm(both('Replace everything on this phone with the backup?', 'फ़ोन का सारा डेटा बैकअप से बदलें?'))) return;
  state = { ...fresh(), ...data };
  save();
  applyLook();
  render();
}

function choice(key, legend, options) {
  return h('fieldset', {}, h('legend', {}, legend), options.map(([value, label]) => button(label, () => {
    state[key] = value;
    save();
    applyLook();
    render();
  }, { className: 'chip', 'aria-pressed': String(state[key] === value) })));
}

function settingsScreen() {
  const field = (key, label, rows) => h('label', {}, label,
    h('textarea', { rows, value: state[key], oninput: (e) => { state[key] = e.target.value; save(); } }));
  return [
    h('header', {}, h('h1', {}, bi('Settings', 'सेटिंग्स'))),
    choice('lang', bi('Language', 'भाषा'), [['both', 'English + हिन्दी'], ['en', 'English'], ['hi', 'हिन्दी']]),
    choice('theme', bi('Theme', 'रंग-रूप'), [['auto', bi('Follow phone', 'फ़ोन जैसा')], ['light', bi('Light', 'उजला')], ['dark', bi('Dark', 'गहरा')]]),
    choice('size', bi('Text size', 'अक्षर का आकार'), [['normal', bi('Normal', 'सामान्य')], ['large', bi('Large', 'बड़ा')], ['xlarge', bi('Largest', 'सबसे बड़ा')]]),
    field('mantra', bi('My mantra', 'मेरा मंत्र'), 2),
    field('reasons', bi('Why I keep my vow (one per line)', 'मैं संकल्प क्यों निभाता/निभाती हूँ (हर पंक्ति में एक)'), 5),
    h('section', {}, h('h2', {}, bi('Backup', 'बैकअप')),
      h('p', { className: 'sub' }, bi('Your entries are stored only on this phone. Clearing browser data or deleting the app erases them, so save a backup now and then.', 'आपकी प्रविष्टियाँ सिर्फ़ इसी फ़ोन में रहती हैं। ब्राउज़र डेटा मिटाने या ऐप हटाने पर ये मिट जाती हैं, इसलिए समय-समय पर बैकअप लें।')),
      button(bi('Save a backup', 'बैकअप सेव करें'), backUp, { className: 'primary wide' }),
      h('label', {}, bi('Restore from a backup', 'बैकअप से वापस लाएँ'),
        h('input', { type: 'file', accept: '.json,application/json', onchange: restore }))),
    h('p', { className: 'sub' }, bi(`App version ${VERSION}`, `ऐप संस्करण ${VERSION}`)),
  ];
}

// ---------- Meaning ----------

const SOURCES = [
  ['Gandhi: 35. Steps to Brahmacharya', 'गांधी: ब्रह्मचर्य के कदम', 'https://www.mkgandhi.org/truthisgod/35stepstobrahmacharya.php'],
  ['Gandhi: Brahmacharya, from Key to Health', 'गांधी: आरोग्य की कुंजी से', 'https://www.mkgandhi.org/health/keytohealth/10brahmacharya.php'],
  ['Sivananda: Practice of Brahmacharya', 'शिवानंद: ब्रह्मचर्य का अभ्यास', 'https://www.dlshq.org/?p=2627'],
  ['Wikipedia: Brahmacharya', 'विकिपीडिया: ब्रह्मचर्य', 'https://en.wikipedia.org/wiki/Brahmacharya'],
];

let chapter = null; // index of the open chapter, or null for the contents
let readIn = 'en'; // language of the open chapter
const texts = new Map(); // chapter files already fetched

const HINDI_CHAPTERS = new Set(CHAPTERS.map((c) => c.file));

async function chapterText(file, lang) {
  const path = lang === 'hi' ? `book/hi/${file}.txt` : `book/${file}.txt`;
  if (!texts.has(path)) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(response.status);
    texts.set(path, await response.text());
  }
  return texts.get(path);
}

function openChapter(index, block = 0, lang = state.lang === 'hi' ? 'hi' : 'en') {
  stopSpeaking();
  chapter = index;
  if (index !== null) {
    readIn = HINDI_CHAPTERS.has(CHAPTERS[index].file) ? lang : 'en';
    state.reading = { chapter: index, block, lang: readIn };
    save();
  }
  render();
  window.scrollTo(0, 0);
}

// The first paragraph still on screen is where reading resumes.
let scrollTimer;
window.addEventListener('scroll', () => {
  if (tab !== 'meaning' || chapter === null) return;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const blocks = [...document.querySelectorAll('article > *')];
    const block = blocks.findIndex((el) => el.getBoundingClientRect().bottom > 80);
    if (block < 0 || chapter === null) return;
    state.reading = { chapter, block, lang: readIn };
    save();
  }, 300);
});

function listenButton(getItems, lang) {
  if (!canSpeak()) return null;
  const listen = () => bi('Listen', 'सुनें');
  const stop = () => bi('Stop reading', 'पढ़ना रोकें');
  const el = button(listen(), () => {
    if (isSpeaking()) return stopSpeaking();
    const items = getItems();
    if (!items.length) return;
    el.replaceChildren(...stop());
    speak(items, lang, () => el.replaceChildren(...listen()));
  }, { className: 'primary wide listen' });
  return el;
}

// Start listening from the paragraph at the top of the screen.
function fromHere(elements) {
  const first = elements.findIndex((el) => el.getBoundingClientRect().bottom > 80);
  return elements.slice(Math.max(0, first));
}

function chapterScreen() {
  const { file, title, hindi } = CHAPTERS[chapter];
  const body = h('article', { lang: readIn }, h('p', { className: 'sub' }, bi('Loading…', 'खुल रहा है…')));
  const wanted = chapter;
  const resume = state.reading?.chapter === chapter ? state.reading.block : 0;
  chapterText(file, readIn)
    .then((text) => {
      if (wanted !== chapter || !body.isConnected) return;
      body.replaceChildren(...parseChapter(text).map(({ tag, text: line, items }) => (
        items ? h(tag, { className: 'list' }, items.map((i) => h('li', {}, i))) : h(tag, {}, line))));
      if (resume > 0) body.children[resume]?.scrollIntoView();
    })
    .catch(() => body.replaceChildren(h('p', {}, bi('This chapter could not be opened. Connect to the internet and try again.', 'यह अध्याय नहीं खुल सका। इंटरनेट से जुड़कर फिर कोशिश करें।'))));
  const back = () => button(bi('All chapters', 'सभी अध्याय'), () => openChapter(null), { className: 'quiet wide' });
  const other = readIn === 'hi' ? 'en' : 'hi';
  return [
    back(),
    h('header', {}, h('p', { className: 'sub' }, bi(`Chapter ${chapter + 1} of ${CHAPTERS.length}`, `अध्याय ${chapter + 1} / ${CHAPTERS.length}`)), h('h1', {}, bi(title, hindi))),
    HINDI_CHAPTERS.has(file) && button(other === 'hi' ? 'हिन्दी में पढ़ें' : 'Read in English',
      () => openChapter(chapter, 0, other), { className: 'wide' }),
    listenButton(() => fromHere([...body.querySelectorAll('h2, h3, h4, p, li')]).map((el) => el.textContent), readIn),
    body,
    chapter + 1 < CHAPTERS.length && button(bi('Next chapter', 'अगला अध्याय'), () => openChapter(chapter + 1), { className: 'primary wide' }),
    back(),
  ];
}

function searchBox() {
  const results = h('div', { 'aria-live': 'polite' });
  const input = h('input', { type: 'search', enterKeyHint: 'search', placeholder: both('Search the guide', 'मार्गदर्शिका में खोजें'), 'aria-label': both('Search the guide', 'मार्गदर्शिका में खोजें') });
  const search = async (event) => {
    event.preventDefault();
    const query = input.value.trim().toLowerCase();
    if (query.length < 2) return results.replaceChildren();
    results.replaceChildren(h('p', { className: 'sub' }, bi('Searching…', 'खोज रहे हैं…')));
    const files = CHAPTERS.flatMap(({ file }, i) => [[i, file, 'en'], ...(HINDI_CHAPTERS.has(file) ? [[i, file, 'hi']] : [])]);
    let failed = 0;
    const found = await Promise.all(files.map(async ([i, file, lang]) => {
      try {
        const blocks = parseChapter(await chapterText(file, lang));
        const block = blocks.findIndex((b) => (b.text ?? b.items.join(' ')).toLowerCase().includes(query));
        if (block < 0) return null;
        const line = blocks[block].text ?? blocks[block].items.find((t) => t.toLowerCase().includes(query)) ?? blocks[block].items[0];
        const at = Math.max(0, line.toLowerCase().indexOf(query) - 40);
        return { i, lang, block, snippet: `${at ? '…' : ''}${line.slice(at, at + 120)}…` };
      } catch { failed += 1; return null; }
    }));
    const hits = found.filter(Boolean);
    results.replaceChildren(
      h('p', { className: 'sub' }, bi(`${hits.length} chapters found`, `${hits.length} अध्याय मिले`)),
      ...(failed ? [h('p', { className: 'sub' }, bi('Some chapters could not be searched while offline.', 'ऑफ़लाइन होने से कुछ अध्याय नहीं खोजे जा सके।'))] : []),
      ...hits.map(({ i, lang, block, snippet }) => button(
        h('span', {}, h('strong', {}, `${i + 1}. ${CHAPTERS[i][lang === 'hi' ? 'hindi' : 'title']}`), h('span', { className: 'snippet' }, snippet)),
        () => openChapter(i, block, lang), { className: 'toc' })));
  };
  return h('section', {}, h('form', { className: 'edit', onsubmit: search }, input, h('button', { type: 'submit' }, bi('Search', 'खोजें'))), results);
}

function meaningScreen() {
  if (chapter !== null) return chapterScreen();
  const para = ([en, hi]) => h('p', {}, bi(en, hi));
  const part = (title, hindi, ...paragraphs) => h('section', { className: 'about' }, h('h2', {}, bi(title, hindi)), paragraphs.map(para));
  const last = state.reading;
  const lang = state.lang === 'hi' ? 'hi' : 'en';
  return [
    last && CHAPTERS[last.chapter] && button(h('span', {}, bi(`Continue: chapter ${last.chapter + 1}, ${CHAPTERS[last.chapter].title}`, `आगे पढ़ें: अध्याय ${last.chapter + 1}, ${CHAPTERS[last.chapter].hindi}`)),
      () => openChapter(last.chapter, last.block, last.lang), { className: 'primary wide' }),
    listenButton(() => [...screen.querySelectorAll(`:scope > header .${lang}, :scope > section.about .${lang}`)].map((el) => el.textContent), lang),
    searchBox(),
    h('header', {}, h('h1', {}, bi('What is brahmacharya?', 'ब्रह्मचर्य क्या है?')),
      para(['The word is usually read as “conduct that leads towards Brahman”, the ultimate reality. It is wider than celibacy.',
        'इस शब्द का अर्थ आम तौर पर “ब्रह्म (परम सत्य) की ओर ले जाने वाला आचरण” माना जाता है। यह केवल यौन संयम से कहीं व्यापक है।'])),
    h('section', {}, h('h2', {}, bi('The full guide', 'पूरी मार्गदर्शिका')),
      h('p', { className: 'sub' }, bi('Every chapter is in English and Hindi.', 'हर अध्याय अंग्रेज़ी और हिन्दी में है।')),
      CHAPTERS.map(({ title, hindi }, i) => button(h('span', {}, bi(`${i + 1}. ${title}`, hindi)), () => openChapter(i), { className: 'toc' }))),
    part('Mastery of all the senses', 'सभी इंद्रियों का संयम',
      ['Gandhi taught that restraining sexual desire alone is not enough while the tongue, eyes and ears run free. Food, sight, speech and company are all part of the practice.',
        'गांधीजी ने सिखाया कि जीभ, आँख और कान खुले छोड़कर केवल काम-वासना को रोकना काफ़ी नहीं है। भोजन, दृष्टि, वाणी और संगति, सब इस साधना का हिस्सा हैं।']),
    part('One of yoga’s restraints', 'योग का एक यम',
      ['Patanjali lists it among the yamas. It is often explained as celibacy for single people and faithfulness for married people.',
        'पतंजलि ने इसे यमों में गिना है। अक्सर इसका अर्थ अविवाहितों के लिए संयम और विवाहितों के लिए जीवनसाथी के प्रति निष्ठा बताया जाता है।']),
    part('A stage of life', 'जीवन का एक आश्रम',
      ['It is also the first of the four ashramas: the student years, roughly up to the age of 25, spent in study, simple living and celibacy.',
        'यह चार आश्रमों में पहला भी है: लगभग 25 वर्ष की आयु तक का विद्यार्थी जीवन, जो अध्ययन, सादगी और संयम में बीतता है।']),
    part('About your routine', 'आपकी दिनचर्या के बारे में',
      ['The starting points are a plain-language adaptation of these teachings, together with some practical habits. They are not a quotation from any one text. Change them to suit your own life and tradition.',
        'शुरुआती नियम इन शिक्षाओं का सरल रूप हैं, साथ में कुछ व्यावहारिक आदतें। ये किसी एक ग्रंथ का उद्धरण नहीं हैं। इन्हें अपने जीवन और परंपरा के अनुसार बदलें।'],
      ['A slip is a moment to begin again, not a reason for shame. Some older writings say that losing semen harms health; medicine does not support that. Ask a doctor before severe fasting or demanding breathing and yoga practices.',
        'चूक शर्म की बात नहीं, फिर से शुरू करने का अवसर है। कुछ पुराने लेख कहते हैं कि वीर्य-क्षय से स्वास्थ्य बिगड़ता है; चिकित्सा विज्ञान इसका समर्थन नहीं करता। कठोर उपवास या कठिन प्राणायाम और योग से पहले डॉक्टर से सलाह लें।']),
    h('section', {}, h('h2', {}, bi('Read more (in English)', 'और पढ़ें (अंग्रेज़ी में)')),
      h('ul', { className: 'plain' }, SOURCES.map(([title, hindi, href]) =>
        h('li', {}, h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, bi(title, hindi)))))),
  ];
}

// ---------- Urge help ----------

const help = document.getElementById('help');
const PHASES = [[['Breathe in', 'साँस लें'], 4, 'in'], [['Hold', 'रोकें'], 4, 'in'], [['Breathe out', 'साँस छोड़ें'], 6, 'out']];
const ACTIONS = [
  ['Put the phone in another room', 'फ़ोन दूसरे कमरे में रख दें'],
  ['Splash cold water on your face', 'चेहरे पर ठंडा पानी छिड़कें'],
  ['Walk outside for ten minutes', 'दस मिनट बाहर टहलें'],
  ['Do twenty squats or push-ups', 'बीस उठक-बैठक या दंड लगाएँ'],
  ['Call or sit with someone', 'किसी को फ़ोन करें या किसी के पास बैठें'],
];
let timer;

function openHelp() {
  const label = h('p', { className: 'phase', 'aria-live': 'polite' });
  const circle = h('div', { className: 'circle' });
  const reasons = state.reasons.split('\n').map((r) => r.trim()).filter(Boolean);

  help.replaceChildren(
    h('h1', {}, bi('This will pass', 'यह भी बीत जाएगा')),
    h('p', { className: 'sub' }, bi('Stay here and breathe for a few rounds.', 'यहीं रुकें और कुछ बार गहरी साँस लें।')),
    h('div', { className: 'breath' }, circle, label),
    h('p', { className: 'mantra' }, state.mantra),
    reasons.length > 0 && h('section', {}, h('h2', {}, bi('Why I keep my vow', 'मेरे संकल्प का कारण')), h('ul', { className: 'plain' }, reasons.map((r) => h('li', {}, r)))),
    h('section', {}, h('h2', {}, bi('Do one of these now', 'अभी इनमें से कोई एक करें')),
      h('ul', { className: 'plain' }, ACTIONS.map(([en, hi]) => h('li', {}, bi(en, hi))))),
    button(bi('I’m steady now', 'अब मैं स्थिर हूँ'), () => help.close(), { className: 'primary wide' }));
  help.showModal();
  help.scrollTop = 0;

  let step = 0;
  const next = () => {
    const [text, seconds, size] = PHASES[step++ % PHASES.length];
    label.replaceChildren(...bi(...text));
    circle.style.transitionDuration = `${seconds}s`;
    circle.dataset.size = size;
    timer = setTimeout(next, seconds * 1000);
  };
  clearTimeout(timer);
  requestAnimationFrame(next);
}

help.addEventListener('close', () => clearTimeout(timer));
document.getElementById('urge').addEventListener('click', openHelp);

// ---------- Shell ----------

const SCREENS = { today: todayScreen, panchang: panchangScreen, streak: streakScreen, journal: journalScreen, meaning: meaningScreen, settings: settingsScreen };
const screen = document.getElementById('screen');
let shownDay = dayKey();

function render() {
  shownDay = dayKey();
  screen.replaceChildren(...SCREENS[tab]().flat().filter(Boolean));
  for (const b of document.querySelectorAll('#tabs button')) {
    b.toggleAttribute('aria-current', b.dataset.tab === tab);
  }
}

document.getElementById('tabs').addEventListener('click', (e) => {
  const next = e.target.closest('button')?.dataset.tab;
  if (!next) return;
  stopSpeaking();
  tab = next;
  editing = false;
  month = null;
  chapter = null;
  panchangDay = null;
  render();
  window.scrollTo(0, 0);
});

// A screen left open overnight should move to the new day.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && shownDay !== dayKey()) render();
});

save(); // records the start date on first launch
applyLook();
render();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
