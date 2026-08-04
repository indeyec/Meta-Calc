import type { ClusterUrlSuggestion } from "../../shared/cluster-meta/types";

export const CLUSTER_META_MODAL_SELECTORS = {
  overlay: '[data-testid="cluster-meta-modal"]',
  list: '[data-testid="cluster-meta-modal-list"]',
  closeBtn: '[data-testid="cluster-meta-modal-close"]',
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderSuggestionRows(suggestions: ClusterUrlSuggestion[]): string {
  return suggestions
    .map(
      (item) => `
        <li class="cluster-meta-modal__item">
          <p class="cluster-meta-modal__cluster">${escapeHtml(item.clusterName)}</p>
          <p class="cluster-meta-modal__url">
            Для кластера «${escapeHtml(item.clusterName)}» подходит URL:
            <a href="${escapeHtml(item.suggestedUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.suggestedUrl)}</a>
          </p>
        </li>
      `,
    )
    .join("");
}

export function showClusterMetaModal(
  container: HTMLElement,
  suggestions: ClusterUrlSuggestion[],
): Promise<void> {
  if (suggestions.length === 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "cluster-meta-modal";
    overlay.setAttribute("data-testid", "cluster-meta-modal");
    overlay.innerHTML = `
      <div class="cluster-meta-modal__dialog card" role="dialog" aria-modal="true" aria-labelledby="cluster-meta-modal-title">
        <h2 id="cluster-meta-modal-title" class="cluster-meta-modal__title">Подобранные URL</h2>
        <p class="cluster-meta-modal__hint">Для кластеров без URL в таблице система подобрала наиболее подходящие страницы.</p>
        <ul class="cluster-meta-modal__list" data-testid="cluster-meta-modal-list">
          ${renderSuggestionRows(suggestions)}
        </ul>
        <div class="cluster-meta-modal__actions">
          <button type="button" class="btn btn--primary" data-testid="cluster-meta-modal-close">Закрыть</button>
        </div>
      </div>
    `;

    const close = (): void => {
      overlay.remove();
      resolve();
    };

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        close();
      }
    });

    overlay
      .querySelector<HTMLButtonElement>(CLUSTER_META_MODAL_SELECTORS.closeBtn)
      ?.addEventListener("click", close);

    container.appendChild(overlay);
  });
}
