const CREDIT_LINE = /^(lähde|källa|source)\s*:/i;
const BARE_SITE = /^[\w-]+(\.[\w-]+)*\.(fi|org|com|net|se|ee|io|live)\/?$/i;
const SENTENCE_BREAK = /(?<=[.!?…])\s+(?=["“”'(]?[A-ZÅÄÖÜ0-9])/u;
const LONG_PARAGRAPH = 320;
const CHUNK_TARGET = 240;

export type EventDescriptionBlocks = {
  paragraphs: string[];
  credit: string | null;
};

function chunkSentences(paragraph: string): string[] {
  if (paragraph.length <= LONG_PARAGRAPH || paragraph.includes('\n')) {
    return [paragraph];
  }
  const sentences = paragraph.split(SENTENCE_BREAK);
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > CHUNK_TARGET) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) {
    chunks.push(current);
  }
  return chunks;
}

/** Splits an event description into readable paragraphs: blank lines start a
 * new paragraph, an unbroken wall of text is cut every few sentences, and a
 * trailing source credit ("Lähde: …", a bare site name) is returned apart. */
export function eventDescriptionBlocks(text: string): EventDescriptionBlocks {
  const normalized = text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
  if (!normalized) {
    return { paragraphs: [], credit: null };
  }
  const raw = normalized
    .split(/\n\s*\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  let credit: string | null = null;
  const last = raw[raw.length - 1];
  if (
    raw.length > 1 &&
    last &&
    (CREDIT_LINE.test(last) || BARE_SITE.test(last))
  ) {
    credit = last;
    raw.pop();
  }
  return { paragraphs: raw.flatMap(chunkSentences), credit };
}

export type EventPrice =
  | { kind: 'free' }
  | { kind: 'price'; min: number; max: number | null }
  | { kind: 'label'; text: string };

const AMOUNT = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)`;
const EURO_AFTER = String.raw`(?:€|e(?=[\s,.;:)!]|$)|eur(?:oa|o|os)?(?![\p{L}]))`;
const RANGE = new RegExp(
  String.raw`${AMOUNT}\s*(?:€\s*)?[–—-]\s*${AMOUNT}\s*${EURO_AFTER}`,
  'iu',
);
const SINGLE_AFTER = new RegExp(String.raw`${AMOUNT}\s*${EURO_AFTER}`, 'iu');
const SINGLE_BEFORE = new RegExp(String.raw`€\s*${AMOUNT}`, 'iu');
const FREE = new RegExp(
  String.raw`(?:^|[^\p{L}])(vapaa pääsy|vapaa sisäänpääsy|ilmai(?:nen|seksi|nen sisäänpääsy)|maksuton|fri entré|free (?:entry|entrance|admission|of charge)|admission(?: is)? free|entry(?: is)? free)(?![\p{L}])`,
  'iu',
);

function amount(value: string): number {
  return Number(value.replace(',', '.'));
}

/** The ticket price stated in a description, `free` for free entry, or null
 * when the text names no price. */
export function eventPriceFromText(text: string): EventPrice | null {
  if (FREE.test(text)) {
    return { kind: 'free' };
  }
  const range = RANGE.exec(text);
  if (range) {
    const min = amount(range[1]);
    const max = amount(range[2]);
    if (max > min) {
      return min === 0 && max === 0
        ? { kind: 'free' }
        : { kind: 'price', min, max };
    }
  }
  const single = SINGLE_AFTER.exec(text) ?? SINGLE_BEFORE.exec(text);
  if (single) {
    const value = amount(single[1]);
    return value === 0
      ? { kind: 'free' }
      : { kind: 'price', min: value, max: null };
  }
  return null;
}

export function eventPrice(event: {
  description?: string | null;
  ticketUrl?: string | null;
  priceText?: string | null;
  isFree?: boolean | null;
}): EventPrice | null {
  if (event.isFree === true) {
    return { kind: 'free' };
  }
  const structured = event.priceText?.trim();
  if (structured) {
    const slashPrice = /^\d+(?:[.,]\d{1,2})?\s*\/\s*\d+/.test(structured);
    if (slashPrice) {
      return { kind: 'label', text: structured };
    }
    return (
      eventPriceFromText(structured) ?? { kind: 'label', text: structured }
    );
  }
  const fromText = eventPriceFromText(event.description ?? '');
  if (fromText) {
    return fromText;
  }
  if (event.isFree === false || event.ticketUrl) {
    return null;
  }
  return { kind: 'free' };
}
