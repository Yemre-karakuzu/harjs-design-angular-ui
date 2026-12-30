import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Icons } from "../../libs/infrastructure/types";
import { ICON_PATHS } from "./paths";

/**
 * Phosphor ikonu. Kök eleman doğrudan `svg`'dir; kütüphanenin CSS'i ikonu `> svg` ile seçer.
 *
 * @example
 * ```html
 * <svg harIcon="Add" [size]="20" />
 * ```
 */
@Component({
  selector: "svg[harIcon]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    viewBox: "0 0 256 256",
    "aria-hidden": "true",
    "[attr.width]": "size()",
    "[attr.height]": "size()",
    "[attr.fill]": "fill()",
  },
  template: `@if (path(); as d) {<svg:path [attr.d]="d" />}`,
})
export class HarIcon {
  readonly icon = input.required<Icons>({ alias: "harIcon" });
  readonly size = input<string | number>(16);
  readonly fill = input("currentColor");

  // variables
  protected readonly path = computed<string | undefined>(() => ICON_PATHS[this.icon()]);
}
