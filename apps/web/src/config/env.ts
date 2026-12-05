export interface AppEnv {
  apiUrl: string;
  paymentGatewayBaseUrl: string;
  paymentPublicKey: string;
}

export const env: AppEnv = {
  apiUrl: import.meta.env.VITE_API_URL ?? '',
  paymentGatewayBaseUrl: import.meta.env.VITE_PAYMENT_GATEWAY_BASE_URL ?? '',
  paymentPublicKey: import.meta.env.VITE_PAYMENT_PUBLIC_KEY ?? '',
};
