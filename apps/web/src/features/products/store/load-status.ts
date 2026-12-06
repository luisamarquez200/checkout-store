export const LoadStatus = {
  IDLE: 'IDLE',
  LOADING: 'LOADING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
} as const;
export type LoadStatus = (typeof LoadStatus)[keyof typeof LoadStatus];
