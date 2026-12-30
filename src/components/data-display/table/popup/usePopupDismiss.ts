import { effect } from "@angular/core";

type Options = {
  open: () => boolean;
  /** Tablonun kayan alanı; kayınca panel tetikleyicisinden kopar. */
  content: () => HTMLElement | null | undefined;
  /** İçindeki tıklama ve kaydırma paneli kapatmayan elemanlar. */
  inside: () => (Element | null | undefined)[];
  /** Panelin açtığı, body'ye taşınan listelerin seçicisi. */
  portals?: string;
  close: () => void;
};

/** Panel dışarı tıklama, Escape ve sayfa ya da tablo kayınca kapanır. */
const usePopupDismiss = ({ open, content, inside, portals, close }: Options) => {
  // methods
  const isInside = (event: Event) => {
    const path = event.composedPath();
    return (
      inside().some((element) => element && path.includes(element)) ||
      (portals !== undefined && path.some((node) => node instanceof Element && node.matches(portals)))
    );
  };

  const handleAway = (event: Event) => {
    if (!isInside(event)) close();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") close();
  };

  // effects
  effect((onCleanup) => {
    if (!open()) return;

    const scroller = content();
    scroller?.addEventListener("scroll", close);
    document.addEventListener("pointerdown", handleAway);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleAway, true);

    onCleanup(() => {
      scroller?.removeEventListener("scroll", close);
      document.removeEventListener("pointerdown", handleAway);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleAway, true);
    });
  });
};

export default usePopupDismiss;
