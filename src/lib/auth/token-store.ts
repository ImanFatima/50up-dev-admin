/**
 * Plain module-level store for the current access token — deliberately not
 * React state. `api-client.ts` reads/writes it directly (including from its
 * background 401-refresh flow, which happens outside any component's
 * lifecycle), and `AuthProvider` subscribes to mirror it into `user`/`status`
 * for the rest of the app.
 */
type TokenListener = (token: string | null) => void;

let currentToken: string | null = null;
const listeners = new Set<TokenListener>();

export function getStoredAccessToken(): string | null {
  return currentToken;
}

export function setStoredAccessToken(token: string | null): void {
  currentToken = token;
  listeners.forEach((listener) => listener(token));
}

/** Only notified of *future* changes — does not fire immediately with the current value. */
export function subscribeToAccessToken(listener: TokenListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
