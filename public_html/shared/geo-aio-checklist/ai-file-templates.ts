export type AiFilePageRef = {
  url: string;
  title?: string;
};

function siteHostname(siteUrl: string): string {
  try {
    return new URL(siteUrl).hostname;
  } catch {
    return "example.com";
  }
}

export function generateLlmsTxtTemplate(
  siteUrl: string,
  links: string[] = [],
): string {
  const hostname = siteHostname(siteUrl);
  const linkLines =
    links.length > 0
      ? links.map((url) => `- [${url}](${url})`).join("\n")
      : `- [Главная](${siteUrl})`;

  return `# ${hostname}

Краткое описание сайта ${hostname} для LLM-краулеров.

## Ключевые разделы

${linkLines}

## Полная версия

- [llms-full.txt](${siteUrl.replace(/\/?$/, "/")}llms-full.txt)
`;
}

export function generateAiDataJsonTemplate(siteUrl: string): string {
  const hostname = siteHostname(siteUrl);
  const payload = {
    name: hostname,
    description: "Краткое описание компании, услуг и ценностного предложения",
    services: ["Услуга 1", "Услуга 2"],
    contacts: {
      phone: "+7 (000) 000-00-00",
      email: `info@${hostname}`,
      address: "Город, адрес офиса",
      website: siteUrl,
    },
    faq: [
      {
        question: "Чем занимается компания?",
        answer: "Краткий ответ для LLM и ассистентов.",
      },
      {
        question: "Как с вами связаться?",
        answer: "Телефон, email и форма на сайте.",
      },
    ],
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function generateLlmsFullTxtTemplate(
  siteUrl: string,
  pages: AiFilePageRef[] = [],
): string {
  const hostname = siteHostname(siteUrl);
  const sections =
    pages.length > 0
      ? pages
          .map(
            (page) => `## ${page.title?.trim() || page.url}

URL: ${page.url}

[Полный текст страницы в Markdown — заголовки, списки, FAQ, контакты]
`,
          )
          .join("\n---\n\n")
      : `## Главная

URL: ${siteUrl}

[Полный текст главной страницы в Markdown]
`;

  return `# ${hostname} — полная версия для LLM

> Файл llms-full.txt: развёрнутое Markdown-описание ключевых страниц сайта.

${sections}`;
}
