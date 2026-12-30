import { afterRenderEffect, untracked } from "@angular/core";

interface IOptions {
  /** İzlenen elemanlar; ilki (katman) DOM'da yoksa izleme başlamaz. Okunan signal'ler değişince yeniden kurulur. */
  targets: () => (Element | null | undefined)[];
  /** Katmanı ölçüp yerleştirir. */
  update: () => void;
}

/** Açık katmanı yerleştirir; sayfa kayınca ya da izlenen elemanların boyutu değişince konumunu tazeler. */
const useFollow = (active: () => boolean, { targets, update }: IOptions) => {
  // refs
  let _frame = 0;

  // methods
  const schedule = () => {
    if (_frame) return;
    _frame = window.requestAnimationFrame(() => {
      _frame = 0;
      update();
    });
  };

  // effects
  afterRenderEffect((onCleanup) => {
    if (!active()) return;
    const elements = targets();
    if (!elements[0]) return;

    untracked(update);

    const observer = new ResizeObserver(schedule);
    elements.forEach((element) => element && observer.observe(element));
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });

    onCleanup(() => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.cancelAnimationFrame(_frame);
      _frame = 0;
    });
  });
};

export default useFollow;
