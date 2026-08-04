import type { QueryCluster } from "../../../shared/query-clustering/types";

export const CLUSTER_TEMPLATE_VERSION = 1 as const;

export type ClusterTemplateEntry = {
  name: string;
  seeds: string[];
};

export type ClusterTemplateFile = {
  version: typeof CLUSTER_TEMPLATE_VERSION;
  clusters: ClusterTemplateEntry[];
};

export type ClusterTemplateImportResult = {
  clusters: QueryCluster[];
  errors: string[];
};

function createClusterId(index: number): string {
  return `cluster-${index + 1}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTemplateEntry(
  value: unknown,
  index: number,
): { entry: ClusterTemplateEntry | null; error: string | null } {
  if (!isRecord(value)) {
    return { entry: null, error: `Кластер ${index + 1}: ожидается объект` };
  }

  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name) {
    return { entry: null, error: `Кластер ${index + 1}: пустое имя` };
  }

  if (!Array.isArray(value.seeds)) {
    return { entry: null, error: `Кластер ${index + 1}: seeds должен быть массивом` };
  }

  const seeds = value.seeds
    .filter((seed): seed is string => typeof seed === "string")
    .map((seed) => seed.trim())
    .filter(Boolean);

  return {
    entry: { name, seeds },
    error: null,
  };
}

/**
 * Serializes cluster definitions to JSON template text.
 */
export function exportClusterTemplate(clusters: QueryCluster[]): string {
  const payload: ClusterTemplateFile = {
    version: CLUSTER_TEMPLATE_VERSION,
    clusters: clusters.map((cluster) => ({
      name: cluster.name,
      seeds: cluster.seeds,
    })),
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

/**
 * Parses cluster template JSON; generates new ids for imported clusters.
 */
export function importClusterTemplate(json: string): ClusterTemplateImportResult {
  const errors: string[] = [];
  const normalized = json.replace(/^\uFEFF/, "").trim();

  if (!normalized) {
    return { clusters: [], errors: ["Пустой JSON"] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch {
    return { clusters: [], errors: ["Некорректный JSON"] };
  }

  if (!isRecord(parsed)) {
    return { clusters: [], errors: ["Корень шаблона должен быть объектом"] };
  }

  if (parsed.version !== CLUSTER_TEMPLATE_VERSION) {
    errors.push(`Неподдерживаемая версия шаблона: ${String(parsed.version)}`);
  }

  if (!Array.isArray(parsed.clusters)) {
    return { clusters: [], errors: [...errors, "Поле clusters должно быть массивом"] };
  }

  const clusters: QueryCluster[] = [];

  parsed.clusters.forEach((item, index) => {
    const { entry, error } = parseTemplateEntry(item, index);
    if (error) {
      errors.push(error);
      return;
    }

    if (!entry) {
      return;
    }

    clusters.push({
      id: createClusterId(clusters.length),
      name: entry.name,
      seeds: entry.seeds,
    });
  });

  return { clusters, errors };
}
