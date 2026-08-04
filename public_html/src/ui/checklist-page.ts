import type { ChecklistAuditResult, ChecklistStatus } from "../../shared/checklist/types";
import {
  ChecklistApiError,
  downloadChecklistReport,
  runChecklistAudit,
} from "../api/checklist-client";
import { renderPageShell } from "./page-shell";
import { injectAppStyles } from "./styles";

export const CHECKLIST_SELECTORS = {
  root: '[data-testid="checklist-page"]',
  siteUrl: '[data-testid="checklist-site-url"]',
  runBtn: '[data-testid="checklist-run-btn"]',
  progress: '[data-testid="checklist-progress"]',
  error: '[data-testid="checklist-error"]',
  summary: '[data-testid="checklist-summary"]',
  sections: '[data-testid="checklist-sections"]',
  filter: '[data-testid="checklist-filter"]',
  downloadPdfBtn: '[data-testid="checklist-download-pdf-btn"]',
} as const;

const STATUS_LABELS: Record<ChecklistStatus, string> = {
  pass: "Пройдено",
  fail: "Не пройдено",
  warning: "Предупреждение",
  manual: "Вручную",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSummary(result: ChecklistAuditResult): string {
  const { summary } = result;
  return `
    <div class="checklist-summary__grid">
      <div class="checklist-summary__item checklist-summary__item--pass">
        <span class="checklist-summary__value">${summary.pass}</span>
        <span class="checklist-summary__label">Пройдено</span>
      </div>
      <div class="checklist-summary__item checklist-summary__item--fail">
        <span class="checklist-summary__value">${summary.fail}</span>
        <span class="checklist-summary__label">Не пройдено</span>
      </div>
      <div class="checklist-summary__item checklist-summary__item--warning">
        <span class="checklist-summary__value">${summary.warning}</span>
        <span class="checklist-summary__label">Предупреждения</span>
      </div>
      <div class="checklist-summary__item checklist-summary__item--manual">
        <span class="checklist-summary__value">${summary.manual}</span>
        <span class="checklist-summary__label">Вручную</span>
      </div>
    </div>
    <p class="checklist-summary__meta">
      Всего пунктов: ${summary.total} · Проверено: ${new Date(result.checkedAt).toLocaleString("ru-RU")}
    </p>
  `;
}

function renderAffectedUrls(urls: string[]): string {
  if (urls.length === 0) {
    return "";
  }

  const items = urls
    .map(
      (url) =>
        `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a></li>`,
    )
    .join("");

  return `<ul class="checklist-item__urls">${items}</ul>`;
}

function renderSections(
  result: ChecklistAuditResult,
  issuesOnly: boolean,
): string {
  return result.sections
    .map((section) => {
      const items = issuesOnly
        ? section.items.filter((item) => item.status !== "pass")
        : section.items;

      if (items.length === 0) {
        return "";
      }

      const itemsHtml = items
        .map(
          (item) => `
        <li class="checklist-item checklist-item--${item.status}">
          <span class="checklist-item__badge">${STATUS_LABELS[item.status]}</span>
          <div class="checklist-item__body">
            <p class="checklist-item__title">${escapeHtml(item.label)}</p>
            ${
              item.message
                ? `<p class="checklist-item__details">${escapeHtml(item.message)}</p>`
                : ""
            }
            ${
              item.affectedUrls?.length
                ? renderAffectedUrls(item.affectedUrls)
                : ""
            }
          </div>
        </li>
      `,
        )
        .join("");

      return `
        <section class="checklist-section">
          <h3 class="checklist-section__title">${escapeHtml(section.title)}</h3>
          <ul class="checklist-section__list">${itemsHtml}</ul>
        </section>
      `;
    })
    .filter(Boolean)
    .join("");
}

import { getSiteUrlFromQuery } from "./site-url-query";
import { findOrSelectProjectBySiteUrl } from "./workspace-store";
export function initChecklistPage(container: HTMLElement): void {
  injectAppStyles();

  const initialSiteUrl = getSiteUrlFromQuery() ?? "";
  if (initialSiteUrl) {
    findOrSelectProjectBySiteUrl(initialSiteUrl);
  }

  const mainHtml = `
      <main class="checklist-page card" data-testid="checklist-page">
        <div class="panel__head">
          <h2 class="panel__title">SEO-чеклист</h2>
          <p class="panel__hint">189 пунктов проверки сайта: технические, контентные и UX-критерии.</p>
        </div>

        <label class="field-label">
          <span class="field-label__text">URL сайта</span>
          <input
            data-testid="checklist-site-url"
            class="field"
            type="url"
            inputmode="url"
            autocomplete="url"
            placeholder="https://example.com"
            value="${escapeHtml(initialSiteUrl)}"
          />
        </label>

        <div class="panel__actions">
          <button type="button" class="btn btn--primary" data-testid="checklist-run-btn">Проверить</button>
        </div>

        <p data-testid="checklist-progress" class="audit-progress" hidden aria-live="polite"></p>
        <p data-testid="checklist-error" class="audit-error" hidden role="alert"></p>

        <div class="checklist-page__toolbar">
          <label class="checklist-filter">
            <input type="checkbox" data-testid="checklist-filter" />
            <span>Только проблемы</span>
          </label>
          <button type="button" class="btn btn--primary" data-testid="checklist-download-pdf-btn" hidden disabled>Скачать PDF</button>
        </div>

        <div data-testid="checklist-summary" class="checklist-summary" hidden></div>
        <div data-testid="checklist-sections" class="checklist-sections" hidden></div>
      </main>
  `;

  container.innerHTML = renderPageShell({
    activeNav: "checklist",
    pageTitle: "SEO-чеклист",
    pageSubtitle: "Комплексная проверка сайта по чеклисту из 189 пунктов",
    mainHtml,
    testId: "checklist-page-root",
  });

  const siteUrlInput = container.querySelector<HTMLInputElement>(
    CHECKLIST_SELECTORS.siteUrl,
  );
  const runBtn = container.querySelector<HTMLButtonElement>(CHECKLIST_SELECTORS.runBtn);
  const progressEl = container.querySelector<HTMLElement>(
    CHECKLIST_SELECTORS.progress,
  );
  const errorEl = container.querySelector<HTMLElement>(CHECKLIST_SELECTORS.error);
  const summaryEl = container.querySelector<HTMLElement>(
    CHECKLIST_SELECTORS.summary,
  );
  const sectionsEl = container.querySelector<HTMLElement>(
    CHECKLIST_SELECTORS.sections,
  );
  const filterEl = container.querySelector<HTMLInputElement>(
    CHECKLIST_SELECTORS.filter,
  );
  const downloadPdfBtn = container.querySelector<HTMLButtonElement>(
    CHECKLIST_SELECTORS.downloadPdfBtn,
  );

  if (!siteUrlInput || !runBtn) {
    throw new Error("Checklist page is missing required elements");
  }

  let currentResult: ChecklistAuditResult | null = null;
  let auditInProgress = false;

  const showProgress = (message: string, visible: boolean): void => {
    if (!progressEl) {
      return;
    }
    progressEl.textContent = message;
    progressEl.hidden = !visible;
  };

  const showError = (message: string): void => {
    if (!errorEl) {
      return;
    }
    errorEl.textContent = message;
    errorEl.hidden = false;
  };

  const clearError = (): void => {
    if (!errorEl) {
      return;
    }
    errorEl.textContent = "";
    errorEl.hidden = true;
  };

  const showDownloadButton = (enabled: boolean): void => {
    if (!downloadPdfBtn) {
      return;
    }
    downloadPdfBtn.hidden = false;
    downloadPdfBtn.disabled = !enabled;
  };

  const updateRunButton = (): void => {
    runBtn.disabled =
      auditInProgress || siteUrlInput.value.trim() === "";
  };

  const renderReport = (result: ChecklistAuditResult, issuesOnly: boolean): void => {
    if (summaryEl) {
      summaryEl.innerHTML = renderSummary(result);
      summaryEl.hidden = false;
    }
    if (sectionsEl) {
      sectionsEl.innerHTML = renderSections(result, issuesOnly);
      sectionsEl.hidden = false;
    }
  };

  const runAudit = (siteUrl: string): void => {
    auditInProgress = true;
    clearError();
    if (summaryEl) {
      summaryEl.hidden = true;
    }
    if (sectionsEl) {
      sectionsEl.hidden = true;
    }
    showDownloadButton(false);
    updateRunButton();
    showProgress("Сбор данных и проверка по чеклисту…", true);

    void runChecklistAudit(siteUrl)
      .then((result) => {
        currentResult = result;
        showProgress("", false);
        renderReport(result, filterEl?.checked ?? false);
        showDownloadButton(true);
      })
      .catch((error: unknown) => {
        showProgress("", false);
        const message =
          error instanceof ChecklistApiError
            ? error.message
            : "Не удалось выполнить проверку по чеклисту";
        showError(message);
      })
      .finally(() => {
        auditInProgress = false;
        updateRunButton();
      });
  };

  downloadPdfBtn?.addEventListener("click", () => {
    if (!currentResult) {
      return;
    }

    downloadPdfBtn.disabled = true;

    void downloadChecklistReport(currentResult)
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = "checklist-report.pdf";
        link.click();
        URL.revokeObjectURL(objectUrl);
      })
      .catch((error: unknown) => {
        const message =
          error instanceof ChecklistApiError
            ? error.message
            : "Не удалось скачать PDF";
        showError(message);
      })
      .finally(() => {
        if (currentResult) {
          downloadPdfBtn.disabled = false;
        }
      });
  });

  filterEl?.addEventListener("change", () => {
    if (currentResult) {
      renderReport(currentResult, filterEl.checked);
    }
  });

  siteUrlInput.addEventListener("input", updateRunButton);

  runBtn.addEventListener("click", () => {
    const siteUrl = siteUrlInput.value.trim();
    if (siteUrl === "") {
      return;
    }
    runAudit(siteUrl);
  });

  updateRunButton();

  if (initialSiteUrl) {
    runAudit(initialSiteUrl);
  }
}
