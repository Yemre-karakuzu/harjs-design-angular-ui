import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Length } from "../types";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";

const DIRECTION_CLASS = {
  "flex-start": "is-start",
  center: "is-center",
  "flex-end": "is-end",
} as const;

@Component({
  selector: "har-box",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_boxClassName()",
    "[style.gap]": "_gap()",
  },
  template: `<ng-content />`,
})
export class HarBox {
  readonly direction = input<"flex-start" | "center" | "flex-end">("flex-start");
  readonly gap = input<Length>();

  // variables
  protected readonly _gap = computed(() => STYLE.ToLength(this.gap()));
  protected readonly _boxClassName = computed(() => `har-box ${DIRECTION_CLASS[this.direction()]}`);
}
