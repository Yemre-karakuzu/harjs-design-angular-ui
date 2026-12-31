import { DestroyRef, afterRenderEffect, afterNextRender, inject } from "@angular/core";

/**
 * Yapışık sütunların kaydırma payını ölçüp yazar ve kenar gölgesini açar. `remeasureKey` değişince,
 * tablo ya da kapsayıcı boyut değiştirince yeniden ölçülür. Dönen fonksiyon kaydırmada çağrılır.
 */
const useStickyColumns = (content: () => HTMLElement | undefined, remeasureKey: () => unknown) => {
  // refs
  let _observer: ResizeObserver | undefined;

  // methods
  const placeCells = (
    rows: NodeListOf<HTMLTableRowElement>,
    isScrolledFromLeft: boolean,
    isScrolledFromRight: boolean,
  ) => {
    let measuredLeftInset = 0;

    rows.forEach((row) => {
      const cells = [...row.children].filter((node): node is HTMLElement => node instanceof HTMLElement);

      const place = (side: "left" | "right", isScrolled: boolean) => {
        const sideCells = cells.filter((cell) => cell.dataset.stickyPosition === side);
        if (side === "right") sideCells.reverse();

        let offset = 0;
        sideCells.forEach((cell, index) => {
          cell.style.zIndex = String((cell.nodeName === "TH" ? 30 : 5) + index);
          cell.style[side] = `${offset}px`;
          cell.classList.toggle("active-sticky", isScrolled && index === sideCells.length - 1);
          offset += cell.offsetWidth;
        });

        return offset;
      };

      const leftInset = place("left", isScrolledFromLeft);
      if (row.parentElement?.tagName === "THEAD") measuredLeftInset = Math.max(measuredLeftInset, leftInset);
      place("right", isScrolledFromRight);
    });

    return measuredLeftInset;
  };

  const handleScroll = () => {
    const element = content();
    if (!element) return;

    const maxScrollLeft = Math.max(0, element.scrollWidth - element.clientWidth);
    const isScrolledFromLeft = element.scrollLeft > 1;
    const isScrolledFromRight = element.scrollLeft < maxScrollLeft - 1;

    requestAnimationFrame(() => {
      const leftInset = placeCells(
        element.querySelectorAll<HTMLTableRowElement>("table > thead > tr"),
        isScrolledFromLeft,
        isScrolledFromRight,
      );
      placeCells(
        element.querySelectorAll<HTMLTableRowElement>("table > tbody > tr"),
        isScrolledFromLeft,
        isScrolledFromRight,
      );
      element.style.setProperty("--har-table-sticky-inset-left", `${leftInset}px`);
    });
  };

  // effects
  afterNextRender(() => {
    const element = content();
    if (!element) return;

    _observer = new ResizeObserver(handleScroll);
    _observer.observe(element);

    const table = element.querySelector("table");
    if (table) _observer.observe(table);
  });
  afterRenderEffect(() => {
    remeasureKey();
    handleScroll();
  });
  inject(DestroyRef).onDestroy(() => _observer?.disconnect());

  return handleScroll;
};

export default useStickyColumns;
