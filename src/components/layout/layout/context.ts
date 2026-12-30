import {
  DestroyRef,
  InjectionToken,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import type { ILayoutSlotProps, ILayoutSlots } from "./IProps";
import { LAYOUT_MOBILE_QUERY, persistSiderPinned } from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ILayoutLocale from "../../../libs/core/application/locales/layout/ILayoutLocale";
import LayoutEN from "../../../libs/core/application/locales/layout/en";
import LayoutTR from "../../../libs/core/application/locales/layout/tr";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import UID from "../../../libs/infrastructure/shared/UID";

/** Sider'ın durumunu kurar; en dış Layout ya da Layout dışında kullanılan Sider çağırır. */
export const createLayoutSider = (name: () => string | undefined) => {
  // states
  /** Sayfadaki Sider sayısı; başka bir bileşenin içinde çizilenler de sayılır. */
  const count = signal(0);
  const isMobile = signal(false);
  const pinned = signal(true);
  const peeking = signal(false);
  const overlayOpen = signal(false);

  // hooks
  const siderId = UID.Next("har-layout-sider");
  const destroyRef = inject(DestroyRef);

  // variables
  const hasSider = computed(() => count() > 0);
  const expanded = computed(() => overlayOpen() || (!isMobile() && (pinned() || peeking())));

  // methods
  const setPinned = (next: boolean) => {
    pinned.set(next);
    persistSiderPinned(next, name());
  };

  const closeOverlay = () => {
    overlayOpen.set(false);
  };

  const toggleOverlay = () => {
    overlayOpen.update((open) => !open);
  };

  const handleEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeOverlay();
  };

  // effects
  afterNextRender(() => {
    const media = window.matchMedia(LAYOUT_MOBILE_QUERY);
    const apply = () => isMobile.set(media.matches);
    apply();
    media.addEventListener("change", apply);
    destroyRef.onDestroy(() => media.removeEventListener("change", apply));
  });

  // Mobilde hover ile açılma, masaüstünde üst katman kullanılmaz
  effect(() => {
    if (isMobile()) peeking.set(false);
    else closeOverlay();
  });

  effect((onCleanup) => {
    if (!overlayOpen()) return;

    const unlockScroll = untracked(OVERLAY.LockScroll);
    document.addEventListener("keydown", handleEscape);
    onCleanup(() => {
      document.removeEventListener("keydown", handleEscape);
      unlockScroll();
    });
  });

  return {
    name,
    siderId,
    count,
    hasSider,
    isMobile: isMobile.asReadonly(),
    pinned,
    peeking,
    overlayOpen: overlayOpen.asReadonly(),
    expanded,
    setPinned,
    toggleOverlay,
    closeOverlay,
  };
};

export type LayoutSiderState = ReturnType<typeof createLayoutSider>;

type LayoutSlotKey = keyof ILayoutSlots;

/** Layout'un parçalarına verdiği değerler. */
export interface ILayoutContext {
  sider: LayoutSiderState;
  locale: () => string | undefined;
  /** Parçaya uygulanacak sınıf ve stiller; en içteki Layout'unki önce gelir. */
  getParts: (key: LayoutSlotKey) => ILayoutSlotProps[];
}

export const HAR_LAYOUT_CONTEXT = new InjectionToken<ILayoutContext>("HAR_LAYOUT_CONTEXT");

/** Sider'ın durumu; Layout dışında `null` döner. */
export const useLayoutSider = () => inject(HAR_LAYOUT_CONTEXT, { optional: true })?.sider ?? null;

export const translateLayout = (locale: () => string | undefined) =>
  useTranslation<ILayoutLocale>(locale, { tr: LayoutTR, en: LayoutEN }).t;

export const useLayoutTranslation = () => {
  // hooks
  const layout = inject(HAR_LAYOUT_CONTEXT, { optional: true });

  return translateLayout(() => layout?.locale());
};

export const useLayoutPart = (key: LayoutSlotKey) => {
  // hooks
  const layout = inject(HAR_LAYOUT_CONTEXT, { optional: true });

  // variables
  const parts = computed(() => layout?.getParts(key) ?? []);

  return {
    getClass: (...own: (string | false | undefined)[]) =>
      [...own, ...parts().map((part) => part.class)].filter(Boolean).join(" "),
    getStyle: (own: Record<string, string> = {}): Record<string, string> =>
      Object.assign({}, own, ...parts().map((part) => part.style)),
  };
};
