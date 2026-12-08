import styles from './quantity-stepper.module.scss';

export interface QuantityStepperProps {
  /** Names the control for assistive technologies, e.g. "Cantidad". */
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  decrementLabel: string;
  incrementLabel: string;
}

/** Compact − value + control; each button is disabled at its limit. */
export function QuantityStepper({
  label,
  value,
  min = 1,
  max,
  onChange,
  decrementLabel,
  incrementLabel,
}: QuantityStepperProps) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <button
        type="button"
        className={styles.button}
        aria-label={decrementLabel}
        disabled={value <= min}
        onClick={() => {
          onChange(value - 1);
        }}
      >
        <span aria-hidden="true">−</span>
      </button>
      <output className={styles.value} aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className={styles.button}
        aria-label={incrementLabel}
        disabled={value >= max}
        onClick={() => {
          onChange(value + 1);
        }}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
