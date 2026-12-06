import { parseEnv } from './env.schema';

export type { AppEnv } from './env.schema';

/** The only place that reads import.meta.env. */
export const env = parseEnv(import.meta.env);
