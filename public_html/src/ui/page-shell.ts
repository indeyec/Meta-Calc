import { renderSiteNav, resolveActiveNavId, type SiteNavId } from "./site-nav";

export type PageShellOptions = {
  activeNav?: SiteNavId | null;
  pageTitle: string;
  pageSubtitle?: string;
  subtitleTestId?: string;
  mainHtml: string;
  testId?: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderPageShell(options: PageShellOptions): string {
  const activeNav =
    options.activeNav === undefined
      ? resolveActiveNavId(window.location.pathname)
      : options.activeNav;
  const subtitle = options.pageSubtitle
    ? `<p class="page-header__subtitle"${options.subtitleTestId ? ` data-testid="${options.subtitleTestId}"` : ""}>${escapeHtml(options.pageSubtitle)}</p>`
    : "";
  const pageAttr = options.testId ? ` data-testid="${options.testId}"` : "";

  return `
    <div class="page"${pageAttr}>
      <header class="page-header">
        <div class="page-header__top">
          <a class="page-header__brand" href="/" data-testid="page-header-home-link">
            <span class="page-header__logo" aria-hidden="true">MC</span>
            <div>
              <p class="page-header__product">Meta Calculator</p>
              <h1 class="page-header__title">${escapeHtml(options.pageTitle)}</h1>
              ${subtitle}
            </div>
          </a>
        </div>
        ${renderSiteNav(activeNav)}
      </header>

      ${options.mainHtml}

      <footer class="page-footer">
        <p>Калькулятор и аудит сайта · PDF-отчёты</p>
      </footer>
    </div>
  `;
}
