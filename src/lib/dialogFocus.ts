import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

// Keyboard behaviour shared by the sheet and the confirm dialog: focus moves
// in when one opens, Tab stays inside, Escape closes, and focus goes back to
// where it was. Dialogs can sit on top of each other (a delete question over a
// form), so only the top one reacts to keys.

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface DialogStack<T> {
  push: (item: T) => void;
  remove: (item: T) => void;
  isTop: (item: T) => boolean;
  size: () => number;
}

export function createDialogStack<T>(): DialogStack<T> {
  const items: T[] = [];
  return {
    push: (item) => void items.push(item),
    remove: (item) => {
      const i = items.lastIndexOf(item);
      if (i >= 0) items.splice(i, 1);
    },
    isTop: (item) => items.length > 0 && items[items.length - 1] === item,
    size: () => items.length,
  };
}

/**
 * Where Tab should go so focus stays inside, or null to let the browser move
 * it normally. `active` is the focused item, or null when focus is on the
 * dialog itself or somewhere outside it.
 */
export function wrapTab<T>(items: T[], active: T | null, backwards: boolean): T | null {
  if (items.length === 0) return null;
  const first = items[0];
  const last = items[items.length - 1];
  if (active === null || !items.includes(active)) return backwards ? last : first;
  if (backwards && active === first) return last;
  if (!backwards && active === last) return first;
  return null;
}

const openDialogs = createDialogStack<symbol>();
let bodyOverflow = '';

export function useDialogFocus(open: boolean, onClose: () => void, panel: RefObject<HTMLElement>, initial?: RefObject<HTMLElement>): void {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const me = Symbol('dialog');
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (openDialogs.size() === 0) {
      bodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openDialogs.push(me);
    if (!panel.current?.contains(document.activeElement)) (initial?.current ?? panel.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (!openDialogs.isTop(me)) return;
      if (e.key === 'Escape') {
        close.current();
      } else if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
        const active = items.find((el) => el === document.activeElement) ?? null;
        const target = wrapTab(items, active, e.shiftKey);
        if (target || items.length === 0) e.preventDefault();
        target?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openDialogs.remove(me);
      if (openDialogs.size() === 0) document.body.style.overflow = bodyOverflow;
      if (before?.isConnected) before.focus();
    };
  }, [open, panel, initial]);
}
