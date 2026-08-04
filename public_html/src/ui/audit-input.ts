import type { PhraseWithFrequency } from "../core/parse";

export const AUDIT_INPUT_SELECTORS = {
  auditInputPanel: '[data-testid="audit-input-panel"]',
  auditPhraseInput: '[data-testid="audit-phrase-input"]',
  auditPhrasePreview: '[data-testid="audit-phrase-preview"]',
  pageUrl: '[data-testid="audit-page-url"]',
  pageAuditBtn: '[data-testid="page-audit-btn"]',
  gapAuditBtn: '[data-testid="gap-audit-btn"]',
  siteQualityAuditBtn: '[data-testid="site-quality-audit-btn"]',
} as const;

function formatFrequency(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return value.toLocaleString("ru-RU");
}

function sortByFrequency(items: PhraseWithFrequency[]): PhraseWithFrequency[] {
  return [...items].sort((left, right) => {
    const leftFreq = left.frequency ?? -1;
    const rightFreq = right.frequency ?? -1;
    if (rightFreq !== leftFreq) {
      return rightFreq - leftFreq;
    }
    return 0;
  });
}

export function renderAuditPhrasePreview(
  container: HTMLElement,
  items: PhraseWithFrequency[],
): void {
  const preview = container.querySelector<HTMLElement>(
    AUDIT_INPUT_SELECTORS.auditPhrasePreview,
  );
  if (!preview) {
    return;
  }

  if (items.length === 0) {
    preview.hidden = true;
    preview.innerHTML = "";
    return;
  }

  const rows = sortByFrequency(items)
    .map(
      (item) => `
        <li class="audit-phrase-preview__item">
          <span class="audit-phrase-preview__phrase">${escapeHtml(item.phrase)}</span>
          <span class="audit-phrase-preview__freq">${formatFrequency(item.frequency)}</span>
        </li>
      `,
    )
    .join("");

  preview.hidden = false;
  preview.innerHTML = `
    <header class="audit-phrase-preview__head">
      <span>Фраза</span>
      <span>Частотность</span>
    </header>
    <ul class="audit-phrase-preview__list" aria-label="Превью фраз с частотностью">
      ${rows}
    </ul>
  `;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
