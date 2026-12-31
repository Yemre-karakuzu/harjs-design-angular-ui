import { afterRenderEffect } from "@angular/core";
import type { IValidationProps } from "../../../infrastructure/types/IGlobalProps";

// Aynı gönderimde hata alan alanlar burada toplanır; yalnızca sayfadaki ilk alana kaydırılır.
const PENDING = new Set<Element>();

const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

const scrollToFirst = () => {
  const [first, ...rest] = Array.from(PENDING).filter((element) => element.isConnected);
  PENDING.clear();
  if (!first) return;

  const target = rest.reduce((top, element) => (isBefore(element, top) ? element : top), first);
  const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: isReduced ? "auto" : "smooth", block: "center" });
};

/** `validation.scrollTo` açıkken alan hata aldığında sayfayı o alana kaydırır. */
const useValidationScroll = (
  getTarget: () => Element | null | undefined,
  validation: () => IValidationProps["validation"],
) => {
  // refs
  let _wasActive = false;

  // effects
  // Hata metni belirdiğinde çalışır; metin değişirse yeniden kaydırmaz.
  afterRenderEffect(() => {
    const element = getTarget();
    const isActive = Boolean(validation()?.scrollTo && validation()?.text && element);
    const isNew = isActive && !_wasActive;
    _wasActive = isActive;
    if (!isNew || !element) return;

    if (PENDING.size === 0) requestAnimationFrame(scrollToFirst);
    PENDING.add(element);
  });
};

export default useValidationScroll;
