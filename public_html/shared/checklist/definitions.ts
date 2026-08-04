import type { ChecklistItemDef, ChecklistSectionDef } from "./types";

type ItemInput = {
  label: string;
  checkId?: string;
};

function auto(sectionId: string, label: string, checkId: string): ChecklistItemDef {
  const slug = checkId.replace(/\./g, "-");
  return {
    id: `${sectionId}.${slug}`,
    sectionId,
    label,
    automation: "auto",
    checkId,
  };
}

function manual(sectionId: string, label: string): ChecklistItemDef {
  const slug = label
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return {
    id: `${sectionId}.${slug}`,
    sectionId,
    label,
    automation: "manual",
  };
}

function section(
  id: string,
  title: string,
  items: ItemInput[],
): ChecklistSectionDef {
  const defs: ChecklistItemDef[] = items.map((item) =>
    item.checkId
      ? auto(id, item.label, item.checkId)
      : manual(id, item.label),
  );
  return { id, title, items: defs };
}

export const CHECKLIST_SECTIONS: ChecklistSectionDef[] = [
  section("domain", "Домен и хостинг", [
    { label: "HTTPS включен", checkId: "domain.https" },
    { label: "SSL действующий", checkId: "domain.ssl" },
    { label: "HTTP → HTTPS (301)", checkId: "domain.http-to-https" },
    { label: "www → без www (или наоборот)", checkId: "domain.www-redirect" },
    { label: "Один главный домен", checkId: "domain.single-domain" },
    { label: "Домен не находится под фильтрами" },
    { label: "Проверена история домена" },
    { label: "Надежный хостинг" },
    { label: "Время ответа сервера < 200 мс", checkId: "domain.response-time" },
    { label: "HTTP/2 или HTTP/3", checkId: "domain.http2" },
  ]),
  section("indexing", "Индексация", [
    { label: "robots.txt существует", checkId: "indexing.robots-exists" },
    { label: "robots.txt без ошибок", checkId: "indexing.robots-valid" },
    { label: "sitemap.xml создан", checkId: "indexing.sitemap-exists" },
    { label: "sitemap разбита по типам (при большом сайте)", checkId: "indexing.sitemap-split" },
    { label: "Sitemap обновляется автоматически" },
    { label: "Sitemap отправлена в Google Search Console" },
    { label: "Sitemap отправлена в Яндекс Вебмастер" },
    { label: "Нет закрытых важных страниц", checkId: "indexing.no-closed-important" },
    { label: "Проверены noindex", checkId: "indexing.noindex" },
    { label: "Проверены canonical", checkId: "indexing.canonical" },
    { label: "Нет Soft 404", checkId: "indexing.no-soft-404" },
    { label: "Нет страниц-сирот", checkId: "indexing.no-orphans" },
    { label: "Нет дублей URL", checkId: "indexing.no-duplicate-urls" },
    { label: "Проверена индексация пагинации" },
    { label: "Проверена индексация фильтров" },
  ]),
  section("architecture", "Архитектура сайта", [
    { label: "Логичная структура" },
    { label: "Глубина вложенности ≤ 3 кликов", checkId: "architecture.depth" },
    { label: "Есть хлебные крошки", checkId: "architecture.breadcrumbs" },
    { label: "Все разделы доступны из меню" },
    { label: "Нет битых внутренних ссылок", checkId: "architecture.no-broken-links" },
    { label: "Есть HTML-карта сайта", checkId: "architecture.html-sitemap" },
    { label: "URL читаемые", checkId: "architecture.readable-urls" },
    { label: "URL без лишних параметров", checkId: "architecture.no-extra-params" },
    { label: "URL в нижнем регистре", checkId: "architecture.lowercase-urls" },
    { label: "Используются дефисы", checkId: "architecture.hyphens" },
  ]),
  section("crawl-budget", "Crawl Budget", [
    { label: "Закрыты служебные разделы", checkId: "crawl.service-closed" },
    { label: "Закрыты параметры сортировки", checkId: "crawl.sort-closed" },
    { label: "Закрыты результаты поиска", checkId: "crawl.search-closed" },
    { label: "Закрыты страницы корзины", checkId: "crawl.cart-closed" },
    { label: "Закрыты личные кабинеты", checkId: "crawl.account-closed" },
    { label: "Закрыты страницы авторизации", checkId: "crawl.auth-closed" },
    { label: "Нет бесконечной генерации URL", checkId: "crawl.no-infinite-urls" },
    { label: "Нет дублей с GET-параметрами", checkId: "crawl.no-get-duplicates" },
  ]),
  section("metadata", "Метаданные", [
    { label: "У каждой страницы уникальный Title", checkId: "metadata.unique-titles" },
    { label: "Title 40–70 символов", checkId: "metadata.title-length" },
    { label: "Description уникальный", checkId: "metadata.unique-descriptions" },
    { label: "Description 120–170 символов", checkId: "metadata.description-length" },
    { label: "Только один H1", checkId: "metadata.single-h1" },
    { label: "H2–H6 используются корректно", checkId: "metadata.headings" },
    { label: "Title содержит основной запрос" },
    { label: "H1 отличается от Title", checkId: "metadata.h1-differs-title" },
    { label: "Нет пустых Description", checkId: "metadata.no-empty-description" },
  ]),
  section("content", "Контент", [
    { label: "Контент уникален" },
    { label: "Нет Thin Content", checkId: "content.thin-content" },
    { label: "Контент соответствует интенту" },
    { label: "Есть экспертность (E-E-A-T)" },
    { label: "Есть автор статьи", checkId: "content.author" },
    { label: "Есть дата публикации", checkId: "content.pub-date" },
    { label: "Есть дата обновления", checkId: "content.update-date" },
    { label: "Есть изображения", checkId: "content.images" },
    { label: "Есть видео", checkId: "content.video" },
    { label: "Есть таблицы", checkId: "content.tables" },
    { label: "Есть FAQ", checkId: "content.faq" },
    { label: "Есть CTA", checkId: "content.cta" },
    { label: "Есть перелинковка", checkId: "content.internal-links" },
    { label: "Нет переспама" },
    { label: "Используются LSI-запросы" },
  ]),
  section("images", "Изображения", [
    { label: "ALT заполнен", checkId: "images.alt" },
    { label: "Title (при необходимости)" },
    { label: "WebP/AVIF", checkId: "images.modern-format" },
    { label: "Lazy Load", checkId: "images.lazy-load" },
    { label: "Размер оптимизирован" },
    { label: "Корректные названия файлов", checkId: "images.filenames" },
    { label: "Есть sitemap для изображений", checkId: "images.sitemap" },
  ]),
  section("video", "Видео", [
    { label: "Видео индексируется", checkId: "video.indexable" },
    { label: "Есть Video Schema", checkId: "video.schema" },
    { label: "Есть превью", checkId: "video.preview" },
    { label: "Видео не тормозит страницу" },
  ]),
  section("internal-links", "Внутренняя перелинковка", [
    { label: "Есть ссылки на важные страницы", checkId: "links.important-pages" },
    { label: "Нет битых ссылок", checkId: "links.no-broken" },
    { label: "Нет ссылок на редиректы" },
    { label: "Анкоры разнообразные", checkId: "links.diverse-anchors" },
    { label: "Нет чрезмерного количества ссылок", checkId: "links.not-too-many" },
    { label: "Есть ссылки между тематическими материалами", checkId: "links.thematic" },
  ]),
  section("speed", "Скорость", [
    { label: "Core Web Vitals" },
    { label: "LCP < 2.5 сек" },
    { label: "INP < 200 мс" },
    { label: "CLS < 0.1" },
    { label: "Минификация CSS", checkId: "speed.minify-css" },
    { label: "Минификация JS", checkId: "speed.minify-js" },
    { label: "Brotli/Gzip", checkId: "speed.compression" },
    { label: "Кэширование", checkId: "speed.caching" },
    { label: "CDN", checkId: "speed.cdn" },
    { label: "Preload шрифтов", checkId: "speed.preload-fonts" },
    { label: "Lazy Load", checkId: "speed.lazy-load" },
    { label: "Оптимизация сторонних скриптов" },
  ]),
  section("mobile", "Мобильная версия", [
    { label: "Адаптивный дизайн", checkId: "mobile.viewport" },
    { label: "Нет горизонтального скролла" },
    { label: "Удобные кнопки" },
    { label: "Читаемые шрифты" },
    { label: "Нет перекрытий элементов" },
    { label: "Mobile First" },
  ]),
  section("schema", "Schema.org", [
    { label: "Organization", checkId: "schema.organization" },
    { label: "Website", checkId: "schema.website" },
    { label: "Breadcrumb", checkId: "schema.breadcrumb" },
    { label: "Article", checkId: "schema.article" },
    { label: "Product", checkId: "schema.product" },
    { label: "FAQ", checkId: "schema.faq" },
    { label: "Review", checkId: "schema.review" },
    { label: "AggregateRating", checkId: "schema.aggregate-rating" },
    { label: "LocalBusiness", checkId: "schema.local-business" },
    { label: "VideoObject", checkId: "schema.video-object" },
    { label: "Person", checkId: "schema.person" },
    { label: "Service", checkId: "schema.service" },
  ]),
  section("og", "Open Graph", [
    { label: "og:title", checkId: "og.title" },
    { label: "og:description", checkId: "og.description" },
    { label: "og:image", checkId: "og.image" },
    { label: "og:url", checkId: "og.url" },
    { label: "Twitter Card", checkId: "og.twitter" },
    { label: "Корректное превью" },
  ]),
  section("eeat", "E-E-A-T", [
    { label: 'Есть страница "О компании"', checkId: "eeat.about" },
    { label: "Есть контакты", checkId: "eeat.contacts" },
    { label: "Есть политика конфиденциальности", checkId: "eeat.privacy" },
    { label: "Есть пользовательское соглашение", checkId: "eeat.terms" },
    { label: "Есть реквизиты", checkId: "eeat.requisites" },
    { label: "Есть авторы", checkId: "eeat.authors" },
    { label: "Есть сертификаты" },
    { label: "Есть лицензии" },
    { label: "Есть отзывы", checkId: "eeat.reviews" },
    { label: "Есть кейсы", checkId: "eeat.cases" },
  ]),
  section("commercial", "Коммерческие факторы", [
    { label: "Цены", checkId: "commercial.prices" },
    { label: "Способы оплаты", checkId: "commercial.payment" },
    { label: "Доставка", checkId: "commercial.delivery" },
    { label: "Возврат", checkId: "commercial.return" },
    { label: "Гарантия", checkId: "commercial.warranty" },
    { label: "Контакты", checkId: "commercial.contacts" },
    { label: "Онлайн-чат", checkId: "commercial.chat" },
    { label: "Форма заявки", checkId: "commercial.form" },
    { label: "Телефон", checkId: "commercial.phone" },
    { label: "Email", checkId: "commercial.email" },
  ]),
  section("security", "Безопасность", [
    { label: "SSL", checkId: "security.ssl" },
    { label: "HSTS", checkId: "security.hsts" },
    { label: "CSP", checkId: "security.csp" },
    { label: "X-Frame-Options", checkId: "security.x-frame" },
    { label: "Referrer Policy", checkId: "security.referrer" },
    { label: "Нет Mixed Content", checkId: "security.no-mixed-content" },
    { label: "Регулярные обновления CMS" },
  ]),
  section("analytics", "Аналитика", [
    { label: "Google Analytics 4", checkId: "analytics.ga4" },
    { label: "Google Search Console" },
    { label: "Яндекс Метрика", checkId: "analytics.yandex-metrika" },
    { label: "Яндекс Вебмастер" },
    { label: "Настроены цели" },
    { label: "Enhanced Ecommerce" },
    { label: "Call Tracking" },
    { label: "Отслеживание событий" },
  ]),
  section("external-seo", "Внешнее SEO", [
    { label: "Проверены обратные ссылки" },
    { label: "Проверены анкоры" },
    { label: "Нет токсичных ссылок" },
    { label: "Есть брендовые ссылки" },
    { label: "Есть тематические ссылки" },
    { label: "Есть естественный прирост ссылок" },
  ]),
  section("local-seo", "Локальное SEO", [
    { label: "Карточка Google Business Profile" },
    { label: "Карточка Яндекс Бизнес" },
    { label: "Единый NAP" },
    { label: "Отзывы" },
    { label: "Фото" },
    { label: "Карта", checkId: "local.map" },
    { label: "Local Schema", checkId: "local.schema" },
  ]),
  section("ai-seo", "AI SEO / GEO", [
    { label: "Контент отвечает на конкретные вопросы пользователей" },
    { label: "На странице есть краткое резюме (TL;DR)", checkId: "ai.tldr" },
    { label: 'Используется структура "вопрос — ответ"', checkId: "ai.qa-structure" },
    { label: "Есть блок FAQ", checkId: "ai.faq" },
    { label: "Факты подкреплены источниками", checkId: "ai.sources" },
    { label: "Контент разбит на небольшие логические блоки", checkId: "ai.blocks" },
    { label: "Используются списки и таблицы", checkId: "ai.lists-tables" },
    { label: "Указаны автор и его компетенции", checkId: "ai.author-expertise" },
    { label: "Есть ссылки на первоисточники", checkId: "ai.source-links" },
    { label: "Контент регулярно обновляется" },
  ]),
  section("final", "Финальная проверка", [
    { label: "Нет 404", checkId: "final.no-404" },
    { label: "Нет 500", checkId: "final.no-500" },
    { label: "Нет цепочек редиректов", checkId: "final.no-redirect-chains" },
    { label: "Нет циклических редиректов", checkId: "final.no-cyclic-redirects" },
    { label: "Нет дублей", checkId: "final.no-duplicates" },
    { label: "Нет проблем с индексацией" },
    { label: "Проверены Core Web Vitals" },
    { label: "Проверены позиции" },
    { label: "Проверена видимость" },
    { label: "Проверена органическая посещаемость" },
    { label: "Проверены конверсии" },
  ]),
];

export const CHECKLIST_ITEMS: ChecklistItemDef[] = CHECKLIST_SECTIONS.flatMap(
  (s) => s.items,
);
