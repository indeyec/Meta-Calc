import {
  buildSheetCsvExportUrl,
  parseSheetUrl,
} from "./parse-sheet-url";

export type FetchSheetCsvOptions = {
  fetcher?: typeof fetch;
};

export async function fetchSheetCsv(
  sheetUrl: string,
  options: FetchSheetCsvOptions = {},
): Promise<string> {
  const parsed = parseSheetUrl(sheetUrl);
  if (!parsed) {
    throw new Error("Некорректная ссылка на Google Таблицу");
  }

  const fetcher = options.fetcher ?? fetch;
  const exportUrl = buildSheetCsvExportUrl(parsed);
  let response = await fetcher(exportUrl, {
    headers: {
      "User-Agent": "MetaCalculator/1.0",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok && response.status === 400 && parsed.gid !== "0") {
    response = await fetcher(
      buildSheetCsvExportUrl({ ...parsed, gid: "0" }),
      {
        headers: {
          "User-Agent": "MetaCalculator/1.0",
        },
        redirect: "follow",
      },
    );
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        "Таблица недоступна. Откройте доступ «всем, у кого есть ссылка».",
      );
    }
    if (response.status === 400) {
      throw new Error(
        "Не удалось загрузить таблицу. Проверьте ссылку: откройте нужный лист, скопируйте URL из адресной строки (должен быть #gid=...) и доступ «всем, у кого есть ссылка».",
      );
    }
    throw new Error(`Не удалось загрузить таблицу (${response.status})`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("text/html")) {
    throw new Error(
      "Таблица недоступна. Откройте доступ «всем, у кого есть ссылка».",
    );
  }

  const csv = await response.text();
  if (!csv.trim()) {
    throw new Error("Таблица пуста");
  }

  return csv;
}
