import { createHash } from 'node:crypto';

/** SHA-256 of reference + amount in cents + currency + integrity secret, as lowercase hex. */
export const buildIntegritySignature = (
  reference: string,
  amountInCents: number,
  currency: string,
  integritySecret: string,
): string =>
  createHash('sha256')
    .update(`${reference}${amountInCents}${currency}${integritySecret}`)
    .digest('hex');
