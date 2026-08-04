export const SELECTORS = {
  app: '[data-testid="app"]',
  inputView: '[data-testid="input-view"]',
  resultView: '[data-testid="result-view"]',
  textarea: '[data-testid="phrase-input"]',
  calculateBtn: '[data-testid="calculate-btn"]',
  editListBtn: '[data-testid="edit-list-btn"]',
  leftColumn: '[data-testid="left-column"]',
  middleColumn: '[data-testid="middle-column"]',
  metaTitle: '[data-testid="meta-title"]',
  metaDescription: '[data-testid="meta-description"]',
  metaKeywords: '[data-testid="meta-keywords"]',
};

export function applyViewMode(container, mode) {
  const inputView = container.querySelector(SELECTORS.inputView);
  const resultView = container.querySelector(SELECTORS.resultView);

  if (!inputView || !resultView) {
    return;
  }

  inputView.hidden = false;
  resultView.hidden = mode !== "result";
}
