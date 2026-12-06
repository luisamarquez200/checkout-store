import { cx } from '@/shared/lib/class-names';
import styles from './stepper.module.scss';

export interface StepperProps {
  steps: readonly string[];
  /** Zero-based index of the current step. */
  current: number;
  label: string;
}

export function Stepper({ steps, current, label }: StepperProps) {
  return (
    <nav aria-label={label}>
      <ol className={styles.steps}>
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={cx(
              styles.step,
              index < current && styles.done,
              index === current && styles.current,
            )}
          >
            <span className={styles.marker} aria-hidden="true">
              {index + 1}
            </span>
            <span className={styles.label}>{step}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
