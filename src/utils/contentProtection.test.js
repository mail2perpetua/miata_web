import { describe, expect, it } from 'vitest';
import { contentProtectionEnabled, isBlockedShortcut, isEditable } from './contentProtection';

const key = (code, mods = {}) => ({
  code,
  key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe('isBlockedShortcut', () => {
  it('blocks the developer-tool shortcuts', () => {
    expect(isBlockedShortcut(key('F12'))).toBe(true);
    for (const code of ['KeyI', 'KeyJ', 'KeyC', 'KeyK']) {
      expect(isBlockedShortcut(key(code, { ctrlKey: true, shiftKey: true }))).toBe(true);
    }
    // macOS: ⌘⌥I / J / C (⌥ turns `key` into another character), ⌘⇧C.
    expect(isBlockedShortcut({ ...key('KeyI', { metaKey: true, altKey: true }), key: 'ˆ' })).toBe(true);
    expect(isBlockedShortcut({ ...key('KeyJ', { metaKey: true, altKey: true }), key: '∆' })).toBe(true);
    expect(isBlockedShortcut(key('KeyC', { metaKey: true, shiftKey: true }))).toBe(true);
  });

  it('blocks view source, save page and print', () => {
    expect(isBlockedShortcut(key('KeyU', { ctrlKey: true }))).toBe(true);
    expect(isBlockedShortcut({ ...key('KeyU', { metaKey: true, altKey: true }), key: '¨' })).toBe(true);
    expect(isBlockedShortcut(key('KeyS', { ctrlKey: true }))).toBe(true);
    expect(isBlockedShortcut(key('KeyS', { metaKey: true }))).toBe(true);
    expect(isBlockedShortcut(key('KeyP', { ctrlKey: true }))).toBe(true);
    expect(isBlockedShortcut(key('KeyP', { metaKey: true }))).toBe(true);
  });

  it('leaves everyday shortcuts and typing alone (copying is stopped by the copy event, not the keys)', () => {
    for (const code of ['KeyC', 'KeyV', 'KeyX', 'KeyA', 'KeyZ', 'KeyF', 'KeyJ', 'KeyK']) {
      expect(isBlockedShortcut(key(code, { ctrlKey: true }))).toBe(false);
    }
    expect(isBlockedShortcut(key('KeyI'))).toBe(false);
    expect(isBlockedShortcut(key('KeyI', { shiftKey: true }))).toBe(false);
    expect(isBlockedShortcut(key('Escape'))).toBe(false);
    expect(isBlockedShortcut(key('F5'))).toBe(false);
  });

  it('follows the typed letter on other keyboard layouts', () => {
    // Dvorak: the key in QWERTY's K position types "t" — Ctrl+Shift+T (reopen tab) stays free.
    expect(isBlockedShortcut({ ...key('KeyK', { ctrlKey: true, shiftKey: true }), key: 'T' })).toBe(false);
    // A non-Latin layout falls back to the key position.
    expect(isBlockedShortcut({ ...key('KeyI', { ctrlKey: true, shiftKey: true }), key: 'Ш' })).toBe(true);
  });
});

describe('isEditable', () => {
  // Stand-ins for DOM elements: only `closest` matters.
  const inside = (match) => ({ closest: (selector) => (match && selector.includes(match) ? {} : null) });

  it('lets form fields copy and cut, and nothing else', () => {
    expect(isEditable(inside('input'))).toBe(true);
    expect(isEditable(inside('textarea'))).toBe(true);
    expect(isEditable(inside('[contenteditable="true"]'))).toBe(true);
    expect(isEditable(inside(null))).toBe(false);
    expect(isEditable(null)).toBe(false);
    expect(isEditable({})).toBe(false); // a text node has no `closest`
  });
});

describe('contentProtectionEnabled', () => {
  it('is on everywhere (development included) unless VITE_CONTENT_PROTECTION=false', () => {
    expect(contentProtectionEnabled({ PROD: true })).toBe(true);
    expect(contentProtectionEnabled({ PROD: false })).toBe(true);
    expect(contentProtectionEnabled({ PROD: false, VITE_CONTENT_PROTECTION: 'true' })).toBe(true);
    expect(contentProtectionEnabled({ PROD: true, VITE_CONTENT_PROTECTION: '' })).toBe(true);
    expect(contentProtectionEnabled({ PROD: false, VITE_CONTENT_PROTECTION: 'false' })).toBe(false);
    expect(contentProtectionEnabled({ PROD: true, VITE_CONTENT_PROTECTION: 'false' })).toBe(false);
  });
});
