import { afterRenderEffect, computed, signal } from "@angular/core";
import { ClampTablePopup } from "../Helpers";

type Coordinate = { x: number; y: number };

/** Paneli tetikleyicinin altına koyar, ekrana sığmıyorsa içeri alır. `coordinate` panel kapalıyken `null` döner. */
const useAnchoredPosition = (coordinate: () => Coordinate | null, popup: () => HTMLElement | undefined) => {
  // states
  const clamped = signal<Coordinate | null>(null);

  // effects
  // Panel çizildikten sonra ölçülür; tarayıcı ekrana basmadan yerine oturur
  afterRenderEffect(() => {
    const origin = coordinate();
    const element = popup();
    clamped.set(origin && element ? ClampTablePopup(origin, element.getBoundingClientRect()) : null);
  });

  return computed(() => clamped() ?? coordinate() ?? { x: 0, y: 0 });
};

export default useAnchoredPosition;
