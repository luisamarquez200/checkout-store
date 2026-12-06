export interface AcceptanceContract {
  token: string;
  permalink: string;
}

/** Contracts the shopper accepts before paying; the backend relays them from the gateway. */
export interface AcceptanceTokens {
  endUserPolicy: AcceptanceContract;
  personalDataAuthorization: AcceptanceContract;
}
