const AUTH_STORAGE_KEYS = [
  "token",
  "user",
  "userType",
  "company",
  "company_id",
  "active_company_id",
  "companyInfo",
  "employee_id",
  "user_id",
  "supplier",
  "companies",
];

type JwtPayload = {
  exp?: number;
};

function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as JwtPayload;
  } catch {
    return null;
  }
}

export function isAuthTokenExpired(token: string | null | undefined): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;
  return payload.exp * 1000 <= Date.now();
}

export function clearAuthSession(): void {
  AUTH_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
}

export function redirectToLoginIfNeeded(): void {
  const path = window.location.pathname;
  if (path === "/login" || path === "/") return;
  window.location.href = "/login";
}

export function handleUnauthorizedSession(): void {
  clearAuthSession();
  redirectToLoginIfNeeded();
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as {
    response?: { data?: { message?: string; error?: string } };
    message?: string;
  };
  return (
    axiosErr?.response?.data?.message ||
    axiosErr?.response?.data?.error ||
    axiosErr?.message ||
    fallback
  );
}
