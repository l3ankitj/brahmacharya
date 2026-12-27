// Daily panchang worked out on the phone, from the formulas in Meeus, "Astronomical Algorithms".
// Sidereal positions use the Lahiri ayanamsa. Times are good to within a few minutes.

const RAD = Math.PI / 180;
const DAY = 86400000;
const mod = (n, m) => ((n % m) + m) % m;
const sin = (deg) => Math.sin(deg * RAD);
const centuries = (ms) => (ms / DAY + 2440587.5 + 69 / 86400 - 2451545) / 36525;

function sunPosition(ms) {
  const t = centuries(ms);
  const mean = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const centre = (1.914602 - 0.004817 * t) * sin(m) + (0.019993 - 0.000101 * t) * sin(2 * m) + 0.000289 * sin(3 * m);
  return { mean, longitude: mod(mean + centre - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t), 360), t };
}

// Multiples of D, M, M' and F, then the size of the term in millionths of a degree.
const MOON_TERMS = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
  [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
];

export function moonLongitude(ms) {
  const t = centuries(ms);
  const mean = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t;
  const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const mm = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
  const f = 93.272095 + 483202.0175233 * t - 0.0036539 * t * t;
  const e = 1 - 0.002516 * t;
  let sum = MOON_TERMS.reduce((total, [a, b, c, g, size]) => total + size * e ** Math.abs(b) * sin(a * d + b * m + c * mm + g * f), 0);
  sum += 3958 * sin(119.75 + 131.849 * t) + 1962 * sin(mean - f) + 318 * sin(53.09 + 479264.29 * t);
  return mod(mean + sum / 1e6 - 0.00478 * sin(125.04 - 1934.136 * t), 360);
}

export const sunLongitude = (ms) => sunPosition(ms).longitude;
const ayanamsa = (ms) => 23.8531 + 1.396971 * centuries(ms);
const sunSidereal = (ms) => mod(sunLongitude(ms) - ayanamsa(ms), 360);
const moonSidereal = (ms) => mod(moonLongitude(ms) - ayanamsa(ms), 360);
const elongation = (ms) => mod(moonLongitude(ms) - sunLongitude(ms), 360);

/** Sunrise and sunset (ms) for a calendar date "YYYY-MM-DD", or null where the sun does not rise or set. */
export function sunTimes(key, lat, lon) {
  const noon = Date.parse(`${key}T12:00:00Z`) - lon * 4 * 60000;
  const { mean, longitude, t } = sunPosition(noon);
  const tilt = 23.439291 - 0.013004 * t;
  const declination = Math.asin(sin(tilt) * sin(longitude)) / RAD;
  const ascension = Math.atan2(Math.cos(tilt * RAD) * sin(longitude), Math.cos(longitude * RAD)) / RAD;
  const equation = mod(mean - 0.0057183 - ascension + 180, 360) - 180;
  const transit = noon - equation * 4 * 60000;
  const cosHour = (sin(-0.833) - sin(lat) * sin(declination)) / (Math.cos(lat * RAD) * Math.cos(declination * RAD));
  if (Math.abs(cosHour) > 1) return null;
  const half = (Math.acos(cosHour) / RAD) * 4 * 60000;
  return { rise: transit - half, set: transit + half };
}

// The moment an ever-increasing angle leaves the division it is in at `from`.
function endOf(angle, size, from) {
  const index = (ms) => Math.floor(angle(ms) / size);
  const start = index(from);
  let low = from;
  let high = from + 3600000;
  while (index(high) === start) { low = high; high += 3600000; }
  while (high - low > 30000) {
    const middle = (low + high) / 2;
    if (index(middle) === start) low = middle; else high = middle;
  }
  return high;
}

function newMoon(guess) {
  let ms = guess;
  for (let i = 0; i < 6; i += 1) ms -= ((mod(elongation(ms) + 180, 360) - 180) / 12.19) * DAY;
  return ms;
}

const TITHIS = [['Pratipada', 'प्रतिपदा'], ['Dwitiya', 'द्वितीया'], ['Tritiya', 'तृतीया'], ['Chaturthi', 'चतुर्थी'], ['Panchami', 'पंचमी'], ['Shashthi', 'षष्ठी'], ['Saptami', 'सप्तमी'], ['Ashtami', 'अष्टमी'], ['Navami', 'नवमी'], ['Dashami', 'दशमी'], ['Ekadashi', 'एकादशी'], ['Dwadashi', 'द्वादशी'], ['Trayodashi', 'त्रयोदशी'], ['Chaturdashi', 'चतुर्दशी']];
const NAKSHATRAS = [['Ashwini', 'अश्विनी'], ['Bharani', 'भरणी'], ['Krittika', 'कृत्तिका'], ['Rohini', 'रोहिणी'], ['Mrigashira', 'मृगशिरा'], ['Ardra', 'आर्द्रा'], ['Punarvasu', 'पुनर्वसु'], ['Pushya', 'पुष्य'], ['Ashlesha', 'आश्लेषा'], ['Magha', 'मघा'], ['Purva Phalguni', 'पूर्वा फाल्गुनी'], ['Uttara Phalguni', 'उत्तरा फाल्गुनी'], ['Hasta', 'हस्त'], ['Chitra', 'चित्रा'], ['Swati', 'स्वाति'], ['Vishakha', 'विशाखा'], ['Anuradha', 'अनुराधा'], ['Jyeshtha', 'ज्येष्ठा'], ['Mula', 'मूल'], ['Purva Ashadha', 'पूर्वाषाढ़ा'], ['Uttara Ashadha', 'उत्तराषाढ़ा'], ['Shravana', 'श्रवण'], ['Dhanishta', 'धनिष्ठा'], ['Shatabhisha', 'शतभिषा'], ['Purva Bhadrapada', 'पूर्वा भाद्रपद'], ['Uttara Bhadrapada', 'उत्तरा भाद्रपद'], ['Revati', 'रेवती']];
const YOGAS = [['Vishkambha', 'विष्कम्भ'], ['Priti', 'प्रीति'], ['Ayushman', 'आयुष्मान'], ['Saubhagya', 'सौभाग्य'], ['Shobhana', 'शोभन'], ['Atiganda', 'अतिगण्ड'], ['Sukarma', 'सुकर्मा'], ['Dhriti', 'धृति'], ['Shula', 'शूल'], ['Ganda', 'गण्ड'], ['Vriddhi', 'वृद्धि'], ['Dhruva', 'ध्रुव'], ['Vyaghata', 'व्याघात'], ['Harshana', 'हर्षण'], ['Vajra', 'वज्र'], ['Siddhi', 'सिद्धि'], ['Vyatipata', 'व्यतीपात'], ['Variyana', 'वरीयान'], ['Parigha', 'परिघ'], ['Shiva', 'शिव'], ['Siddha', 'सिद्ध'], ['Sadhya', 'साध्य'], ['Shubha', 'शुभ'], ['Shukla', 'शुक्ल'], ['Brahma', 'ब्रह्म'], ['Indra', 'इन्द्र'], ['Vaidhriti', 'वैधृति']];
const KARANAS = [['Bava', 'बव'], ['Balava', 'बालव'], ['Kaulava', 'कौलव'], ['Taitila', 'तैतिल'], ['Gara', 'गर'], ['Vanija', 'वणिज'], ['Vishti (Bhadra)', 'विष्टि (भद्रा)']];
const FIXED_KARANAS = { 0: ['Kimstughna', 'किंस्तुघ्न'], 57: ['Shakuni', 'शकुनि'], 58: ['Chatushpada', 'चतुष्पाद'], 59: ['Naga', 'नाग'] };
const MONTHS = [['Chaitra', 'चैत्र'], ['Vaishakha', 'वैशाख'], ['Jyeshtha', 'ज्येष्ठ'], ['Ashadha', 'आषाढ़'], ['Shravana', 'श्रावण'], ['Bhadrapada', 'भाद्रपद'], ['Ashwin', 'आश्विन'], ['Kartika', 'कार्तिक'], ['Margashirsha', 'मार्गशीर्ष'], ['Pausha', 'पौष'], ['Magha', 'माघ'], ['Phalguna', 'फाल्गुन']];
const VARAS = [['Ravivar', 'रविवार'], ['Somvar', 'सोमवार'], ['Mangalvar', 'मंगलवार'], ['Budhvar', 'बुधवार'], ['Guruvar', 'गुरुवार'], ['Shukravar', 'शुक्रवार'], ['Shanivar', 'शनिवार']];

// Which eighth of the daytime each period takes, Sunday first.
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

/** tithi 0–29: 0–14 is the waxing (Shukla) half, 15–29 the waning (Krishna) half. */
export function tithiName(tithi) {
  if (tithi === 14) return ['Purnima', 'पूर्णिमा'];
  if (tithi === 29) return ['Amavasya', 'अमावस्या'];
  return TITHIS[tithi % 15];
}

export const tithiAt = (ms) => Math.floor(elongation(ms) / 12);

/** The lunar month at a moment: `amanta` ends at the new moon, `purnimanta` at the full moon. */
export function lunarMonth(ms) {
  const before = newMoon(ms - (elongation(ms) / 12.19) * DAY);
  const after = newMoon(before + 29.53 * DAY);
  const sign = Math.floor(sunSidereal(before) / 30);
  const index = (sign + 1) % 12;
  const adhik = sign === Math.floor(sunSidereal(after) / 30);
  const waning = tithiAt(ms) >= 15;
  return {
    index,
    adhik,
    amanta: MONTHS[index],
    purnimanta: MONTHS[waning && !adhik ? (index + 1) % 12 : index],
  };
}

export function panchang(key, lat, lon) {
  const sun = sunTimes(key, lat, lon);
  if (!sun) return null;
  const { rise, set } = sun;
  const weekday = new Date(`${key}T12:00:00Z`).getUTCDay();
  const element = (angle, size, name) => {
    const index = Math.floor(angle(rise) / size);
    const next = (index + 1) % Math.round(360 / size);
    return { index, name: name(index), ends: endOf(angle, size, rise), next: { index: next, name: name(next) } };
  };
  const yogaAngle = (ms) => mod(sunSidereal(ms) + moonSidereal(ms), 360);
  const eighth = (set - rise) / 8;
  const period = (table) => [rise + (table[weekday] - 1) * eighth, rise + table[weekday] * eighth];
  const muhurta = (set - rise) / 15;
  const month = lunarMonth(rise);
  const [year, gregorianMonth] = key.split('-').map(Number);

  return {
    rise,
    set,
    vara: VARAS[weekday],
    tithi: element(elongation, 12, tithiName),
    nakshatra: element(moonSidereal, 360 / 27, (i) => NAKSHATRAS[i]),
    yoga: element(yogaAngle, 360 / 27, (i) => YOGAS[i]),
    karana: element(elongation, 6, (i) => FIXED_KARANAS[i] ?? KARANAS[(i - 1) % 7]),
    month,
    // The new year begins at Chaitra Shukla Pratipada.
    vikram: year + (gregorianMonth <= 4 && month.index >= 9 ? 56 : 57),
    rahu: period(RAHU),
    yamaganda: period(YAMA),
    gulika: period(GULIKA),
    abhijit: [rise + 7 * muhurta, rise + 8 * muhurta],
    brahma: [rise - 96 * 60000, rise - 48 * 60000],
  };
}

// Each observance and the moment of the day at which its tithi must be running.
const OBSERVANCES = [
  { name: ['Ekadashi', 'एकादशी'], tithis: [10, 25], at: 'rise' },
  { name: ['Purnima', 'पूर्णिमा'], tithis: [14], at: 'rise' },
  { name: ['Amavasya', 'अमावस्या'], tithis: [29], at: 'rise' },
  { name: ['Pradosh Vrat', 'प्रदोष व्रत'], tithis: [12, 27], at: 'set' },
  // Broken at moonrise, which in this half of the month is about three hours after sunset.
  { name: ['Sankashti Chaturthi', 'संकष्टी चतुर्थी'], tithis: [18], at: 'moonrise' },
  { name: ['Masik Shivaratri', 'मासिक शिवरात्रि'], tithis: [28], at: 'midnight' },
];

/** The next date of each observance, earliest first. */
export function comingDays(key, lat, lon, span = 40) {
  const start = Date.parse(`${key}T12:00:00Z`);
  const dateAt = (i) => new Date(start + i * DAY).toISOString().slice(0, 10);
  const days = Array.from({ length: span + 3 }, (_, i) => sunTimes(dateAt(i - 1), lat, lon));
  const moment = {
    rise: (i) => days[i].rise,
    set: (i) => days[i].set,
    moonrise: (i) => days[i].set + 3 * 3600000,
    midnight: (i) => (days[i].set + days[i + 1].rise) / 2,
  };
  const found = [];
  for (const { name, tithis, at } of OBSERVANCES) {
    // days[0] is yesterday, so a tithi running on two days is counted on the first only.
    for (let i = 1; i <= span; i += 1) {
      if (!days[i - 1] || !days[i] || !days[i + 1] || !days[i + 2]) continue;
      const [before, now, after] = [i - 1, i, i + 1].map((n) => tithiAt(moment[at](n)));
      // The second test catches a short tithi that begins and ends between two such moments.
      const tithi = tithis.find((t) => (now === t && before !== t) || (now === mod(t - 1, 30) && after === mod(t + 1, 30)));
      if (tithi !== undefined) {
        found.push({ date: dateAt(i - 1), tithi, name });
        break;
      }
    }
  }
  return found.sort((a, b) => a.date.localeCompare(b.date));
}
