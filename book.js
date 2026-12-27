// The guide's contents, and a small reader for its plain-text chapter files.
const TITLES = [
  ['The word and its meaning', 'शब्द और उसका अर्थ'],
  ['The Vedas and Upanishads', 'वेद और उपनिषद'],
  ['The student’s life in the law books', 'धर्मशास्त्र में विद्यार्थी जीवन'],
  ['Yoga', 'योग'],
  ['The Gita, the epics and their examples', 'गीता, महाकाव्य और उनके आदर्श'],
  ['Buddhist and Jain paths', 'बौद्ध और जैन मार्ग'],
  ['Modern teachers', 'आधुनिक आचार्य'],
  ['The body: what is known', 'शरीर: क्या ज्ञात है'],
  ['Working with desire', 'वासना के साथ साधना'],
  ['A daily practice', 'दैनिक साधना'],
  ['Marriage, women and ordinary life', 'विवाह, स्त्रियाँ और सामान्य जीवन'],
  ['Slips, doubts and questions', 'चूक, संदेह और प्रश्न'],
  ['The Yoga Sutras, one by one', 'योग सूत्र, क्रम से'],
  ['Stories that teach', 'शिक्षा देने वाली कथाएँ'],
  ['Meditation and mantra', 'ध्यान और मंत्र'],
  ['Food and sleep', 'भोजन और नींद'],
  ['The phone and pornography', 'फ़ोन और अश्लील सामग्री'],
  ['Feelings behind the urge', 'वासना के पीछे की भावनाएँ'],
  ['The body in training', 'शरीर का अभ्यास'],
  ['Speech, sight and listening', 'वाणी, दृष्टि और श्रवण'],
  ['Study and work', 'अध्ययन और कार्य'],
  ['Taking a vow', 'व्रत लेना'],
  ['A ninety-day programme', 'नब्बे दिन का कार्यक्रम'],
  ['Verses to keep by you', 'साथ रखने योग्य वचन'],
  ['Vedanta: who is it that wants?', 'वेदांत: चाहने वाला कौन?'],
  ['The three gunas', 'तीन गुण'],
  ['Devotion', 'भक्ति'],
  ['Service and duty', 'सेवा और कर्तव्य'],
  ['What habit science adds', 'आदतों का विज्ञान'],
  ['Intense practice, safely', 'कठोर साधना, सुरक्षित रूप से'],
  ['Forty days of reflection', 'चालीस दिन का चिंतन'],
  ['More questions', 'और प्रश्न'],
  ['Glossary and index', 'शब्दावली और अनुक्रम'],
];

export const CHAPTERS = TITLES.map(([title, hindi], i) => ({ file: String(i + 1).padStart(2, '0'), title, hindi }));

// "## " heading, "### " subheading, "- " list item; blank lines separate paragraphs.
export function parseChapter(source) {
  const blocks = [];
  for (const chunk of source.replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    let paragraph = [];
    let list = null;
    const flush = () => {
      if (paragraph.length) blocks.push({ tag: 'p', text: paragraph.join(' ') });
      paragraph = [];
    };
    for (const line of lines) {
      const heading = line.match(/^(##|###|####) (.+)$/);
      if (heading) {
        flush(); list = null;
        blocks.push({ tag: `h${heading[1].length}`, text: heading[2] });
      } else if (line.startsWith('- ')) {
        flush();
        if (!list) { list = { tag: 'ul', items: [] }; blocks.push(list); }
        list.items.push(line.slice(2));
      } else {
        list = null;
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
}
