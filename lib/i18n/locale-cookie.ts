import { LOCALE_COOKIE, type Locale } from "./config";

/** Remembers the chosen language for a year; the proxy honours it on future visits. */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
