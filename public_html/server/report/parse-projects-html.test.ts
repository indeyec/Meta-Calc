import { describe, expect, it } from "vitest";
import { normalizeSiteLabel } from "./normalize-site-label";
import { parseProjectsHtml } from "./parse-projects-html";

const SAMPLE_HTML = `
<div class="projects__item">
  <a href="/project/httpszdorovie-mcru/"><!--  <img src="/project/httpszdorovie-mcru/" alt="">  -->https://zdorovie-mc.ru</a>
  <button type="button" class="projects__remove"></button>
</div>
<div class="projects__item">
  <a href="/project/don-plazaru/">don-plaza.ru</a>
  <button type="button" class="projects__remove"></button>
</div>
<div class="projects__item">
  <a href="/project/httpsnovyijbalkon54rf/">https://новыйбалкон54.рф</a>
  <button type="button" class="projects__remove"></button>
</div>
<div class="projects__item">
  <a href="/project/test/">test</a>
  <button type="button" class="projects__remove"></button>
</div>
<div class="projects__item">
  <a href="/project/httpssarnaevkliningrf/">https:/сарнаевклининг.рф</a>
  <button type="button" class="projects__remove"></button>
</div>
`;

describe("normalizeSiteLabel", () => {
  it("adds https scheme when missing", () => {
    expect(normalizeSiteLabel("don-plaza.ru")).toBe("https://don-plaza.ru/");
  });

  it("keeps valid https url", () => {
    expect(normalizeSiteLabel("https://zdorovie-mc.ru")).toBe("https://zdorovie-mc.ru/");
  });

  it("rejects invalid labels", () => {
    expect(normalizeSiteLabel("test")).toBeNull();
    expect(normalizeSiteLabel("https:/broken")).toBeNull();
  });
});

describe("parseProjectsHtml", () => {
  it("extracts projects from projects__item blocks", () => {
    const projects = parseProjectsHtml(SAMPLE_HTML);

    expect(projects).toHaveLength(4);
    expect(projects[0]).toMatchObject({
      label: "https://zdorovie-mc.ru",
      siteUrl: "https://zdorovie-mc.ru/",
      projectPath: "/project/httpszdorovie-mcru/",
    });
    expect(projects[1]).toMatchObject({
      label: "don-plaza.ru",
      siteUrl: "https://don-plaza.ru/",
      projectPath: "/project/don-plazaru/",
    });
    expect(projects[2]?.label).toBe("https://новыйбалкон54.рф");
    expect(projects[3]?.label).toBe("https:/сарнаевклининг.рф");
  });
});
