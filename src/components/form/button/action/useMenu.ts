import { afterRenderEffect, signal } from "@angular/core";
import type { ElementRef, Signal } from "@angular/core";
import { menuPosition, nextMenuIndex } from "./helpers";

// Caner: menü tetikleyicinin 6px altında (ya da üstünde) açılır.
const MENU_GAP = 6;

let menuCount = 0;

/** Button.Action ve Button.Split'in açılır menüsü: konum, klavye, dışarı tıklama ve odak. */
const useMenu = (
  _list: Signal<ElementRef<HTMLElement> | undefined>,
  getAnchor: () => HTMLElement,
  getTrigger: () => HTMLButtonElement | null | undefined,
) => {
  // states
  const open = signal(false);

  // variables
  const menuId = `har-menu-${++menuCount}`;

  // methods
  const getItems = (list: HTMLElement | undefined) =>
    Array.from(list?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);

  const close = () => open.set(false);

  const toggle = () => open.update((current) => !current);

  /** Öğe seçilince önce menü kapanır ve odak tetikleyiciye döner, sonra düğmenin kendi olayı çalışır. */
  const handleItemClick = () => {
    close();
    getTrigger()?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent) => {
    const items = getItems(_list()?.nativeElement);
    const next = nextMenuIndex(items.indexOf(document.activeElement as HTMLButtonElement), items.length, event.key);
    if (next === null) return;

    event.preventDefault();
    items[next]?.focus();
  };

  const updatePosition = (list: HTMLElement) => {
    const position = menuPosition(
      getAnchor().getBoundingClientRect(),
      list.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      MENU_GAP,
    );

    list.style.top = `${position.top}px`;
    list.style.left = `${position.left}px`;
    list.style.visibility = "visible";
    list.style.opacity = "1";
  };

  // effects
  // Menü açıldığında konumla, ilk öğeye odaklan; dışarı tıklama, Escape ve yeniden boyutlandırmada kapat.
  afterRenderEffect((onCleanup) => {
    const list = _list()?.nativeElement;
    if (!list) return;

    updatePosition(list);
    getItems(list)[0]?.focus();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (getAnchor().contains(target) || list.contains(target)) return;
      close();
    };

    const handleKeys = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      getTrigger()?.focus();
    };

    window.addEventListener("resize", close);
    // Split okunun tıklaması yukarı çıkmaz; dışarı tıklama bu yüzden capture aşamasında dinlenir
    document.addEventListener("click", handleClickOutside, true);
    document.addEventListener("keydown", handleKeys);

    onCleanup(() => {
      window.removeEventListener("resize", close);
      document.removeEventListener("click", handleClickOutside, true);
      document.removeEventListener("keydown", handleKeys);
    });
  });

  return { open, menuId, close, toggle, handleItemClick, handleMenuKeyDown };
};

export default useMenu;
