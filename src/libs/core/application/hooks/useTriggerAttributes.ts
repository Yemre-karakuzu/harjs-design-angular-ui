import { afterRenderEffect } from "@angular/core";
import OVERLAY from "../../../infrastructure/shared/OVERLAY";

/** React'te `cloneElement` ile verilen ARIA niteliklerini tetikleyici elemana yazar; `null` olan nitelik kaldırılır. */
const useTriggerAttributes = (
  getRoot: () => Element | null | undefined,
  getAttributes: () => Record<string, string | null>,
) => {
  // effects
  afterRenderEffect(() => {
    const attributes = getAttributes();
    const target = OVERLAY.GetTrigger(getRoot() ?? null);
    if (!target) return;

    Object.entries(attributes).forEach(([name, value]) => {
      if (value === null) target.removeAttribute(name);
      else target.setAttribute(name, value);
    });
  });
};

export default useTriggerAttributes;
