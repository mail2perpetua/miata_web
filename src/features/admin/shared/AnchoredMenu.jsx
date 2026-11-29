import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';
import { Button } from '@/components';

/**
 * A small icon button that opens a menu of actions (used in admin list rows: the ⋮ menu, the offer letter choice).
 * `items`: [{ key, label, icon, onSelect, hint?, disabled?, danger?, badge? }]; `hint` is shown under the label and
 * `badge` (a node) after it.
 *
 * The menu is rendered in a portal with fixed positioning, so the table's horizontal scroll container cannot clip it,
 * and opens upwards when there is no room below. Keyboard: ↑ ↓ Home End move, Enter selects, Escape closes (back to
 * the button), Tab closes. Clicks inside never reach the row's own click handler.
 */
export function AnchoredMenu({ label, items, icon = MoreVertical, tooltip, loading = false, menuClassName = '' }) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const focusTrigger = () => anchorRef.current?.querySelector('button')?.focus();

  // Place the menu under the button (right-aligned), or above it when it would run off the bottom of the window.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const anchor = anchorRef.current;
    if (!open || !menu || !anchor) return;
    const r = anchor.getBoundingClientRect();
    const { offsetHeight: h, offsetWidth: w } = menu;
    const below = r.bottom + 6;
    const above = r.top - 6 - h;
    menu.style.top = `${below + h <= window.innerHeight - 8 || above < 8 ? below : above}px`;
    menu.style.left = `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))}px`;
    menu.style.visibility = 'visible';
    menu.querySelector('[role="menuitem"]:not(:disabled)')?.focus();
  }, [open]);

  // Close on a click elsewhere, on scrolling (the menu would drift from its button) and on resizing.
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => !menuRef.current?.contains(e.target) && !anchorRef.current?.contains(e.target);
    const onDown = (e) => outside(e) && setOpen(false);
    const onScroll = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    const onResize = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const onKeyDown = (e) => {
    const enabled = [...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    const i = enabled.indexOf(document.activeElement);
    const moveTo = (index) => {
      e.preventDefault();
      enabled[(index + enabled.length) % enabled.length]?.focus();
    };
    if (e.key === 'ArrowDown') moveTo(i + 1);
    else if (e.key === 'ArrowUp') moveTo(i - 1);
    else if (e.key === 'Home') moveTo(0);
    else if (e.key === 'End') moveTo(enabled.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      focusTrigger();
    } else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <span className="action-menu__anchor" ref={anchorRef}>
      <Button
        variant="ghost"
        size="sm"
        icon={icon}
        loading={loading}
        tooltip={tooltip}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      />
      {open &&
        createPortal(
          // Clicks inside must not reach the table row (React events bubble through portals).
          <div
            id={menuId}
            ref={menuRef}
            role="menu"
            aria-label={label}
            className={`action-menu ${menuClassName}`.trim()}
            onKeyDown={onKeyDown}
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((item, index) => (
              <Fragment key={item.key}>
                {item.danger && index > 0 && <div className="dropdown__divider" role="separator" />}
                <button
                  type="button"
                  role="menuitem"
                  className={`dropdown__item ${item.danger ? 'dropdown__item--danger' : ''}`}
                  disabled={Boolean(item.disabled)}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                >
                  <item.icon aria-hidden="true" />
                  <span className="dropdown__item-text">
                    {item.label}
                    {item.hint && <small>{item.hint}</small>}
                  </span>
                  {item.badge}
                </button>
              </Fragment>
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}
