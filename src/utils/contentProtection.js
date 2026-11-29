// Browser-level protection of the site's text, images and videos, on every page (website, dashboards and course
// pages):
// - no right-click menu: no "Inspect", "Save image as", "Save video as", "Copy", "Save as" or "Print";
// - no developer-tool (F12, Ctrl+Shift+I / J / C / K), view-source, save-page or print shortcuts;
// - no copying or cutting page content (Ctrl+C, Ctrl+X, the Edit menu); typing, copying and pasting inside form fields
//   still work, and so do the site's own "Copy link" buttons;
// - text, images and videos cannot be selected, dragged out of the page or saved with a long press (styles/protection.css);
// - printed pages (and "Save as PDF") show only a notice;
// - opening developer tools from the browser menu keeps pausing the page in the debugger.
//
// These are deterrents, not access control: the browser's own menus and developer tools, network tools, screenshots
// and screen recorders cannot be disabled by a web page. Course files are protected by the API, which sends them only to
// signed-in users with access and ties each short-lived video URL to the browser it was issued to.

const MEDIA = 'img, video, audio, picture, canvas';
const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const DEVTOOLS_LETTERS = ['i', 'j', 'c', 'k']; // DevTools, console, element picker, Firefox console

/** The letter a key event names: the typed Latin letter, else the key's position (macOS ⌥ and non-Latin layouts). */
function letterOf({ key = '', code = '' }) {
  if (/^[a-z]$/i.test(key)) return key.toLowerCase();
  return /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : '';
}

/**
 * F12; Ctrl+Shift+I / J / C / K and ⌘⌥I / J / C or ⌘⇧C (developer tools); Ctrl+U and ⌘⌥U (view source);
 * Ctrl+S / ⌘S (save page, with its images); Ctrl+P / ⌘P (print, and "Save as PDF").
 */
export function isBlockedShortcut(event) {
  const { key, code, ctrlKey, metaKey, altKey, shiftKey } = event;
  if (key === 'F12' || code === 'F12') return true;
  if (!ctrlKey && !metaKey) return false;
  const letter = letterOf(event);
  if ((shiftKey || (metaKey && altKey)) && DEVTOOLS_LETTERS.includes(letter)) return true;
  return letter === 'u' || letter === 's' || letter === 'p';
}

/** Whether a copy or cut comes from a form field (the user's own typing), which stays allowed. */
export const isEditable = (target) => Boolean(target?.closest?.(EDITABLE));

/** On unless VITE_CONTENT_PROTECTION=false (in miata-web/.env), e.g. for a developer who needs developer tools. */
export function contentProtectionEnabled(env = import.meta.env) {
  return env.VITE_CONTENT_PROTECTION !== 'false';
}

const preventDefault = (event) => event.preventDefault();

function blockShortcut(event) {
  if (!isBlockedShortcut(event)) return;
  event.preventDefault();
  event.stopPropagation();
}

function blockCopy(event) {
  if (!isEditable(event.target)) event.preventDefault();
}

function blockMediaDrag(event) {
  if (event.target?.closest?.(MEDIA)) event.preventDefault();
}

/**
 * A `debugger` statement does nothing until developer tools are open; then it pauses the page every second. Built with
 * Function so the production minifier, which removes `debugger` statements, keeps it.
 */
function startDevtoolsTrap() {
  const trap = new Function('debugger');
  setInterval(trap, 1000);
}

let enabled = false;

/** Turns the protection on for the whole document. Safe to call more than once. */
export function enableContentProtection(doc = document) {
  if (enabled) return;
  enabled = true;
  doc.documentElement.dataset.contentProtection = '';
  // Capture phase: runs before any page handler and covers elements rendered later.
  doc.addEventListener('contextmenu', preventDefault, true);
  doc.addEventListener('keydown', blockShortcut, true);
  doc.addEventListener('copy', blockCopy, true);
  doc.addEventListener('cut', blockCopy, true);
  doc.addEventListener('dragstart', blockMediaDrag, true);
  startDevtoolsTrap();
}
