import { describe, expect, it } from "vitest";
import {
  renderSiteNav,
  resolveActiveNavId,
  SITE_NAV_ITEMS,
  SITE_NAV_SECTIONS,
} from "./site-nav";

describe("site-nav", () => {
  it("defines eleven navigation items in two sections", () => {
    expect(SITE_NAV_ITEMS).toHaveLength(11);
    expect(SITE_NAV_SECTIONS).toHaveLength(2);
    expect(SITE_NAV_SECTIONS[0]?.title).toBe("Работает");
    expect(SITE_NAV_SECTIONS[0]?.items.map((item) => item.label)).toEqual([
      "Meta Calculator",
      "Report",
      "Positon",
      "Минусовка Вордстат",
      "SEO-чеклист",
      "GEO / AIO-аудит",
      "Аудит сайта",
      "Meta по кластерам",
      "PageRank и перелинковка",
    ]);
    expect(SITE_NAV_SECTIONS[1]?.title).toBe(
      "Прорабатывается, не совсем работает, но тыкать можно",
    );
    expect(SITE_NAV_SECTIONS[1]?.items.map((item) => item.label)).toEqual([
      "Кластеризация запросов",
      "SEO Pipeline",
    ]);
  });

  it("resolves active nav from pathname", () => {
    expect(resolveActiveNavId("/")).toBe("home");
    expect(resolveActiveNavId("/report")).toBe("report");
    expect(resolveActiveNavId("/site-audit")).toBe("site-audit");
    expect(resolveActiveNavId("/wordstat-minusovka")).toBe("wordstat-minusovka");
    expect(resolveActiveNavId("/cluster-meta-report")).toBe("cluster-meta");
    expect(resolveActiveNavId("/internal-links")).toBe("internal-links");
  });

  it("marks active link in navigation", () => {
    const html = renderSiteNav("site-audit");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/site-audit"');
    expect(html).toContain("site-nav__link--active");
    expect(html).toContain("<p>Работает</p>");
    expect(html).toContain(
      "<p>Прорабатывается, не совсем работает, но тыкать можно</p>",
    );
  });
});
