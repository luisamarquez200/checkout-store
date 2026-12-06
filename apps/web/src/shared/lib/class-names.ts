type ClassValue = string | false | null | undefined;

/** Joins the truthy class names: `cx(styles.button, loading && styles.loading)`. */
export const cx = (...values: ClassValue[]): string => values.filter(Boolean).join(' ');
