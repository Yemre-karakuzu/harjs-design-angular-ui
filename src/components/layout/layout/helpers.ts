import type { LayoutSizeValue } from "./IProps";

export const LAYOUT_MOBILE_QUERY = "(max-width: 767px)";

/** Matches `SessionStorage.MenuIsLocked`. */
export const DEFAULT_SIDER_LOCK_KEY = "is-menu-locked";
/** Matches `DispatchEvent.MenuLock`. */
export const MENU_LOCK_EVENT = "menuLock";

export const toCssSize = (value?: LayoutSizeValue): string | undefined => {
  if (value == null) return undefined;
  return typeof value === "number" ? `${value}px` : value;
};

export const cssVars = (vars: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(vars).filter(([, value]) => value)) as Record<string, string>;

export const pickTheme = (specific?: string, fallback?: string) => specific ?? fallback;

export const getSiderStorageKey = (name?: string, pathname?: string) => {
  if (!name) return DEFAULT_SIDER_LOCK_KEY;
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  return `${path}::${name}::sider-pinned`;
};

export const parseStoredPinned = (raw: string | null): boolean | null => {
  if (raw == null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "boolean") return parsed;
  } catch {
    /* Sider historically wrote String(true|false) */
  }
  if (raw === "true") return true;
  if (raw === "false") return false;
  return null;
};

export const persistSiderPinned = (pinned: boolean, name?: string) => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(getSiderStorageKey(name), String(pinned));
    if (name) {
      window.sessionStorage.setItem(DEFAULT_SIDER_LOCK_KEY, String(pinned));
    }
    window.dispatchEvent(new Event(MENU_LOCK_EVENT));
  } catch {
    /* private mode / blocked storage */
  }
};

export const readSiderPinned = (name?: string): boolean | null => {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredPinned(window.sessionStorage.getItem(getSiderStorageKey(name)));
  } catch {
    return null;
  }
};
