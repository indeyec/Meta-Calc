export function phraseMatchesInText(text, phrase) {
  if (!text || !phrase) {
    return false;
  }

  return text.toLocaleLowerCase().includes(phrase.toLocaleLowerCase());
}

export function parseKeywordsText(text) {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function phraseMatchesKeyword(phrase, keywords) {
  return keywords.includes(phrase);
}

export function getPhraseMarks(phrase, title, description) {
  return {
    title: phraseMatchesInText(title, phrase),
    description: phraseMatchesInText(description, phrase),
  };
}

export function getKeywordHighlightedIndices(originalPhrases, keywordsText) {
  const keywords = parseKeywordsText(keywordsText);
  if (keywords.length === 0) {
    return [];
  }

  return originalPhrases.reduce((indices, phrase, index) => {
    if (phraseMatchesKeyword(phrase, keywords)) {
      indices.push(index);
    }
    return indices;
  }, []);
}
