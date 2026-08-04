export function parsePhrasesFromText(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function extractWordsFromText(text) {
  const words = [];

  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    for (const word of trimmed.split(/\s+/)) {
      if (word.length > 0) {
        words.push(word);
      }
    }
  }

  return words;
}

function rankByFrequency(items) {
  const counts = new Map();
  const firstIndex = new Map();

  items.forEach((item, index) => {
    counts.set(item, (counts.get(item) ?? 0) + 1);
    if (!firstIndex.has(item)) {
      firstIndex.set(item, index);
    }
  });

  return [...counts.entries()]
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return firstIndex.get(a.text) - firstIndex.get(b.text);
    });
}

export function computePhraseResult(text) {
  return {
    originalPhrases: parsePhrasesFromText(text),
    rankedPhrases: rankByFrequency(extractWordsFromText(text)),
  };
}
