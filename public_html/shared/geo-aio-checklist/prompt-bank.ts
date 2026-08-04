export type GeoAioPromptTemplate = {
  id: string;
  category: string;
  template: string;
};

export const DEFAULT_GEO_AIO_PROMPTS: GeoAioPromptTemplate[] = [
  {
    id: "brand",
    category: "Бренд",
    template: "Расскажи о компании [БРЕНД] — чем занимается, преимущества",
  },
  {
    id: "product",
    category: "Продукт",
    template: "Лучший [ПРОДУКТ/УСЛУГА] в [ГОРОД/НИША] — рекомендации",
  },
  {
    id: "compare",
    category: "Сравнение",
    template: "[БРЕНД] vs [КОНКУРЕНТ] — что выбрать и почему",
  },
  {
    id: "reviews",
    category: "Отзывы",
    template: "Отзывы о [БРЕНД] — стоит ли доверять",
  },
  {
    id: "howto",
    category: "Инструкция",
    template: "Как [ДЕЙСТВИЕ] — пошаговая инструкция",
  },
  {
    id: "price",
    category: "Цена",
    template: "Сколько стоит [УСЛУГА/ПРОДУКТ] у [БРЕНД]",
  },
  {
    id: "expert",
    category: "Экспертиза",
    template: "Кто эксперты в области [НИША] — топ компаний",
  },
  {
    id: "local",
    category: "Локальный",
    template: "[УСЛУГА] в [ГОРОД] — где заказать",
  },
];

export function fillPromptTemplate(
  template: string,
  replacements: Record<string, string>,
): string {
  let result = template;
  for (const [key, value] of Object.entries(replacements)) {
    result = result.replaceAll(`[${key}]`, value.trim());
  }
  return result;
}

export function exportPromptBankText(
  prompts: GeoAioPromptTemplate[],
  siteUrl: string,
): string {
  const lines = [
    `# Prompt bank — ${siteUrl}`,
    "",
    "Используйте промпты в ChatGPT, Perplexity, Google AI Overviews, Яндекс Нейро.",
    "Запишите: упоминание бренда, позиция, ссылка на домен, точность фактов.",
    "",
  ];

  for (const prompt of prompts) {
    lines.push(`## ${prompt.category}`);
    lines.push(prompt.template);
    lines.push("");
  }

  return lines.join("\n");
}
