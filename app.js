const STORAGE_KEY = "pluma-story";
const LIBRARY_KEY = "pluma-library";
const DOCUMENT_PREFIX = "pluma-document-";
const SETTINGS_KEY = "pluma-settings";
const SOUND_KEY = "pluma-sound-enabled";

const editor = document.querySelector("#story");
const wordCount = document.querySelector("#word-count");
const saveStatus = document.querySelector("#save-status");
const saveStatusText = document.querySelector("#save-status-text");
const settingsPanel = document.querySelector("#settings-panel");
const exportButton = document.querySelector("#export-button");
const exportMenu = document.querySelector("#export-menu");
const printTitle = document.querySelector("#print-title");
const printContent = document.querySelector("#print-content");
const libraryPanel = document.querySelector("#library-panel");
const appShell = document.querySelector(".app-shell");
const libraryButton = document.querySelector("#library-button");
const closeLibraryButton = document.querySelector("#close-library");
const newStoryButton = document.querySelector("#new-story-button");
const libraryList = document.querySelector("#library-list");
const libraryStatus = document.querySelector("#library-status");
const libraryAction = document.querySelector("#library-action");
const libraryActionTitle = document.querySelector("#library-action-title");
const libraryActionDescription = document.querySelector("#library-action-description");
const libraryActionForm = document.querySelector("#library-action-form");
const libraryActionLabel = document.querySelector("#library-action-label");
const libraryActionInput = document.querySelector("#library-action-input");
const libraryActionConfirm = document.querySelector("#library-action-confirm");
const libraryActionCancel = document.querySelector("#library-action-cancel");
const fontChoice = document.querySelector("#font-choice");
const fontSize = document.querySelector("#font-size");
const fontSizeValue = document.querySelector("#font-size-value");
const lineWidth = document.querySelector("#line-width");
const pageTab = document.querySelector("#page-tab");
const lampTab = document.querySelector("#lamp-tab");
const soundTab = document.querySelector("#sound-tab");
const writingTab = document.querySelector("#writing-tab");
const settingsTabs = [
  { name: "page", tab: pageTab, panel: document.querySelector("#page-settings") },
  { name: "lamp", tab: lampTab, panel: document.querySelector("#lamp-settings") },
  { name: "sound", tab: soundTab, panel: document.querySelector("#sound-settings") },
  { name: "writing", tab: writingTab, panel: document.querySelector("#writing-settings") }
];
const lampWarmth = document.querySelector("#lamp-warmth");
const lampBrightness = document.querySelector("#lamp-brightness");
const lampHalo = document.querySelector("#lamp-halo");
const soundMasterToggle = document.querySelector("#sound-master-toggle");
const soundVolume = document.querySelector("#sound-volume");
const soundVolumeValue = document.querySelector("#sound-volume-value");
const keySoundsToggle = document.querySelector("#key-sounds-toggle");
const bellToggle = document.querySelector("#bell-toggle");
const carriageReturnToggle = document.querySelector("#carriage-return-toggle");
const ambienceVolume = document.querySelector("#ambience-volume");
const ambienceVolumeValue = document.querySelector("#ambience-volume-value");
const ambienceChoices = [...document.querySelectorAll(".ambience-choice")];
const marginChoices = [...document.querySelectorAll(".margin-choice")];
const spellcheckToggle = document.querySelector("#spellcheck-toggle");
const selectionSuggestion = document.querySelector("#selection-suggestion");
const selectionSuggestionOriginal = document.querySelector("#selection-suggestion-original");
const selectionSuggestionText = document.querySelector("#selection-suggestion-text");
const applySelectionSuggestionButton = document.querySelector("#selection-suggestion-apply");
const dismissSelectionSuggestionButton = document.querySelector("#selection-suggestion-dismiss");
const forwardOnlyToggle = document.querySelector("#forward-only-toggle");
const writingArea = document.querySelector(".writing-area");
const machineCarriage = document.querySelector(".machine-carriage");
const soundButton = document.querySelector("#sound-button");
const caretMirror = document.createElement("div");
const caretMarker = document.createElement("span");

const fontStacks = {
  monospace: '"Courier New", Courier, monospace',
  consolas: 'Consolas, "Lucida Console", monospace',
  "lucida-console": '"Lucida Console", "Courier New", monospace',
  serif: 'Georgia, "Times New Roman", serif',
  garamond: 'Garamond, Georgia, "Times New Roman", serif',
  "sans-serif": "Arial, Helvetica, sans-serif"
};

const crc32Table = (() => {
  const table = new Uint32Array(256);
  for (let value = 0; value < table.length; value += 1) {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    table[value] = crc >>> 0;
  }
  return table;
})();

let saveTimer;
let typewriterFrame = 0;
let audioContext;
let masterGain;
let keyNoiseBuffer;
let ambientNoiseBuffer;
let ambienceSource;
let ambienceGain;
let ambienceDetailTimer;
let ambienceGeneration = 0;
let forwardOnlyValue = "";
let forwardOnlyCompositionBase = "";
let isForwardOnlyComposing = false;
let documents = [];
let activeDocumentId = "";
let libraryReady = false;
let libraryActionState = null;
let libraryActionReturnFocus = null;
let lastBellLine = "";
let activeSelectionSuggestion = null;

const paperThemes = {
  bond: {
    base: "#b9b4a9",
    glow: "236, 229, 213",
    sheet: "248, 243, 231",
    chrome: "#4b4339",
    chromeBorder: "rgba(55, 47, 39, .24)",
    mutedInk: "rgba(54, 45, 36, .55)",
    dark: false
  },
  vellum: {
    base: "#786b5d",
    glow: "215, 199, 175",
    sheet: "229, 215, 193",
    chrome: "#f0e7d9",
    chromeBorder: "rgba(255, 255, 255, .28)",
    mutedInk: "rgba(54, 45, 36, .55)",
    dark: false
  },
  vintage: {
    base: "#675442",
    glow: "194, 164, 125",
    sheet: "220, 192, 151",
    chrome: "#f3e7d4",
    chromeBorder: "rgba(255, 244, 224, .3)",
    mutedInk: "rgba(54, 41, 28, .58)",
    dark: false
  },
  night: {
    base: "#242728",
    glow: "91, 98, 99",
    sheet: "132, 138, 136",
    chrome: "#eee7db",
    chromeBorder: "rgba(255, 255, 255, .25)",
    mutedInk: "rgba(238, 232, 220, .58)",
    dark: true
  }
};

const inkColors = {
  black: { light: "#29241f", dark: "#eee8dc" },
  blue: { light: "#244d8e", dark: "#a9c6ff" },
  red: { light: "#a52d25", dark: "#ffaaa0" }
};

caretMirror.setAttribute("aria-hidden", "true");
caretMirror.style.cssText = "position:fixed;top:0;left:-10000px;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;";
caretMarker.style.cssText = "display:inline-block;width:0;overflow:hidden;";
caretMirror.append(caretMarker);
document.body.append(caretMirror);

function updateWordCount() {
  const count = countWords(editor.value);
  wordCount.textContent = `${count} ${count === 1 ? "palabra" : "palabras"}`;
}

function countWords(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function setSaveStatus(state, message) {
  saveStatus.classList.toggle("is-saving", state === "saving");
  saveStatus.classList.toggle("has-error", state === "error");
  saveStatusText.textContent = message;
}

function documentStorageKey(id) {
  return `${DOCUMENT_PREFIX}${id}`;
}

function createDocumentId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createDocument(title, content) {
  let id = createDocumentId();
  while (documents.some((document) => document.id === id)) {
    id = createDocumentId();
  }
  return {
    id,
    title,
    updatedAt: Date.now(),
    wordCount: countWords(content)
  };
}

function persistLibrary() {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify({
    version: 1,
    activeId: activeDocumentId,
    documents
  }));
}

function isValidLibrary(library) {
  if (
    !library ||
    library.version !== 1 ||
    !Array.isArray(library.documents) ||
    library.documents.length === 0 ||
    typeof library.activeId !== "string"
  ) {
    return false;
  }

  const ids = new Set();
  for (const document of library.documents) {
    if (
      !document ||
      typeof document.id !== "string" ||
      !/^[a-z0-9-]+$/i.test(document.id) ||
      typeof document.title !== "string" ||
      !document.title.trim() ||
      !Number.isFinite(document.updatedAt) ||
      Math.abs(document.updatedAt) > 8640000000000000 ||
      !Number.isInteger(document.wordCount) ||
      document.wordCount < 0 ||
      ids.has(document.id)
    ) {
      return false;
    }
    ids.add(document.id);
  }
  return ids.has(library.activeId);
}

function loadLibrary() {
  const storedLibrary = localStorage.getItem(LIBRARY_KEY);
  if (storedLibrary === null) {
    const legacyStory = localStorage.getItem(STORAGE_KEY) || "";
    const initialDocument = createDocument("Mi historia", legacyStory);
    documents = [initialDocument];
    activeDocumentId = initialDocument.id;
    localStorage.setItem(documentStorageKey(initialDocument.id), legacyStory);
    persistLibrary();
  } else {
    const library = JSON.parse(storedLibrary);
    if (!isValidLibrary(library)) {
      throw new Error("La biblioteca guardada no tiene un formato válido.");
    }
    documents = library.documents;
    activeDocumentId = library.activeId;
  }

  const content = localStorage.getItem(documentStorageKey(activeDocumentId));
  if (content === null) {
    throw new Error("No se encontró el texto de la historia activa.");
  }
  editor.value = content;
  libraryReady = true;
  renderLibrary();
}

function renderLibrary() {
  libraryList.replaceChildren();
  newStoryButton.disabled = !libraryReady;
  if (!libraryReady) {
    libraryStatus.textContent = "La biblioteca no está disponible.";
    return;
  }

  [...documents]
    .sort((first, second) => second.updatedAt - first.updatedAt)
    .forEach((storyDocument) => {
      const item = document.createElement("li");
      item.className = "library-item";
      item.dataset.active = String(storyDocument.id === activeDocumentId);

      const openButton = document.createElement("button");
      openButton.className = "story-open-button";
      openButton.type = "button";
      openButton.setAttribute("aria-current", String(storyDocument.id === activeDocumentId));
      openButton.addEventListener("click", () => switchDocument(storyDocument.id));

      const title = document.createElement("strong");
      title.textContent = storyDocument.title;
      const details = document.createElement("small");
      const wordLabel = storyDocument.wordCount === 1 ? "palabra" : "palabras";
      const dateLabel = new Intl.DateTimeFormat("es", { dateStyle: "medium" })
        .format(new Date(storyDocument.updatedAt));
      details.textContent = `${storyDocument.wordCount} ${wordLabel} · ${dateLabel}`;
      openButton.append(title, details);

      const actions = document.createElement("div");
      actions.className = "library-item-actions";
      const renameButton = document.createElement("button");
      renameButton.type = "button";
      renameButton.textContent = "Renombrar";
      renameButton.setAttribute("aria-label", `Renombrar ${storyDocument.title}`);
      renameButton.addEventListener("click", (event) => {
        openLibraryAction("rename", storyDocument.id, event.currentTarget);
      });
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Eliminar";
      deleteButton.setAttribute("aria-label", `Eliminar ${storyDocument.title}`);
      deleteButton.addEventListener("click", (event) => {
        openLibraryAction("delete", storyDocument.id, event.currentTarget);
      });
      actions.append(renameButton, deleteButton);

      item.append(openButton, actions);
      libraryList.append(item);
    });

  const count = documents.length;
  libraryStatus.textContent = `${count} ${count === 1 ? "historia guardada" : "historias guardadas"} en este dispositivo.`;
}

function openLibrary() {
  window.clearTimeout(saveTimer);
  if (libraryReady) saveStory();
  renderLibrary();
  libraryPanel.hidden = false;
  appShell.classList.add("library-open");
  closeLibraryButton.focus();
}

function closeLibrary() {
  libraryAction.hidden = true;
  libraryActionState = null;
  libraryActionReturnFocus = null;
  libraryActionInput.setCustomValidity("");
  libraryActionForm.reset();
  libraryPanel.hidden = true;
  appShell.classList.remove("library-open");
  libraryButton.focus();
}

function openLibraryAction(mode, id, returnFocus) {
  const storyDocument = documents.find((item) => item.id === id);
  if (!storyDocument) return;

  const isRename = mode === "rename";
  libraryActionState = { mode, id };
  libraryActionReturnFocus = returnFocus;
  libraryActionTitle.textContent = isRename ? "Renombrar historia" : "Eliminar historia";
  libraryActionDescription.textContent = isRename
    ? "Escribe el nuevo nombre para esta historia."
    : `¿Eliminar «${storyDocument.title}»? Esta acción no se puede deshacer.`;
  libraryActionLabel.hidden = !isRename;
  libraryActionInput.hidden = !isRename;
  libraryActionInput.required = isRename;
  libraryActionInput.value = isRename ? storyDocument.title : "";
  libraryActionInput.setCustomValidity("");
  libraryActionConfirm.textContent = isRename ? "Guardar nombre" : "Eliminar historia";
  libraryActionConfirm.classList.toggle("is-danger", !isRename);
  libraryAction.hidden = false;

  if (isRename) libraryActionInput.focus();
  else libraryActionConfirm.focus();
}

function cancelLibraryAction() {
  libraryAction.hidden = true;
  libraryActionState = null;
  libraryActionInput.setCustomValidity("");
  libraryActionForm.reset();
  if (libraryActionReturnFocus && libraryActionReturnFocus.isConnected) {
    libraryActionReturnFocus.focus();
  }
  libraryActionReturnFocus = null;
}

function switchDocument(id) {
  const nextDocument = documents.find((document) => document.id === id);
  if (!libraryReady || !nextDocument) {
    setSaveStatus("error", "No se pudo abrir la historia");
    return;
  }
  if (id === activeDocumentId) {
    closeLibrary();
    return;
  }

  window.clearTimeout(saveTimer);
  if (!saveStory()) return;
  try {
    const content = localStorage.getItem(documentStorageKey(id));
    if (content === null) throw new Error("No se encontró el texto de la historia.");
    const previousId = activeDocumentId;
    activeDocumentId = id;
    try {
      persistLibrary();
    } catch (error) {
      activeDocumentId = previousId;
      throw error;
    }
    editor.value = content;
    forwardOnlyValue = content;
    if (forwardOnlyToggle.checked) moveCaretToEnd();
    updateWordCount();
    scheduleTypewriterUpdate();
    closeLibrary();
    setSaveStatus("saved", "Guardado aquí");
  } catch (error) {
    console.error("No se pudo cambiar de historia.", error);
    setSaveStatus("error", "No se pudo abrir la historia");
  }
}

function nextStoryTitle() {
  const base = "Historia nueva";
  let title = base;
  let suffix = 2;
  while (documents.some((document) => document.title.toLocaleLowerCase() === title.toLocaleLowerCase())) {
    title = `${base} ${suffix}`;
    suffix += 1;
  }
  return title;
}

function createNewStory() {
  if (!libraryReady) {
    setSaveStatus("error", "Biblioteca no disponible");
    return;
  }
  window.clearTimeout(saveTimer);
  if (!saveStory()) return;

  const previousDocuments = documents;
  const previousId = activeDocumentId;
  const newDocument = createDocument(nextStoryTitle(), "");
  try {
    localStorage.setItem(documentStorageKey(newDocument.id), "");
    documents = [...documents, newDocument];
    activeDocumentId = newDocument.id;
    try {
      persistLibrary();
    } catch (error) {
      documents = previousDocuments;
      activeDocumentId = previousId;
      try {
        localStorage.removeItem(documentStorageKey(newDocument.id));
      } catch (cleanupError) {
        console.error("No se pudo limpiar la historia vacía.", cleanupError);
      }
      throw error;
    }
    editor.value = "";
    forwardOnlyValue = "";
    if (forwardOnlyToggle.checked) moveCaretToEnd();
    updateWordCount();
    scheduleTypewriterUpdate();
    renderLibrary();
    closeLibrary();
    editor.focus();
    setSaveStatus("saved", "Guardado aquí");
  } catch (error) {
    console.error("No se pudo crear una historia nueva.", error);
    setSaveStatus("error", "No se pudo crear la historia");
  }
}

function renameDocument(id, newTitle) {
  const storyDocument = documents.find((item) => item.id === id);
  if (!storyDocument || !newTitle.trim()) return false;

  const previousTitle = storyDocument.title;
  const previousUpdatedAt = storyDocument.updatedAt;
  storyDocument.title = newTitle.trim();
  storyDocument.updatedAt = Date.now();
  try {
    persistLibrary();
    renderLibrary();
    return true;
  } catch (error) {
    storyDocument.title = previousTitle;
    storyDocument.updatedAt = previousUpdatedAt;
    console.error("No se pudo renombrar la historia.", error);
    setSaveStatus("error", "No se pudo renombrar");
    return false;
  }
}

function deleteDocument(id) {
  const storyDocument = documents.find((item) => item.id === id);
  if (!storyDocument) return false;

  window.clearTimeout(saveTimer);
  if (!saveStory()) return false;
  const previousDocuments = documents;
  const previousId = activeDocumentId;
  let nextContent = "";
  let nextId = activeDocumentId;
  documents = documents.filter((item) => item.id !== id);

  if (id === previousId) {
    if (documents.length === 0) {
      const replacement = createDocument("Mi historia", "");
      try {
        localStorage.setItem(documentStorageKey(replacement.id), "");
      } catch (error) {
        documents = previousDocuments;
        setSaveStatus("error", "No se pudo reemplazar la historia");
        return false;
      }
      documents.push(replacement);
      nextId = replacement.id;
    } else {
      const replacement = [...documents].sort((first, second) => second.updatedAt - first.updatedAt)[0];
      nextId = replacement.id;
      nextContent = localStorage.getItem(documentStorageKey(nextId));
      if (nextContent === null) {
        documents = previousDocuments;
        setSaveStatus("error", "No se pudo abrir la historia");
        return false;
      }
    }
  }

  activeDocumentId = nextId;
  try {
    persistLibrary();
  } catch (error) {
    documents = previousDocuments;
    activeDocumentId = previousId;
    console.error("No se pudo actualizar la biblioteca.", error);
    setSaveStatus("error", "No se pudo eliminar la historia");
    return false;
  }

  try {
    localStorage.removeItem(documentStorageKey(id));
  } catch (error) {
    console.error("La historia salió de la biblioteca, pero no se pudo liberar su almacenamiento.", error);
    setSaveStatus("error", "No se pudo liberar el almacenamiento");
  }
  if (id === previousId) {
    editor.value = nextContent;
    forwardOnlyValue = nextContent;
    if (forwardOnlyToggle.checked) moveCaretToEnd();
    updateWordCount();
    scheduleTypewriterUpdate();
  }
  renderLibrary();
  return true;
}

function saveStory() {
  if (!libraryReady) {
    setSaveStatus("error", "Biblioteca no disponible");
    return false;
  }
  const activeDocument = documents.find((document) => document.id === activeDocumentId);
  if (!activeDocument) {
    setSaveStatus("error", "Historia activa no disponible");
    return false;
  }
  setSaveStatus("saving", "Guardando…");
  try {
    localStorage.setItem(documentStorageKey(activeDocumentId), editor.value);
    activeDocument.updatedAt = Date.now();
    activeDocument.wordCount = countWords(editor.value);
    persistLibrary();
    setSaveStatus("saved", "Guardado aquí");
    return true;
  } catch (error) {
    console.error("No se pudo guardar la historia en este dispositivo.", error);
    setSaveStatus("error", "No se pudo guardar");
    return false;
  }
}

function scheduleSave() {
  updateWordCount();
  setSaveStatus("saving", "Guardando…");
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveStory, 350);
}

function boundedSetting(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function booleanSetting(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function updateAudioVolume() {
  soundVolumeValue.value = `${soundVolume.value}%`;
  if (masterGain && audioContext) {
    const soundEnabled = soundButton.getAttribute("aria-pressed") === "true";
    masterGain.gain.setTargetAtTime(
      soundEnabled ? Number(soundVolume.value) / 100 : 0,
      audioContext.currentTime,
      0.02
    );
  }
}

function updateAmbienceVolume() {
  ambienceVolumeValue.value = `${ambienceVolume.value}%`;
  if (ambienceGain && audioContext) {
    ambienceGain.gain.setTargetAtTime(
      Number(ambienceVolume.value) / 100,
      audioContext.currentTime,
      0.08
    );
  }
}

function moveCaretToEnd() {
  const end = editor.value.length;
  if (editor.selectionStart !== end || editor.selectionEnd !== end) {
    editor.setSelectionRange(end, end);
  }
}

function isBlockedForwardOnlyKey(event) {
  if (event.isComposing || isForwardOnlyComposing) return false;
  if (["Backspace", "Delete", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "PageUp"].includes(event.key)) {
    return true;
  }
  return (event.ctrlKey || event.metaKey) && ["a", "x", "z", "y"].includes(event.key.toLowerCase());
}

function enforceForwardOnlyInput() {
  if (!forwardOnlyToggle.checked) return;
  if (isForwardOnlyComposing) {
    if (!editor.value.startsWith(forwardOnlyCompositionBase)) {
      editor.value = forwardOnlyValue;
      isForwardOnlyComposing = false;
      forwardOnlyCompositionBase = "";
      moveCaretToEnd();
    }
    return;
  }
  if (editor.value.startsWith(forwardOnlyValue)) {
    forwardOnlyValue = editor.value;
  } else {
    editor.value = forwardOnlyValue;
  }
  moveCaretToEnd();
}

function applyTypographySubstitution(event) {
  if (
    event.isComposing ||
    isForwardOnlyComposing ||
    event.inputType !== "insertText" ||
    editor.selectionStart !== editor.selectionEnd
  ) {
    return;
  }

  const caret = editor.selectionStart;
  const precedingText = editor.value.slice(Math.max(0, caret - 3), caret);
  let replacement = "";
  if (event.data === "-" && precedingText === "---") replacement = "—";
  else if (event.data === "." && precedingText === "...") replacement = "…";
  if (!replacement) return;

  editor.setRangeText(replacement, caret - 3, caret, "end");
  if (forwardOnlyToggle.checked) forwardOnlyValue = editor.value;
}

function matchWordCase(word, replacement) {
  if (word === word.toLocaleUpperCase("es")) return replacement.toLocaleUpperCase("es");
  if (word[0] === word[0].toLocaleUpperCase("es")) {
    return `${replacement[0].toLocaleUpperCase("es")}${replacement.slice(1)}`;
  }
  return replacement;
}

function getSelectedWordSuggestion(text, start, end) {
  const word = text.slice(start, end);
  if (!/^[\p{L}]+$/u.test(word)) return null;

  const precedingText = text.slice(0, start);
  const followingText = text.slice(end);
  const normalizedWord = word.toLocaleLowerCase("es");

  if (
    normalizedWord === "cuando" &&
    /\bpara\s+$/iu.test(precedingText) &&
    /^[^?\n]*\?/u.test(followingText)
  ) {
    return { start, end, original: word, replacement: matchWordCase(word, "cuándo") };
  }

  if (
    normalizedWord === "estas" &&
    /\bc[oó]mo\s+$/iu.test(precedingText) &&
    /^\s*\?/u.test(followingText)
  ) {
    return { start, end, original: word, replacement: matchWordCase(word, "estás") };
  }

  return null;
}

function hideSelectionSuggestion() {
  activeSelectionSuggestion = null;
  selectionSuggestion.hidden = true;
}

function showSelectedWordSuggestion() {
  const { selectionStart, selectionEnd } = editor;
  if (selectionStart === selectionEnd) {
    hideSelectionSuggestion();
    return;
  }

  const suggestion = getSelectedWordSuggestion(editor.value, selectionStart, selectionEnd);
  if (!suggestion) {
    hideSelectionSuggestion();
    return;
  }

  activeSelectionSuggestion = suggestion;
  selectionSuggestionOriginal.textContent = suggestion.original;
  selectionSuggestionText.textContent = suggestion.replacement;
  selectionSuggestion.hidden = false;
}

function applySelectedWordSuggestion() {
  if (!activeSelectionSuggestion) return;

  const { start, end, original, replacement } = activeSelectionSuggestion;
  if (editor.value.slice(start, end) !== original) {
    hideSelectionSuggestion();
    return;
  }

  editor.setRangeText(replacement, start, end, "end");
  if (forwardOnlyToggle.checked) forwardOnlyValue = editor.value;
  hideSelectionSuggestion();
  scheduleSave();
  scheduleTypewriterUpdate();
  editor.focus();
}

function applySettings(settings) {
  settings = settings || {};
  const font = Object.prototype.hasOwnProperty.call(fontStacks, settings.font)
    ? settings.font
    : "monospace";
  const paper = Object.prototype.hasOwnProperty.call(paperThemes, settings.paper)
    ? settings.paper
    : "vellum";
  const sheet = settings.sheet === "curved" ? "curved" : "flat";
  const ink = Object.prototype.hasOwnProperty.call(inkColors, settings.ink)
    ? settings.ink
    : "black";
  const size = boundedSetting(settings.size, 20, 16, 30);
  const width = boundedSetting(settings.width, 760, 520, 920);
  const warmth = boundedSetting(settings.warmth, 58, 0, 100);
  const brightness = boundedSetting(settings.brightness, 68, 0, 100);
  const halo = boundedSetting(settings.halo, 45, 0, 100);
  const volume = boundedSetting(settings.soundVolume, 70, 0, 100);
  const ambientLevel = boundedSetting(settings.ambienceVolume, 35, 0, 100);
  const ambience = ["off", "rain", "nature", "fireplace"].includes(settings.ambience)
    ? settings.ambience
    : "off";
  const margin = ["none", "botanical", "stars"].includes(settings.margin)
    ? settings.margin
    : "none";
  const spellcheck = booleanSetting(settings.spellcheck, true);
  const forwardOnly = booleanSetting(settings.forwardOnly, false);

  fontChoice.value = font;
  fontSize.value = String(size);
  lineWidth.value = String(width);
  lampWarmth.value = String(warmth);
  lampBrightness.value = String(brightness);
  lampHalo.value = String(halo);
  soundVolume.value = String(volume);
  ambienceVolume.value = String(ambientLevel);
  spellcheckToggle.checked = spellcheck;
  forwardOnlyToggle.checked = forwardOnly;
  editor.spellcheck = spellcheck;
  forwardOnlyValue = editor.value;
  forwardOnlyCompositionBase = "";
  isForwardOnlyComposing = false;
  if (forwardOnly) moveCaretToEnd();
  keySoundsToggle.checked = booleanSetting(settings.keySounds, true);
  bellToggle.checked = booleanSetting(settings.bell, true);
  carriageReturnToggle.checked = booleanSetting(settings.carriageReturn, true);
  document.querySelectorAll(".paper-choice").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.paper === paper));
  });
  document.querySelectorAll(".sheet-choice").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.sheet === sheet));
  });
  document.querySelectorAll(".ink-choice").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.ink === ink));
  });
  ambienceChoices.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.ambience === ambience));
  });
  marginChoices.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.margin === margin));
  });
  appShell.dataset.margins = margin;
  appShell.classList.toggle("sheet-curved", sheet === "curved");
  document.documentElement.style.setProperty("--editor-font", fontStacks[font]);
  document.documentElement.style.setProperty("--editor-size", `${fontSize.value}px`);
  document.documentElement.style.setProperty("--editor-width", `${lineWidth.value}px`);
  const theme = paperThemes[paper];
  document.documentElement.style.setProperty("--paper-base", theme.base);
  document.documentElement.style.setProperty("--paper-glow", theme.glow);
  document.documentElement.style.setProperty("--paper-sheet", theme.sheet);
  document.documentElement.style.setProperty("--chrome-ink", theme.chrome);
  document.documentElement.style.setProperty("--chrome-border", theme.chromeBorder);
  document.documentElement.style.setProperty("--ink-muted", theme.mutedInk);
  document.documentElement.style.setProperty("--ink", inkColors[ink][theme.dark ? "dark" : "light"]);
  const warmthRatio = warmth / 100;
  const lampColor = [
    Math.round(205 + 50 * warmthRatio),
    Math.round(221 - 27 * warmthRatio),
    Math.round(255 - 125 * warmthRatio)
  ];
  document.documentElement.style.setProperty("--lamp-color", lampColor.join(", "));
  document.documentElement.style.setProperty("--lamp-intensity", String(brightness / 100));
  document.documentElement.style.setProperty("--beam-top-spread", `${32 + halo * 0.18}%`);
  document.documentElement.style.setProperty("--beam-rail-spread", `${0.8 + halo * 0.018}%`);
  fontSizeValue.value = fontSize.value;
  document.querySelector("#lamp-warmth-value").value = `${warmth}%`;
  document.querySelector("#lamp-brightness-value").value = `${brightness}%`;
  document.querySelector("#lamp-halo-value").value = `${halo}%`;
  updateAmbienceVolume();
  updateAudioVolume();
}

function saveSettings() {
  const settings = {
    font: fontChoice.value,
    size: Number(fontSize.value),
    width: Number(lineWidth.value),
    paper: document.querySelector('.paper-choice[aria-pressed="true"]').dataset.paper,
    sheet: document.querySelector('.sheet-choice[aria-pressed="true"]').dataset.sheet,
    ink: document.querySelector('.ink-choice[aria-pressed="true"]').dataset.ink,
    warmth: Number(lampWarmth.value),
    brightness: Number(lampBrightness.value),
    halo: Number(lampHalo.value),
    soundVolume: Number(soundVolume.value),
    keySounds: keySoundsToggle.checked,
    bell: bellToggle.checked,
    carriageReturn: carriageReturnToggle.checked,
    ambience: ambienceChoices.find((button) => button.getAttribute("aria-pressed") === "true").dataset.ambience,
    ambienceVolume: Number(ambienceVolume.value),
    margin: marginChoices.find((button) => button.getAttribute("aria-pressed") === "true").dataset.margin,
    spellcheck: spellcheckToggle.checked,
    forwardOnly: forwardOnlyToggle.checked
  };
  applySettings(settings);
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("No se pudieron guardar los ajustes.", error);
    setSaveStatus("error", "Ajustes no guardados");
  }
}

function activateSettingsTab(tabName) {
  settingsTabs.forEach((item) => {
    const active = item.name === tabName;
    item.tab.setAttribute("aria-selected", String(active));
    item.tab.classList.toggle("is-active", active);
    item.tab.tabIndex = active ? 0 : -1;
    item.panel.hidden = !active;
  });
}

function openSettings() {
  settingsPanel.hidden = false;
  appShell.classList.add("settings-open");
  activateSettingsTab("page");
  document.querySelector("#close-settings").focus();
}

function closeSettings() {
  settingsPanel.hidden = true;
  appShell.classList.remove("settings-open");
  document.querySelector("#settings-button").focus();
}

function safeExportName(title) {
  const safeName = title
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .trim()
    .replace(/[. ]+$/g, "");
  return safeName || "mi-historia";
}

function downloadExport(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeXmlText(text) {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ crc32Table[(crc ^ byte) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(files) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) |
    ((now.getMonth() + 1) << 5) | now.getDate();
  const localEntries = [];
  const centralEntries = [];
  let localSize = 0;
  let centralSize = 0;

  files.forEach((file) => {
    const name = encoder.encode(file.name);
    const content = encoder.encode(file.content);
    const checksum = crc32(content);
    const localEntry = new Uint8Array(30 + name.length + content.length);
    const localView = new DataView(localEntry.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, content.length, true);
    localView.setUint32(22, content.length, true);
    localView.setUint16(26, name.length, true);
    localView.setUint16(28, 0, true);
    localEntry.set(name, 30);
    localEntry.set(content, 30 + name.length);
    localEntries.push(localEntry);

    const centralEntry = new Uint8Array(46 + name.length);
    const centralView = new DataView(centralEntry.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, content.length, true);
    centralView.setUint32(24, content.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localSize, true);
    centralEntry.set(name, 46);
    centralEntries.push(centralEntry);
    localSize += localEntry.length;
    centralSize += centralEntry.length;
  });

  const zip = new Uint8Array(localSize + centralSize + 22);
  let offset = 0;
  localEntries.forEach((entry) => {
    zip.set(entry, offset);
    offset += entry.length;
  });
  const centralOffset = offset;
  centralEntries.forEach((entry) => {
    zip.set(entry, offset);
    offset += entry.length;
  });
  const endView = new DataView(zip.buffer, offset, 22);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralOffset, true);
  endView.setUint16(20, 0, true);
  return zip;
}

function createWordDocument(title, content) {
  const paragraphs = content
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => `<w:p><w:r><w:t xml:space="preserve">${escapeXmlText(line)}</w:t></w:r></w:p>`)
    .join("");
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:spacing w:after="360"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">${escapeXmlText(title)}</w:t></w:r></w:p>${paragraphs}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`;
  const files = [
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
    },
    { name: "word/document.xml", content: documentXml }
  ];
  return new Blob([createStoredZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  });
}

function exportStory(format) {
  const activeDocument = documents.find((storyDocument) => storyDocument.id === activeDocumentId);
  const title = safeExportName(activeDocument ? activeDocument.title : "mi-historia");
  const content = editor.value;
  try {
    if (format === "pdf") {
      const previousTitle = document.title;
      printTitle.textContent = activeDocument ? activeDocument.title : title;
      printContent.textContent = content;
      document.title = title;
      try {
        window.print();
      } finally {
        document.title = previousTitle;
      }
      return;
    }

    if (format === "docx") {
      downloadExport(createWordDocument(activeDocument ? activeDocument.title : title, content), `${title}.docx`);
    } else if (format === "txt") {
      downloadExport(new Blob([content], { type: "text/plain;charset=utf-8" }), `${title}.txt`);
    } else if (format === "md") {
      downloadExport(new Blob([content], { type: "text/markdown;charset=utf-8" }), `${title}.md`);
    } else if (format === "html") {
      const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeXmlText(activeDocument ? activeDocument.title : title)}</title><style>body{max-width:760px;margin:48px auto;padding:0 24px;color:#29241f;font:18px/1.7 Georgia,"Times New Roman",serif}h1{font-size:1.5em}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body><h1>${escapeXmlText(activeDocument ? activeDocument.title : title)}</h1><pre>${escapeXmlText(content)}</pre></body></html>`;
      downloadExport(new Blob([html], { type: "text/html;charset=utf-8" }), `${title}.html`);
    } else {
      throw new Error(`Formato de exportación desconocido: ${format}`);
    }
  } catch (error) {
    console.error("No se pudo exportar la historia.", error);
    setSaveStatus("error", "No se pudo exportar");
  }
}

function closeExportMenu(restoreFocus) {
  exportMenu.hidden = true;
  exportButton.setAttribute("aria-expanded", "false");
  if (restoreFocus) exportButton.focus();
}

function toggleExportMenu() {
  const isOpening = exportMenu.hidden;
  exportMenu.hidden = !isOpening;
  exportButton.setAttribute("aria-expanded", String(isOpening));
  if (isOpening) exportMenu.querySelector("[role='menuitem']").focus();
}

function measureCaret() {
  const editorStyle = window.getComputedStyle(editor);
  const copiedProperties = [
    "boxSizing", "fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight",
    "letterSpacing", "wordSpacing", "textIndent", "textTransform", "tabSize",
    "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
    "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"
  ];

  copiedProperties.forEach((property) => {
    caretMirror.style[property] = editorStyle[property];
  });
  caretMirror.style.width = `${editor.clientWidth}px`;
  caretMirror.replaceChildren(
    document.createTextNode(editor.value.slice(0, editor.selectionStart)),
    caretMarker
  );

  const mirrorRect = caretMirror.getBoundingClientRect();
  const markerRect = caretMarker.getBoundingClientRect();
  return {
    x: markerRect.left - mirrorRect.left - editor.scrollLeft,
    y: markerRect.top - mirrorRect.top - editor.scrollTop
  };
}

function updateTypewriter() {
  const areaRect = writingArea.getBoundingClientRect();
  const editorRect = editor.getBoundingClientRect();
  let caret = measureCaret();
  let caretY = editorRect.top - areaRect.top + caret.y;
  const writingLine = areaRect.height * 0.54;

  if (caretY > writingLine + 1) {
    editor.scrollTop += caretY - writingLine;
    caret = measureCaret();
    caretY = editorRect.top - areaRect.top + caret.y;
  }

  const caretX = editorRect.left - areaRect.left + caret.x;
  const carriageMargin = Math.min(20, ((machineCarriage.offsetWidth / 2 + 6) / areaRect.width) * 100);
  const xPercent = Math.max(
    carriageMargin,
    Math.min(100 - carriageMargin, (caretX / areaRect.width) * 100)
  );
  const yPercent = Math.max(5, Math.min(82, (caretY / areaRect.height) * 100));
  writingArea.style.setProperty("--caret-x", `${xPercent}%`);
  writingArea.style.setProperty("--caret-y", `${yPercent}%`);
  writingArea.style.setProperty("--carriage-x", `${xPercent}%`);
}

function scheduleTypewriterUpdate() {
  if (typewriterFrame) window.cancelAnimationFrame(typewriterFrame);
  typewriterFrame = window.requestAnimationFrame(() => {
    typewriterFrame = 0;
    updateTypewriter();
  });
}

function updateSoundButton(enabled) {
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.setAttribute("aria-label", enabled ? "Desactivar sonido" : "Activar sonido");
  soundButton.title = enabled ? "Sonido activado" : "Sonido apagado";
  soundMasterToggle.checked = enabled;
}

function setSoundEnabled(enabled) {
  updateSoundButton(enabled);
  updateAudioVolume();
  if (!enabled) stopAmbience();
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch (error) {
    console.error("No se pudo guardar la preferencia de sonido.", error);
    setSaveStatus("error", "Ajuste de sonido no guardado");
  }
}

function reportSoundError(error) {
  console.error("No se pudo iniciar el sonido del teclado.", error);
  setSoundEnabled(false);
  setSaveStatus("error", "Sonido no disponible");
}

function initializeKeyboardSound() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    setSoundEnabled(false);
    setSaveStatus("error", "Sonido no disponible");
    return false;
  }

  try {
    if (!audioContext) {
      audioContext = new AudioContextConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = Number(soundVolume.value) / 100;
      masterGain.connect(audioContext.destination);
      const sampleCount = Math.ceil(audioContext.sampleRate * 0.06);
      keyNoiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
      const samples = keyNoiseBuffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = Math.random() * 2 - 1;
      }
      const ambientSampleCount = Math.ceil(audioContext.sampleRate * 4);
      ambientNoiseBuffer = audioContext.createBuffer(1, ambientSampleCount, audioContext.sampleRate);
      const ambientSamples = ambientNoiseBuffer.getChannelData(0);
      for (let index = 0; index < ambientSamples.length; index += 1) {
        ambientSamples[index] = Math.random() * 2 - 1;
      }
    }
    return true;
  } catch (error) {
    console.error("No se pudo preparar el sonido del teclado.", error);
    setSoundEnabled(false);
    setSaveStatus("error", "Sonido no disponible");
    return false;
  }
}

function withReadyAudio(playSound) {
  if (!audioContext && !initializeKeyboardSound()) return;
  if (audioContext.state === "running") {
    playSound();
    if (
      soundButton.getAttribute("aria-pressed") === "true" &&
      !ambienceSource &&
      selectedAmbience() !== "off"
    ) {
      startAmbience(selectedAmbience());
    }
    return;
  }

  try {
    audioContext.resume().then(() => {
      if (
        audioContext.state === "running" &&
        soundButton.getAttribute("aria-pressed") === "true"
      ) {
        playSound();
        if (!ambienceSource && selectedAmbience() !== "off") {
          startAmbience(selectedAmbience());
        }
      }
    }).catch(reportSoundError);
  } catch (error) {
    reportSoundError(error);
  }
}

function selectedAmbience() {
  const choice = ambienceChoices.find((button) => button.getAttribute("aria-pressed") === "true");
  return choice ? choice.dataset.ambience : "off";
}

function stopAmbience() {
  ambienceGeneration += 1;
  window.clearTimeout(ambienceDetailTimer);
  ambienceDetailTimer = undefined;
  if (ambienceSource && audioContext) {
    const now = audioContext.currentTime;
    ambienceGain.gain.cancelScheduledValues(now);
    ambienceGain.gain.setTargetAtTime(0, now, 0.04);
    try {
      ambienceSource.stop(now + 0.2);
    } catch (error) {
      console.error("No se pudo detener el sonido ambiental.", error);
    }
  }
  ambienceSource = undefined;
  ambienceGain = undefined;
}

function playNatureChirp() {
  const now = audioContext.currentTime;
  const chirp = audioContext.createOscillator();
  const volume = audioContext.createGain();
  chirp.type = "sine";
  chirp.frequency.setValueAtTime(1750 + Math.random() * 650, now);
  chirp.frequency.exponentialRampToValueAtTime(2500 + Math.random() * 900, now + 0.08);
  chirp.frequency.exponentialRampToValueAtTime(1900 + Math.random() * 700, now + 0.18);
  volume.gain.setValueAtTime(0.001, now);
  volume.gain.linearRampToValueAtTime(0.16, now + 0.025);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  chirp.connect(volume);
  volume.connect(ambienceGain);
  chirp.start(now);
  chirp.stop(now + 0.21);
}

function playFireCrackle() {
  const now = audioContext.currentTime;
  const crackle = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const volume = audioContext.createGain();
  crackle.buffer = keyNoiseBuffer;
  filter.type = "bandpass";
  filter.frequency.value = 1100 + Math.random() * 1800;
  filter.Q.value = 0.8;
  volume.gain.setValueAtTime(0.001, now);
  volume.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.16, now + 0.003);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
  crackle.connect(filter);
  filter.connect(volume);
  volume.connect(ambienceGain);
  crackle.start(now);
  crackle.stop(now + 0.04);
}

function scheduleAmbienceDetail(environment, generation) {
  const delay = environment === "nature"
    ? 2600 + Math.random() * 5200
    : 450 + Math.random() * 1250;
  ambienceDetailTimer = window.setTimeout(() => {
    if (
      generation !== ambienceGeneration ||
      soundButton.getAttribute("aria-pressed") !== "true" ||
      !ambienceGain
    ) {
      return;
    }
    if (environment === "nature") playNatureChirp();
    else if (environment === "fireplace") playFireCrackle();
    scheduleAmbienceDetail(environment, generation);
  }, delay);
}

function startAmbience(environment) {
  stopAmbience();
  if (
    environment === "off" ||
    soundButton.getAttribute("aria-pressed") !== "true" ||
    !initializeKeyboardSound()
  ) {
    return;
  }

  const generation = ambienceGeneration;
  withReadyAudio(() => {
    if (
      generation !== ambienceGeneration ||
      soundButton.getAttribute("aria-pressed") !== "true"
    ) {
      return;
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    ambienceGain = audioContext.createGain();
    source.buffer = ambientNoiseBuffer;
    source.loop = true;
    if (environment === "rain") {
      filter.type = "highpass";
      filter.frequency.value = 480;
      filter.Q.value = 0.35;
    } else if (environment === "nature") {
      filter.type = "lowpass";
      filter.frequency.value = 720;
      filter.Q.value = 0.45;
    } else {
      filter.type = "lowpass";
      filter.frequency.value = 1900;
      filter.Q.value = 0.75;
    }
    ambienceGain.gain.setValueAtTime(0, audioContext.currentTime);
    ambienceGain.gain.linearRampToValueAtTime(
      Number(ambienceVolume.value) / 100,
      audioContext.currentTime + 0.7
    );
    source.connect(filter);
    filter.connect(ambienceGain);
    ambienceGain.connect(masterGain);
    source.start();
    ambienceSource = source;
    if (environment === "nature" || environment === "fireplace") {
      scheduleAmbienceDetail(environment, generation);
    }
  });
}

function playKeySound() {
  withReadyAudio(() => {
    const now = audioContext.currentTime;
    const noise = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const clickVolume = audioContext.createGain();
    const thud = audioContext.createOscillator();
    const thudVolume = audioContext.createGain();

    noise.buffer = keyNoiseBuffer;
    filter.type = "bandpass";
    filter.frequency.value = 800 + Math.random() * 1000;
    filter.Q.value = 0.8;
    clickVolume.gain.setValueAtTime(0.001, now);
    clickVolume.gain.linearRampToValueAtTime(0.24, now + 0.002);
    clickVolume.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    noise.connect(filter);
    filter.connect(clickVolume);
    clickVolume.connect(masterGain);
    noise.start(now);
    noise.stop(now + 0.04);

    thud.type = "triangle";
    thud.frequency.value = 135 + Math.random() * 55;
    thudVolume.gain.setValueAtTime(0.1, now);
    thudVolume.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    thud.connect(thudVolume);
    thudVolume.connect(masterGain);
    thud.start(now);
    thud.stop(now + 0.04);
  });
}

function playReturnBell() {
  withReadyAudio(() => {
    const now = audioContext.currentTime;
    [1760, 2349, 2960].forEach((frequency, index) => {
      const bell = audioContext.createOscillator();
      const volume = audioContext.createGain();
      bell.type = "sine";
      bell.frequency.value = frequency;
      volume.gain.setValueAtTime(0.09 / (index + 1), now);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      bell.connect(volume);
      volume.connect(masterGain);
      bell.start(now);
      bell.stop(now + 0.56);
    });
  });
}

function playCarriageReturnSound() {
  withReadyAudio(() => {
    const now = audioContext.currentTime;
    for (let index = 0; index < 5; index += 1) {
      const start = now + index * 0.025;
      const ratchet = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const volume = audioContext.createGain();
      ratchet.buffer = keyNoiseBuffer;
      filter.type = "bandpass";
      filter.frequency.value = 1450 - index * 170;
      filter.Q.value = 1.1;
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.linearRampToValueAtTime(0.12, start + 0.002);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.028);
      ratchet.connect(filter);
      filter.connect(volume);
      volume.connect(masterGain);
      ratchet.start(start);
      ratchet.stop(start + 0.03);
    }

    const spring = audioContext.createOscillator();
    const springVolume = audioContext.createGain();
    spring.type = "sawtooth";
    spring.frequency.setValueAtTime(210, now);
    spring.frequency.exponentialRampToValueAtTime(85, now + 0.18);
    springVolume.gain.setValueAtTime(0.07, now);
    springVolume.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    spring.connect(springVolume);
    springVolume.connect(masterGain);
    spring.start(now);
    spring.stop(now + 0.2);
  });
}

function isAtBellMargin() {
  const caret = measureCaret();
  const editorStyle = window.getComputedStyle(editor);
  const fontSizeInPixels = Number.parseFloat(editorStyle.fontSize);
  const characterWidth = fontSizeInPixels * 0.6;
  const charactersRemaining = Math.round((editor.clientWidth - caret.x) / characterWidth);
  if (charactersRemaining !== 8) return false;

  const lineHeight = Number.parseFloat(editorStyle.lineHeight) || fontSizeInPixels * 1.95;
  const visualLine = Math.round((caret.y + editor.scrollTop) / lineHeight);
  const currentLineStart = editor.value.lastIndexOf("\n", editor.selectionStart - 1) + 1;
  const lineKey = `${currentLineStart}:${visualLine}`;
  if (lineKey === lastBellLine) return false;
  lastBellLine = lineKey;
  return true;
}

function animateCarriage() {
  machineCarriage.classList.remove("is-striking");
  void machineCarriage.offsetWidth;
  machineCarriage.classList.add("is-striking");
}

try {
  loadLibrary();
  const storedSettings = localStorage.getItem(SETTINGS_KEY);
  applySettings(storedSettings ? JSON.parse(storedSettings) : {});
  const soundPreference = localStorage.getItem(SOUND_KEY);
  if (soundPreference !== null) updateSoundButton(soundPreference === "true");
} catch (error) {
  console.error("No se pudieron recuperar los datos guardados.", error);
  setSaveStatus("error", libraryReady ? "No se pudieron cargar los ajustes" : "Biblioteca no disponible");
  if (!libraryReady) {
    try {
      const legacyStory = localStorage.getItem(STORAGE_KEY);
      if (legacyStory !== null) editor.value = legacyStory;
    } catch (storageError) {
      console.error("No se pudo recuperar el borrador anterior.", storageError);
    }
  }
  applySettings({});
}
updateWordCount();
scheduleTypewriterUpdate();

editor.addEventListener("beforeinput", (event) => {
  if (!forwardOnlyToggle.checked) return;
  const inputType = event.inputType || "";
  const atEnd = editor.selectionStart === editor.value.length &&
    editor.selectionEnd === editor.value.length;
  const compositionEdit = isForwardOnlyComposing &&
    (event.isComposing || inputType.includes("Composition")) &&
    editor.value.startsWith(forwardOnlyCompositionBase);
  if (compositionEdit || (inputType.startsWith("insert") && atEnd)) return;
  if (event.cancelable) event.preventDefault();
  if (!isForwardOnlyComposing) moveCaretToEnd();
});
editor.addEventListener("compositionstart", () => {
  if (!forwardOnlyToggle.checked) return;
  moveCaretToEnd();
  forwardOnlyCompositionBase = editor.value;
  isForwardOnlyComposing = true;
});
editor.addEventListener("compositionend", () => {
  if (!forwardOnlyToggle.checked || !isForwardOnlyComposing) return;
  if (editor.value.startsWith(forwardOnlyCompositionBase)) {
    forwardOnlyValue = editor.value;
  } else {
    editor.value = forwardOnlyValue;
  }
  forwardOnlyCompositionBase = "";
  isForwardOnlyComposing = false;
  moveCaretToEnd();
});
editor.addEventListener("input", (event) => {
  enforceForwardOnlyInput();
  applyTypographySubstitution(event);
  hideSelectionSuggestion();
  scheduleSave();
  scheduleTypewriterUpdate();
  if (
    soundButton.getAttribute("aria-pressed") === "true" &&
    bellToggle.checked &&
    isAtBellMargin()
  ) {
    playReturnBell();
  }
});
editor.addEventListener("keydown", (event) => {
  if (forwardOnlyToggle.checked) {
    if (isBlockedForwardOnlyKey(event)) {
      event.preventDefault();
      moveCaretToEnd();
      return;
    }
    if (!event.isComposing && !isForwardOnlyComposing) moveCaretToEnd();
  }
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  const printableKey = event.key.length === 1;
  const returnKey = event.key === "Enter";
  const editKey = event.key === "Backspace" || event.key === "Tab";
  if (!printableKey && !returnKey && !editKey) return;

  animateCarriage();
  if (soundButton.getAttribute("aria-pressed") === "true") {
    if (keySoundsToggle.checked && !returnKey) playKeySound();
    if (returnKey && carriageReturnToggle.checked) playCarriageReturnSound();
  }
});
editor.addEventListener("click", () => {
  if (forwardOnlyToggle.checked) moveCaretToEnd();
  scheduleTypewriterUpdate();
  showSelectedWordSuggestion();
});
editor.addEventListener("keyup", () => {
  if (forwardOnlyToggle.checked && !isForwardOnlyComposing) moveCaretToEnd();
  scheduleTypewriterUpdate();
  showSelectedWordSuggestion();
});
editor.addEventListener("select", () => {
  if (forwardOnlyToggle.checked && !isForwardOnlyComposing) moveCaretToEnd();
  scheduleTypewriterUpdate();
  showSelectedWordSuggestion();
});
editor.addEventListener("mouseup", showSelectedWordSuggestion);
editor.addEventListener("cut", (event) => {
  if (!forwardOnlyToggle.checked) return;
  event.preventDefault();
  moveCaretToEnd();
});
editor.addEventListener("scroll", scheduleTypewriterUpdate);
window.addEventListener("resize", scheduleTypewriterUpdate);

document.querySelector("#settings-button").addEventListener("click", () => {
  if (settingsPanel.hidden) openSettings();
  else closeSettings();
});
libraryButton.addEventListener("click", openLibrary);
closeLibraryButton.addEventListener("click", closeLibrary);
newStoryButton.addEventListener("click", createNewStory);
libraryActionCancel.addEventListener("click", cancelLibraryAction);
libraryActionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!libraryActionState) return;

  let succeeded;
  if (libraryActionState.mode === "rename") {
    const newTitle = libraryActionInput.value.trim();
    if (!newTitle) {
      libraryActionInput.setCustomValidity("El nombre no puede estar vacío.");
      libraryActionInput.reportValidity();
      return;
    }
    libraryActionInput.setCustomValidity("");
    succeeded = renameDocument(libraryActionState.id, newTitle);
  } else {
    succeeded = deleteDocument(libraryActionState.id);
  }

  if (!succeeded) return;
  libraryAction.hidden = true;
  libraryActionState = null;
  libraryActionReturnFocus = null;
  libraryActionForm.reset();
  libraryActionInput.setCustomValidity("");
  libraryActionCancel.focus();
});
document.querySelector("#close-settings").addEventListener("click", closeSettings);
pageTab.addEventListener("click", () => activateSettingsTab("page"));
lampTab.addEventListener("click", () => activateSettingsTab("lamp"));
soundTab.addEventListener("click", () => activateSettingsTab("sound"));
writingTab.addEventListener("click", () => activateSettingsTab("writing"));
document.querySelector(".settings-tabs").addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const currentIndex = settingsTabs.findIndex((item) => item.tab === event.target);
  if (currentIndex === -1) return;
  event.preventDefault();
  const direction = event.key === "ArrowRight" ? 1 : -1;
  const nextIndex = (currentIndex + direction + settingsTabs.length) % settingsTabs.length;
  const next = settingsTabs[nextIndex];
  activateSettingsTab(next.name);
  next.tab.focus();
});
document.querySelectorAll(".paper-choice").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".paper-choice").forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
  });
});
document.querySelectorAll(".sheet-choice").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".sheet-choice").forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
  });
});
document.querySelectorAll(".ink-choice").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".ink-choice").forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
  });
});
marginChoices.forEach((button) => {
  button.addEventListener("click", () => {
    marginChoices.forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
  });
});
exportButton.addEventListener("click", toggleExportMenu);
exportMenu.addEventListener("click", (event) => {
  const menuItem = event.target.closest("[data-export-format]");
  if (!menuItem) return;
  closeExportMenu(true);
  exportStory(menuItem.dataset.exportFormat);
});
exportMenu.addEventListener("keydown", (event) => {
  const menuItems = [...exportMenu.querySelectorAll("[role='menuitem']")];
  const currentIndex = menuItems.indexOf(event.target);
  if (currentIndex === -1) return;
  let nextIndex;
  if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % menuItems.length;
  else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + menuItems.length) % menuItems.length;
  else if (event.key === "Home") nextIndex = 0;
  else if (event.key === "End") nextIndex = menuItems.length - 1;
  else return;
  event.preventDefault();
  menuItems[nextIndex].focus();
});
document.addEventListener("click", (event) => {
  if (!exportButton.parentElement.contains(event.target)) closeExportMenu(false);
});
document.querySelector("#focus-button").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const enabled = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(enabled));
  button.setAttribute("aria-label", enabled ? "Desactivar modo enfoque" : "Activar modo enfoque");
  document.body.classList.toggle("focus-mode", enabled);
});
soundButton.addEventListener("click", (event) => {
  const button = event.currentTarget;
  const enabled = button.getAttribute("aria-pressed") !== "true";
  if (enabled && !initializeKeyboardSound()) return;
  setSoundEnabled(enabled);
  if (enabled) withReadyAudio(() => {});
});
soundMasterToggle.addEventListener("change", () => {
  const enabled = soundMasterToggle.checked;
  if (enabled && !initializeKeyboardSound()) {
    soundMasterToggle.checked = false;
    return;
  }
  setSoundEnabled(enabled);
  if (enabled) withReadyAudio(() => {});
});
document.querySelector("#fullscreen-button").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error("No se pudo cambiar a pantalla completa.", error);
  }
});
fontChoice.addEventListener("change", saveSettings);
fontSize.addEventListener("input", saveSettings);
lineWidth.addEventListener("input", saveSettings);
lampWarmth.addEventListener("input", saveSettings);
lampBrightness.addEventListener("input", saveSettings);
lampHalo.addEventListener("input", saveSettings);
soundVolume.addEventListener("input", saveSettings);
keySoundsToggle.addEventListener("change", saveSettings);
bellToggle.addEventListener("change", saveSettings);
carriageReturnToggle.addEventListener("change", saveSettings);
ambienceVolume.addEventListener("input", saveSettings);
spellcheckToggle.addEventListener("change", () => {
  editor.spellcheck = spellcheckToggle.checked;
  saveSettings();
});
applySelectionSuggestionButton.addEventListener("click", applySelectedWordSuggestion);
dismissSelectionSuggestionButton.addEventListener("click", hideSelectionSuggestion);
forwardOnlyToggle.addEventListener("change", () => {
  forwardOnlyValue = editor.value;
  forwardOnlyCompositionBase = "";
  isForwardOnlyComposing = false;
  if (forwardOnlyToggle.checked) moveCaretToEnd();
  saveSettings();
});
ambienceChoices.forEach((button) => {
  button.addEventListener("click", () => {
    ambienceChoices.forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });
    saveSettings();
    startAmbience(button.dataset.ambience);
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  hideSelectionSuggestion();
  if (!exportMenu.hidden) closeExportMenu(true);
  else if (!settingsPanel.hidden) closeSettings();
  else if (!libraryPanel.hidden && !libraryAction.hidden) cancelLibraryAction();
  else if (!libraryPanel.hidden) closeLibrary();
});
document.addEventListener("pointerdown", (event) => {
  if (!selectionSuggestion.contains(event.target) && event.target !== editor) {
    hideSelectionSuggestion();
  }
});
window.addEventListener("pagehide", () => {
  window.clearTimeout(saveTimer);
  if (saveStatus.classList.contains("is-saving")) saveStory();
});
