export type SiteNavId =
  | "home"
  | "report"
  | "positon"
  | "query-clustering"
  | "seo-pipeline"
  | "checklist"
  | "geo-aio-checklist"
  | "cluster-meta"
  | "site-audit"
  | "internal-links"
  | "wordstat-minusovka";

export type SiteNavItem = {
  id: SiteNavId;
  label: string;
  href: string;
};

export type SiteNavSection = {
  title: string;
  items: SiteNavItem[];
};

export const SITE_NAV_SECTIONS: SiteNavSection[] = [
  {
    title: "Работает",
    items: [
      { id: "home", label: "Meta Calculator", href: "/" },
      { id: "report", label: "Report", href: "/report" },
      { id: "positon", label: "Positon", href: "/positon/" },
      {
        id: "wordstat-minusovka",
        label: "Минусовка Вордстат",
        href: "/wordstat-minusovka",
      },
      { id: "checklist", label: "SEO-чеклист", href: "/checklist" },
      {
        id: "geo-aio-checklist",
        label: "GEO / AIO-аудит",
        href: "/geo-aio-checklist",
      },
      { id: "site-audit", label: "Аудит сайта", href: "/site-audit" },
      { id: "cluster-meta", label: "Meta по кластерам", href: "/cluster-meta" },
      {
        id: "internal-links",
        label: "PageRank и перелинковка",
        href: "/internal-links",
      },
    ],
  },
  {
    title: "Прорабатывается, не совсем работает, но тыкать можно",
    items: [
      {
        id: "query-clustering",
        label: "Кластеризация запросов",
        href: "/query-clustering",
      },
      { id: "seo-pipeline", label: "SEO Pipeline", href: "/seo-pipeline" },
    ],
  },
];

export const SITE_NAV_ITEMS: SiteNavItem[] = SITE_NAV_SECTIONS.flatMap(
  (section) => section.items,
);

const PATH_TO_NAV: Record<string, SiteNavId> = {
  "/": "home",
  "/report": "report",
  "/query-clustering": "query-clustering",
  "/wordstat-minusovka": "wordstat-minusovka",
  "/seo-pipeline": "seo-pipeline",
  "/checklist": "checklist",
  "/geo-aio-checklist": "geo-aio-checklist",
  "/cluster-meta": "cluster-meta",
  "/cluster-meta-report": "cluster-meta",
  "/site-audit": "site-audit",
  "/internal-links": "internal-links",
};

export function resolveActiveNavId(pathname: string): SiteNavId | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return PATH_TO_NAV[normalized] ?? null;
}

function renderNavItem(item: SiteNavItem, activeId: SiteNavId | null): string {
  const isActive = item.id === activeId;
  const activeClass = isActive ? " site-nav__link--active" : "";
  const ariaCurrent = isActive ? ' aria-current="page"' : "";

  return `
      <li class="site-nav__item">
        <a class="site-nav__link${activeClass}" href="${item.href}"${ariaCurrent}>${item.label}</a>
      </li>
    `;
}

export function renderSiteNav(activeId: SiteNavId | null): string {
  const sections = SITE_NAV_SECTIONS.map((section) => {
    const items = section.items.map((item) => renderNavItem(item, activeId)).join("");

    return `<p>${section.title}</p><ul class="site-nav__list">${items}</ul>`;
  }).join("");

  return `
    <nav class="site-nav" aria-label="SEO-инструменты" data-testid="site-nav">
      ${sections}
    </nav>
  `;
}
