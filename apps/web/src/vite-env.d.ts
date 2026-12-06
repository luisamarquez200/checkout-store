/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_PAYMENT_GATEWAY_BASE_URL?: string;
  readonly VITE_PAYMENT_PUBLIC_KEY?: string;
  readonly VITE_BASE_FEE_IN_CENTS?: string;
  readonly VITE_DELIVERY_FEE_IN_CENTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
