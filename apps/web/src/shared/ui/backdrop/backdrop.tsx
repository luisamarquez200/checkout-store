import { type ReactNode, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDialogBehavior } from '@/shared/ui/dialog-behavior';
import styles from './backdrop.module.scss';

export interface BackdropProps {
  open: boolean;
  title: string;
  /** Omit to make the front layer mandatory (e.g. while a payment is being processed). */
  onClose?: () => void;
  children: ReactNode;
}

/** Material backdrop: the page stays visible behind and a front layer slides up with content. */
export function Backdrop({ open, title, onClose, children }: BackdropProps) {
  const titleId = useId();
  const layerRef = useRef<HTMLElement>(null);
  useDialogBehavior({ open, containerRef: layerRef, onClose });

  if (!open) return null;
  return createPortal(
    <div className={styles.backLayer}>
      <section
        ref={layerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={styles.frontLayer}
      >
        <span className={styles.handle} aria-hidden="true" />
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </section>
    </div>,
    document.body,
  );
}
