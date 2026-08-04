import { injectAppStyles } from "./styles";
import { wireWordstatMinusovkaEvents } from "./wordstat-minusovka-events";
import {
  applyWordstatMinusovkaViewMode,
  renderWordstatMinusovkaColumns,
} from "./wordstat-minusovka-render";
import {
  renderWordstatMinusovkaShell,
  WORDSTAT_MINUSOVKA_SELECTORS,
} from "./wordstat-minusovka-render-shell";
import {
  loadWordstatMinusovkaSession,
  saveWordstatMinusovkaSession,
  type WordstatMinusovkaSession,
} from "./wordstat-minusovka-session";

export { WORDSTAT_MINUSOVKA_SELECTORS } from "./wordstat-minusovka-render-shell";

function collectElements(container: HTMLElement) {
  return {
    textarea: container.querySelector<HTMLTextAreaElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.textarea,
    ),
    fileInput: container.querySelector<HTMLInputElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.fileInput,
    ),
    fileBtn: container.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.fileBtn,
    ),
    calculateBtn: container.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.calculateBtn,
    ),
    editListBtn: container.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.editListBtn,
    ),
    clearSessionBtn: container.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.clearSessionBtn,
    ),
    copyBtn: container.querySelector<HTMLButtonElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.copyBtn,
    ),
    middleColumn: container.querySelector<HTMLElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.middleColumn,
    ),
    minusColumn: container.querySelector<HTMLElement>(
      WORDSTAT_MINUSOVKA_SELECTORS.minusColumn,
    ),
  };
}

export function initWordstatMinusovkaPage(container: HTMLElement): void {
  injectAppStyles();
  container.innerHTML = renderWordstatMinusovkaShell();

  let session: WordstatMinusovkaSession = loadWordstatMinusovkaSession();
  const elements = collectElements(container);

  const runtime = {
    container,
    elements,
    get session() {
      return session;
    },
    getSession: () => session,
    setSession: (next: WordstatMinusovkaSession) => {
      session = next;
    },
    persist: () => {
      saveWordstatMinusovkaSession(session);
    },
    renderAll: () => {
      if (elements.textarea) {
        elements.textarea.value = session.phraseText;
      }

      applyWordstatMinusovkaViewMode(container, session.mode);

      if (session.mode === "result") {
        renderWordstatMinusovkaColumns(
          container,
          session.phraseText,
          session.minusWords,
        );
      }
    },
  };

  wireWordstatMinusovkaEvents(runtime);
  runtime.renderAll();
}
