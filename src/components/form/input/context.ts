import { InjectionToken } from "@angular/core";
import type { Signal } from "@angular/core";

/** Eklerin, alanın aynı yanındaki kardeşleri arasındaki yerini bilmesini sağlar. */
export interface IInputContext {
  addonsBefore: Signal<readonly unknown[]>;
  addonsAfter: Signal<readonly unknown[]>;
}

export const HAR_INPUT_CONTEXT = new InjectionToken<IInputContext>("HAR_INPUT_CONTEXT");

export const getAddonClassName = (position: "before" | "after", addon: unknown, addons: readonly unknown[] = []) => {
  const index = Math.max(addons.indexOf(addon), 0);
  const isFirst = index === 0;
  const isLast = addons.length > 1 && index === addons.length - 1;

  return [
    `addon-${position}`,
    position === "after" && isFirst && addons.length > 1 ? "n-first" : "first",
    !isFirst && !isLast ? "middle" : undefined,
    isLast ? "last" : undefined,
  ]
    .filter(Boolean)
    .join(" ");
};
