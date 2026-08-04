import { parsePhrasesFromText } from "./parse.js";
import { renderColumns } from "./columns.js";
import { applyViewMode, SELECTORS } from "./layout.js";

export function initApp(container) {
  let mode = "input";
  let phraseText = "";

  const textarea = container.querySelector(SELECTORS.textarea);
  const calculateBtn = container.querySelector(SELECTORS.calculateBtn);
  const editListBtn = container.querySelector(SELECTORS.editListBtn);
  const title = container.querySelector(SELECTORS.metaTitle);
  const description = container.querySelector(SELECTORS.metaDescription);
  const keywords = container.querySelector(SELECTORS.metaKeywords);

  if (!textarea || !calculateBtn || !editListBtn) {
    throw new Error("App shell is missing required elements");
  }

  const updateCalculateButton = () => {
    const hasPhrases = parsePhrasesFromText(textarea.value).length > 0;
    calculateBtn.disabled = !hasPhrases;
  };

  const readMetaValues = () => ({
    title: container.querySelector(SELECTORS.metaTitle)?.value ?? "",
    description:
      container.querySelector(SELECTORS.metaDescription)?.value ?? "",
    keywords: container.querySelector(SELECTORS.metaKeywords)?.value ?? "",
  });

  const refreshColumnsIfResult = () => {
    if (mode !== "result") {
      return;
    }

    renderColumns(container, phraseText, readMetaValues());
  };

  const onCalculate = () => {
    phraseText = textarea.value;
    mode = "result";
    applyViewMode(container, mode);
    renderColumns(container, phraseText, readMetaValues());
  };

  const onEditList = () => {
    mode = "input";
    phraseText = textarea.value;
    applyViewMode(container, mode);
    updateCalculateButton();
  };

  textarea.addEventListener("input", updateCalculateButton);
  calculateBtn.addEventListener("click", onCalculate);
  editListBtn.addEventListener("click", onEditList);
  title?.addEventListener("input", refreshColumnsIfResult);
  description?.addEventListener("input", refreshColumnsIfResult);
  keywords?.addEventListener("input", refreshColumnsIfResult);

  updateCalculateButton();
}
