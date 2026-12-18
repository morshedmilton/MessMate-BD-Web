// Single home for the JWT (contract §4). Stored in localStorage['mm_token'] and mirrored in memory
// so the axios interceptor can read it synchronously. Never put the token in a URL.

const TOKEN_KEY = "mm_token";

let memoryToken: string | null = null;
let hydrated = false;

export function getToken(): string | null {
  if (!hydrated) {
    hydrated = true;
    try {
      memoryToken = localStorage.getItem(TOKEN_KEY);
    } catch {
      memoryToken = null;
    }
  }
  return memoryToken;
}

export function setToken(token: string | null): void {
  memoryToken = token;
  hydrated = true;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage blocked (private mode / quota): the in-memory copy still serves this tab.
  }
}

export function clearToken(): void {
  setToken(null);
}
