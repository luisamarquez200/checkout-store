import { type RefObject, useEffect, useEffectEvent } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focusableIn = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));

const trapTab = (event: KeyboardEvent, container: HTMLElement): void => {
  const active = document.activeElement;
  const items = focusableIn(container);
  const first = items.at(0);
  const last = items.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};

interface DialogBehaviorOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose?: () => void;
}

/**
 * Modal dialog behaviour (WAI-ARIA): moves focus to the dialog, keeps Tab inside, closes on Escape,
 * locks page scroll and gives focus back to the opener when it closes.
 */
export function useDialogBehavior({ open, containerRef, onClose }: DialogBehaviorOptions): void {
  const close = useEffectEvent(() => onClose?.());

  useEffect(() => {
    const container = containerRef.current;
    if (!open || !container) return undefined;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // The dialog itself takes focus: screen readers announce it and Tab reaches its first control.
    container.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'Tab') trapTab(event, container);
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [open, containerRef]);
}
