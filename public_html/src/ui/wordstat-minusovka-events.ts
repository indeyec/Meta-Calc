import { parsePhrasesFromText } from "../core/parse";
import { formatMinusWordsForWordstat, toggleMinusWord } from "../core/wordstat-minus";
import {
  renderWordstatMinusovkaColumns,
  setWordstatMinusovkaFeedback,
} from "./wordstat-minusovka-render";
import type { WordstatMinusovkaSession } from "./wordstat-minusovka-session";

export type WordstatMinusovkaPageElements = {
  textarea: HTMLTextAreaElement | null;
  fileInput: HTMLInputElement | null;
  fileBtn: HTMLButtonElement | null;
  calculateBtn: HTMLButtonElement | null;
  editListBtn: HTMLButtonElement | null;
  clearSessionBtn: HTMLButtonElement | null;
  copyBtn: HTMLButtonElement | null;
  middleColumn: HTMLElement | null;
  minusColumn: HTMLElement | null;
};

export type WordstatMinusovkaPageRuntime = {
  container: HTMLElement;
  elements: WordstatMinusovkaPageElements;
  getSession: () => WordstatMinusovkaSession;
  setSession: (session: WordstatMinusovkaSession) => void;
  persist: () => void;
  renderAll: () => void;
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) {
    return false;
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.append(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Не удалось прочитать файл"));
    };
    reader.readAsText(file, "utf-8");
  });
}

export function wireWordstatMinusovkaEvents(runtime: WordstatMinusovkaPageRuntime): void {
  const { container, elements } = runtime;

  const updateCalculateButton = (): void => {
    if (!elements.calculateBtn || !elements.textarea) {
      return;
    }
    elements.calculateBtn.disabled =
      parsePhrasesFromText(elements.textarea.value).length === 0;
  };

  const syncTextareaToSession = (): void => {
    const session = runtime.getSession();
    session.phraseText = elements.textarea?.value ?? "";
    runtime.setSession(session);
    runtime.persist();
    updateCalculateButton();
  };

  elements.textarea?.addEventListener("input", syncTextareaToSession);

  elements.fileBtn?.addEventListener("click", () => {
    elements.fileInput?.click();
  });

  elements.fileInput?.addEventListener("change", async () => {
    const file = elements.fileInput?.files?.[0];
    if (!file || !elements.textarea) {
      return;
    }

    try {
      elements.textarea.value = await readTextFile(file);
      elements.textarea.dispatchEvent(new Event("input", { bubbles: true }));
      setWordstatMinusovkaFeedback(container, `Загружен файл: ${file.name}`);
    } catch {
      setWordstatMinusovkaFeedback(container, "Не удалось прочитать файл");
    } finally {
      if (elements.fileInput) {
        elements.fileInput.value = "";
      }
    }
  });

  elements.calculateBtn?.addEventListener("click", () => {
    const session = runtime.getSession();
    session.phraseText = elements.textarea?.value ?? "";
    session.mode = "result";
    runtime.setSession(session);
    runtime.persist();
    runtime.renderAll();
  });

  elements.editListBtn?.addEventListener("click", () => {
    const session = runtime.getSession();
    session.mode = "input";
    runtime.setSession(session);
    runtime.persist();
    runtime.renderAll();
  });

  elements.clearSessionBtn?.addEventListener("click", () => {
    const session = runtime.getSession();
    session.phraseText = "";
    session.minusWords = [];
    session.mode = "input";
    runtime.setSession(session);
    runtime.persist();
    runtime.renderAll();
    setWordstatMinusovkaFeedback(container, "");
  });

  elements.middleColumn?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const row = target?.closest<HTMLElement>("[data-word]");
    const word = row?.dataset.word;
    if (!word) {
      return;
    }

    const session = runtime.getSession();
    session.minusWords = toggleMinusWord(session.minusWords, word);
    runtime.setSession(session);
    runtime.persist();
    renderWordstatMinusovkaColumns(container, session.phraseText, session.minusWords);
    setWordstatMinusovkaFeedback(container, "");
  });

  elements.minusColumn?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const removeBtn = target?.closest<HTMLElement>(
      '[data-testid="wordstat-minusovka-minus-remove"]',
    );
    const row = removeBtn?.closest<HTMLElement>("[data-word]");
    const word = row?.dataset.word;
    if (!word) {
      return;
    }

    const session = runtime.getSession();
    session.minusWords = toggleMinusWord(session.minusWords, word);
    runtime.setSession(session);
    runtime.persist();
    renderWordstatMinusovkaColumns(container, session.phraseText, session.minusWords);
    setWordstatMinusovkaFeedback(container, "");
  });

  elements.copyBtn?.addEventListener("click", async () => {
    const session = runtime.getSession();
    const exportText = formatMinusWordsForWordstat(session.minusWords);
    const copied = await copyTextToClipboard(exportText);
    setWordstatMinusovkaFeedback(
      container,
      copied ? "Скопировано в буфер обмена" : "Не удалось скопировать",
    );
  });

  updateCalculateButton();
}
