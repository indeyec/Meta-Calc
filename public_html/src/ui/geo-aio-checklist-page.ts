import type {
  GeoAioAuditResult,
  GeoAioGrade,
  GeoAioManualState,
  GeoAioMarkdownMirror,
  GeoAioStatus,
} from "../../shared/geo-aio-checklist/types";
import { buildTotalScore } from "../../shared/geo-aio-checklist/scoring";
import { getManualHint } from "../../shared/geo-aio-checklist/manual-hints";
import {
  DEFAULT_GEO_AIO_PROMPTS,
  exportPromptBankText,
  type GeoAioPromptTemplate,
} from "../../shared/geo-aio-checklist/prompt-bank";
import {
  GeoAioApiError,
  downloadGeoAioReport,
  generateAiDataJsonTemplate,
  generateLlmsFullTxtTemplate,
  generateLlmsTxtTemplate,
  runGeoAioAudit,
} from "../api/geo-aio-client";
import { renderPageShell } from "./page-shell";
import { injectAppStyles } from "./styles";

export const GEO_AIO_SELECTORS = {
  root: '[data-testid="geo-aio-page"]',
  siteUrl: '[data-testid="geo-aio-site-url"]',
  runBtn: '[data-testid="geo-aio-run-btn"]',
  progress: '[data-testid="geo-aio-progress"]',
  error: '[data-testid="geo-aio-error"]',
  summary: '[data-testid="geo-aio-summary"]',
  p0Issues: '[data-testid="geo-aio-p0-issues"]',
  sections: '[data-testid="geo-aio-sections"]',
  filterIssues: '[data-testid="geo-aio-filter-issues"]',
  filterP0: '[data-testid="geo-aio-filter-p0"]',
  downloadPdfBtn: '[data-testid="geo-aio-download-pdf-btn"]',
  llmFiles: '[data-testid="geo-aio-llm-files"]',
  downloadLlmsBtn: '[data-testid="geo-aio-download-llms-btn"]',
  downloadAiDataBtn: '[data-testid="geo-aio-download-ai-data-btn"]',
  downloadLlmsFullBtn: '[data-testid="geo-aio-download-llms-full-btn"]',
  markdownMirrors: '[data-testid="geo-aio-md-mirrors"]',
  promptBank: '[data-testid="geo-aio-prompt-bank"]',
  downloadPromptsBtn: '[data-testid="geo-aio-download-prompts-btn"]',
} as const;

const STATUS_LABELS: Record<GeoAioStatus, string> = {
  pass: "Пройдено",
  fail: "Не пройдено",
  warning: "Предупреждение",
  manual: "Вручную",
};

const GRADE_LABELS: Record<GeoAioGrade, string> = {
  good: "Хорошо",
  medium: "Средне",
  critical: "Критично",
};

const MANUAL_STORAGE_PREFIX = "geo-aio-manual:";
const PROMPT_BANK_STORAGE_PREFIX = "geo-aio-prompts:";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadManualState(siteUrl: string): GeoAioManualState {
  try {
    const raw = localStorage.getItem(`${MANUAL_STORAGE_PREFIX}${siteUrl}`);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as GeoAioManualState;
  } catch {
    return {};
  }
}

function saveManualState(siteUrl: string, state: GeoAioManualState): void {
  localStorage.setItem(`${MANUAL_STORAGE_PREFIX}${siteUrl}`, JSON.stringify(state));
}

function loadPromptBank(siteUrl: string): GeoAioPromptTemplate[] {
  try {
    const raw = localStorage.getItem(`${PROMPT_BANK_STORAGE_PREFIX}${siteUrl}`);
    if (!raw) {
      return DEFAULT_GEO_AIO_PROMPTS.map((item) => ({ ...item }));
    }
    return JSON.parse(raw) as GeoAioPromptTemplate[];
  } catch {
    return DEFAULT_GEO_AIO_PROMPTS.map((item) => ({ ...item }));
  }
}

function savePromptBank(siteUrl: string, prompts: GeoAioPromptTemplate[]): void {
  localStorage.setItem(`${PROMPT_BANK_STORAGE_PREFIX}${siteUrl}`, JSON.stringify(prompts));
}

function applyManualToResult(
  result: GeoAioAuditResult,
  manualState: GeoAioManualState,
): GeoAioAuditResult {
  const sections = result.sections.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      if (item.automation !== "manual") {
        return item;
      }
      const checked = manualState[item.id] === true;
      return {
        ...item,
        status: checked ? ("pass" as const) : ("manual" as const),
        earnedPoints: checked ? item.weight : 0,
        message: checked ? "Отмечено вручную" : item.message,
      };
    }),
  }));

  const items = sections.flatMap((section) => section.items);
  const autoItems = items.filter((item) => item.automation === "auto");
  const totalScore = buildTotalScore(items, manualState);

  const summary = { pass: 0, fail: 0, warning: 0, manual: 0, total: 0 };
  for (const item of items) {
    summary.total += 1;
    summary[item.status] += 1;
  }

  return {
    ...result,
    sections,
    summary,
    autoScore: buildTotalScore(
      autoItems.map((item) => ({ ...item, automation: "auto" as const })),
      {},
    ),
    totalScoreMax: totalScore,
  };
}

function renderScoreBlock(label: string, earned: number, max: number, grade: GeoAioGrade): string {
  return `
    <div class="geo-aio-score">
      <span class="geo-aio-score__label">${label}</span>
      <span class="geo-aio-score__value">${earned} / ${max}</span>
      <span class="geo-aio-score__grade geo-aio-score__grade--${grade}">${GRADE_LABELS[grade]}</span>
    </div>
  `;
}

function renderSummary(result: GeoAioAuditResult): string {
  const { summary } = result;
  return `
    <div class="geo-aio-summary__scores">
      ${renderScoreBlock("Auto-балл", result.autoScore.earned, result.autoScore.max, result.autoScore.grade)}
      ${renderScoreBlock("Общий балл", result.totalScoreMax.earned, result.totalScoreMax.max, result.totalScoreMax.grade)}
    </div>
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
      Всего пунктов: ${summary.total} · Проверено страниц: ${result.pagesChecked} ·
      ${new Date(result.checkedAt).toLocaleString("ru-RU")}
    </p>
    <p class="panel__hint">
      <a href="/checklist">Полный SEO-чеклист (189 пунктов) →</a>
    </p>
  `;
}

function renderP0Issues(result: GeoAioAuditResult): string {
  if (result.p0Issues.length === 0) {
    return "";
  }

  const items = result.p0Issues
    .map(
      (issue) => `
      <li class="geo-aio-p0-item geo-aio-p0-item--${issue.status}">
        <span class="checklist-item__badge">${STATUS_LABELS[issue.status]}</span>
        <span>${escapeHtml(issue.label)}</span>
        ${issue.message ? `<span class="checklist-item__details"> — ${escapeHtml(issue.message)}</span>` : ""}
      </li>
    `,
    )
    .join("");

  return `
    <section class="geo-aio-p0" data-testid="geo-aio-p0-issues">
      <h3 class="checklist-section__title">План исправлений P0</h3>
      <ul class="geo-aio-p0__list">${items}</ul>
    </section>
  `;
}

function renderSections(
  result: GeoAioAuditResult,
  issuesOnly: boolean,
  p0Only: boolean,
  manualState: GeoAioManualState,
): string {
  return result.sections
    .map((section) => {
      const items = section.items.filter((item) => {
        if (p0Only && item.priority !== "P0") {
          return false;
        }
        if (issuesOnly && item.status === "pass") {
          return false;
        }
        return true;
      });

      if (items.length === 0) {
        return "";
      }

      const itemsHtml = items
        .map((item) => {
          const manualHint = getManualHint(item.id);
          const manualCheckbox =
            item.automation === "manual"
              ? `<label class="geo-aio-manual">
                  <input type="checkbox" data-manual-id="${escapeHtml(item.id)}" ${manualState[item.id] ? "checked" : ""} />
                  <span>Отмечено</span>
                </label>`
              : "";

          return `
        <li class="checklist-item checklist-item--${item.status}">
          <span class="geo-aio-priority geo-aio-priority--${item.priority}">${item.priority}</span>
          <span class="checklist-item__badge">${STATUS_LABELS[item.status]}</span>
          <div class="checklist-item__body">
            <p class="checklist-item__title">${escapeHtml(item.label)}</p>
            ${
              item.message
                ? `<p class="checklist-item__details">${escapeHtml(item.message)}</p>`
                : ""
            }
            ${
              manualHint
                ? `<p class="checklist-item__hint">${escapeHtml(manualHint)}</p>`
                : ""
            }
            ${manualCheckbox}
          </div>
        </li>
      `;
        })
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

function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

function pageRefsFromResult(result: GeoAioAuditResult): Array<{ url: string; title?: string }> {
  return (result.pageUrls ?? []).map((url) => ({ url }));
}

function renderMarkdownMirrors(mirrors: GeoAioMarkdownMirror[] = []): string {
  if (mirrors.length === 0) {
    return `<p class="panel__hint">Страницы для проверки .md-зеркал не загружены.</p>`;
  }

  const foundCount = mirrors.filter((mirror) => mirror.found).length;
  const rows = mirrors
    .map((mirror) => {
      const statusLabel = mirror.found ? "Найдено" : "Нет";
      const mirrorCell = mirror.mirrorUrl
        ? `<a href="${escapeHtml(mirror.mirrorUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(mirror.mirrorUrl)}</a>`
        : "—";

      return `
        <tr>
          <td><a href="${escapeHtml(mirror.pageUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(mirror.pageUrl)}</a></td>
          <td><span class="geo-aio-md-mirror__status geo-aio-md-mirror__status--${mirror.found ? "found" : "missing"}">${statusLabel}</span></td>
          <td>${mirrorCell}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <h4 class="geo-aio-llm-files__subtitle">Markdown-зеркала страниц</h4>
    <p class="panel__hint">Проверка .md-версий: ${foundCount}/${mirrors.length} найдено (пункт LLM-05).</p>
    <div class="table-wrap">
      <table class="geo-aio-md-mirrors" data-testid="geo-aio-md-mirrors">
        <thead>
          <tr>
            <th>Страница</th>
            <th>Статус</th>
            <th>URL .md</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderLlmFilesSection(result: GeoAioAuditResult): string {
  return `
    <section class="geo-aio-llm-files card" data-testid="geo-aio-llm-files">
      <h3 class="checklist-section__title">B. Файлы для ИИ</h3>
      <p class="panel__hint">Скачайте шаблоны, заполните и разместите в корне сайта. После публикации перезапустите аудит.</p>
      <div class="panel__actions geo-aio-llm-files__actions">
        <button type="button" class="btn" data-testid="geo-aio-download-llms-btn">Шаблон llms.txt</button>
        <button type="button" class="btn" data-testid="geo-aio-download-ai-data-btn">Шаблон ai-data.json</button>
        <button type="button" class="btn" data-testid="geo-aio-download-llms-full-btn">Шаблон llms-full.txt</button>
      </div>
      ${renderMarkdownMirrors(result.markdownMirrors ?? [])}
    </section>
  `;
}

function renderPromptBank(prompts: GeoAioPromptTemplate[]): string {
  const rows = prompts
    .map(
      (prompt, index) => `
      <div class="geo-aio-prompt" data-prompt-index="${index}">
        <label class="field-label">
          <span class="field-label__text">${escapeHtml(prompt.category)}</span>
          <textarea class="field geo-aio-prompt__input" rows="2" data-prompt-index="${index}">${escapeHtml(prompt.template)}</textarea>
        </label>
      </div>
    `,
    )
    .join("");

  return `
    <section class="geo-aio-prompt-bank" data-testid="geo-aio-prompt-bank">
      <h3 class="checklist-section__title">Банк промптов для ИИ-выдачи</h3>
      <p class="panel__hint">Шаблоны для ручной проверки в ChatGPT, Perplexity, Google AI Overviews, Яндекс Нейро. Замените [БРЕНД], [НИША] и др.</p>
      <div class="geo-aio-prompt-bank__list">${rows}</div>
      <div class="panel__actions">
        <button type="button" class="btn" data-testid="geo-aio-download-prompts-btn">Скачать prompt bank (.txt)</button>
      </div>
    </section>
  `;
}

import { getSiteUrlFromQuery } from "./site-url-query";
import { findOrSelectProjectBySiteUrl } from "./workspace-store";

export function initGeoAioChecklistPage(container: HTMLElement): void {
  injectAppStyles();

  const initialSiteUrl = getSiteUrlFromQuery() ?? "";
  if (initialSiteUrl) {
    findOrSelectProjectBySiteUrl(initialSiteUrl);
  }

  const mainHtml = `
      <main class="checklist-page card geo-aio-page" data-testid="geo-aio-page">
        <div class="panel__head">
          <h2 class="panel__title">GEO / AEO / AIO-аудит</h2>
          <p class="panel__hint">Проверка готовности сайта к ИИ-поиску (GEO, AEO, AI Overviews).</p>
        </div>

        <label class="field-label">
          <span class="field-label__text">URL сайта</span>
          <input
            data-testid="geo-aio-site-url"
            class="field"
            type="url"
            inputmode="url"
            autocomplete="url"
            placeholder="https://example.com"
            value="${escapeHtml(initialSiteUrl)}"
          />
        </label>

        <div class="panel__actions">
          <button type="button" class="btn btn--primary" data-testid="geo-aio-run-btn">Проверить</button>
        </div>

        <p data-testid="geo-aio-progress" class="audit-progress" hidden aria-live="polite"></p>
        <p data-testid="geo-aio-error" class="audit-error" hidden role="alert"></p>

        <div class="checklist-page__toolbar">
          <label class="checklist-filter">
            <input type="checkbox" data-testid="geo-aio-filter-issues" />
            <span>Только проблемы</span>
          </label>
          <label class="checklist-filter">
            <input type="checkbox" data-testid="geo-aio-filter-p0" />
            <span>Только P0</span>
          </label>
          <button type="button" class="btn btn--primary" data-testid="geo-aio-download-pdf-btn" hidden disabled>Скачать PDF</button>
        </div>

        <div data-testid="geo-aio-summary" class="checklist-summary geo-aio-summary" hidden></div>
        <div data-testid="geo-aio-llm-files-host"></div>
        <div data-testid="geo-aio-p0-issues"></div>
        <div data-testid="geo-aio-prompt-bank-host"></div>
        <div data-testid="geo-aio-sections" class="checklist-sections" hidden></div>
      </main>
  `;

  container.innerHTML = renderPageShell({
    activeNav: "geo-aio-checklist",
    pageTitle: "GEO / AIO-аудит",
    pageSubtitle: "Проверка сайта по чеклисту GEO / AEO / AIO",
    mainHtml,
    testId: "geo-aio-page-root",
  });

  const siteUrlInput = container.querySelector<HTMLInputElement>(
    GEO_AIO_SELECTORS.siteUrl,
  );
  const runBtn = container.querySelector<HTMLButtonElement>(GEO_AIO_SELECTORS.runBtn);
  const progressEl = container.querySelector<HTMLElement>(GEO_AIO_SELECTORS.progress);
  const errorEl = container.querySelector<HTMLElement>(GEO_AIO_SELECTORS.error);
  const summaryEl = container.querySelector<HTMLElement>(GEO_AIO_SELECTORS.summary);
  const p0IssuesEl = container.querySelector<HTMLElement>(GEO_AIO_SELECTORS.p0Issues);
  const llmFilesHost = container.querySelector<HTMLElement>(
    '[data-testid="geo-aio-llm-files-host"]',
  );
  const promptBankHost = container.querySelector<HTMLElement>(
    '[data-testid="geo-aio-prompt-bank-host"]',
  );
  const sectionsEl = container.querySelector<HTMLElement>(GEO_AIO_SELECTORS.sections);
  const filterIssuesEl = container.querySelector<HTMLInputElement>(
    GEO_AIO_SELECTORS.filterIssues,
  );
  const filterP0El = container.querySelector<HTMLInputElement>(GEO_AIO_SELECTORS.filterP0);
  const downloadPdfBtn = container.querySelector<HTMLButtonElement>(
    GEO_AIO_SELECTORS.downloadPdfBtn,
  );

  if (!siteUrlInput || !runBtn) {
    throw new Error("GEO/AIO page is missing required elements");
  }

  let rawResult: GeoAioAuditResult | null = null;
  let manualState: GeoAioManualState = {};
  let promptBank: GeoAioPromptTemplate[] = [];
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

  const getDisplayResult = (): GeoAioAuditResult | null => {
    if (!rawResult) {
      return null;
    }
    return applyManualToResult(rawResult, manualState);
  };

  const showDownloadButtons = (enabled: boolean): void => {
    if (downloadPdfBtn) {
      downloadPdfBtn.hidden = false;
      downloadPdfBtn.disabled = !enabled;
    }
  };

  const bindLlmFileDownloads = (): void => {
    if (!llmFilesHost) {
      return;
    }

    llmFilesHost.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || !rawResult) {
        return;
      }

      const pageRefs = pageRefsFromResult(rawResult);

      if (target.dataset.testid === "geo-aio-download-llms-btn") {
        downloadTextFile(
          "llms.txt",
          generateLlmsTxtTemplate(rawResult.siteUrl, rawResult.pageUrls ?? []),
          "text/plain;charset=utf-8",
        );
        return;
      }

      if (target.dataset.testid === "geo-aio-download-ai-data-btn") {
        downloadTextFile(
          "ai-data.json",
          generateAiDataJsonTemplate(rawResult.siteUrl),
          "application/json;charset=utf-8",
        );
        return;
      }

      if (target.dataset.testid === "geo-aio-download-llms-full-btn") {
        downloadTextFile(
          "llms-full.txt",
          generateLlmsFullTxtTemplate(rawResult.siteUrl, pageRefs),
          "text/plain;charset=utf-8",
        );
      }
    });
  };

  bindLlmFileDownloads();

  const updateRunButton = (): void => {
    runBtn.disabled = auditInProgress || siteUrlInput.value.trim() === "";
  };

  const bindPromptBank = (): void => {
    if (!promptBankHost) {
      return;
    }

    promptBankHost.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLTextAreaElement) || !target.classList.contains("geo-aio-prompt__input")) {
        return;
      }
      if (!rawResult) {
        return;
      }
      const index = Number(target.dataset.promptIndex);
      if (Number.isNaN(index) || !promptBank[index]) {
        return;
      }
      promptBank = promptBank.map((item, itemIndex) =>
        itemIndex === index ? { ...item, template: target.value } : item,
      );
      savePromptBank(rawResult.siteUrl, promptBank);
    });

    promptBankHost.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) {
        return;
      }
      if (target.dataset.testid !== "geo-aio-download-prompts-btn" || !rawResult) {
        return;
      }
      const text = exportPromptBankText(promptBank, rawResult.siteUrl);
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "geo-aio-prompts.txt";
      link.click();
      URL.revokeObjectURL(objectUrl);
    });
  };

  bindPromptBank();

  const renderReport = (): void => {
    const result = getDisplayResult();
    if (!result) {
      return;
    }

    if (summaryEl) {
      summaryEl.innerHTML = renderSummary(result);
      summaryEl.hidden = false;
    }
    if (p0IssuesEl) {
      p0IssuesEl.innerHTML = renderP0Issues(result);
    }
    if (llmFilesHost) {
      llmFilesHost.innerHTML = renderLlmFilesSection(result);
    }
    if (promptBankHost) {
      promptBankHost.innerHTML = renderPromptBank(promptBank);
    }
    if (sectionsEl) {
      sectionsEl.innerHTML = renderSections(
        result,
        filterIssuesEl?.checked ?? false,
        filterP0El?.checked ?? false,
        manualState,
      );
      sectionsEl.hidden = false;

      sectionsEl.querySelectorAll<HTMLInputElement>("input[data-manual-id]").forEach((input) => {
        input.addEventListener("change", () => {
          const itemId = input.dataset.manualId;
          if (!itemId || !rawResult) {
            return;
          }
          manualState = { ...manualState, [itemId]: input.checked };
          saveManualState(rawResult.siteUrl, manualState);
          renderReport();
        });
      });
    }
  };

  const runAudit = (siteUrl: string): void => {
    auditInProgress = true;
    clearError();
    if (summaryEl) {
      summaryEl.hidden = true;
    }
    if (p0IssuesEl) {
      p0IssuesEl.innerHTML = "";
    }
    if (llmFilesHost) {
      llmFilesHost.innerHTML = "";
    }
    if (promptBankHost) {
      promptBankHost.innerHTML = "";
    }
    if (sectionsEl) {
      sectionsEl.hidden = true;
    }
    showDownloadButtons(false);
    updateRunButton();
    showProgress("Сбор данных и GEO/AIO-проверка…", true);

    void runGeoAioAudit(siteUrl)
      .then((result) => {
        rawResult = result;
        manualState = loadManualState(result.siteUrl);
        promptBank = loadPromptBank(result.siteUrl);
        showProgress("", false);
        renderReport();
        showDownloadButtons(true);
      })
      .catch((error: unknown) => {
        showProgress("", false);
        const message =
          error instanceof GeoAioApiError || error instanceof Error
            ? error.message
            : "Не удалось выполнить GEO/AIO-аудит";
        showError(message);
      })
      .finally(() => {
        auditInProgress = false;
        updateRunButton();
      });
  };

  downloadPdfBtn?.addEventListener("click", () => {
    const result = getDisplayResult();
    if (!result) {
      return;
    }

    downloadPdfBtn.disabled = true;

    void downloadGeoAioReport(result)
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = "geo-aio-report.pdf";
        link.click();
        URL.revokeObjectURL(objectUrl);
      })
      .catch((error: unknown) => {
        const message =
          error instanceof GeoAioApiError
            ? error.message
            : "Не удалось скачать PDF";
        showError(message);
      })
      .finally(() => {
        if (rawResult) {
          downloadPdfBtn.disabled = false;
        }
      });
  });

  filterIssuesEl?.addEventListener("change", renderReport);
  filterP0El?.addEventListener("change", renderReport);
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
