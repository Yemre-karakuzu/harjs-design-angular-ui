import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import type { AlignContent, AlignItems, AutoFlow, JustifyContent, Length } from "../types";
import { isCount } from "./isCount";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";

@Component({
  selector: "har-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_gridClassName()",
    "[style.--har-grid-cols]": "isCount(columns()) ? columns() : null",
    "[style.--har-grid-rows]": "isCount(rows()) ? rows() : null",
    "[style.grid-template-columns]": "isCount(columns()) ? null : columns()",
    "[style.grid-template-rows]": "isCount(rows()) ? null : rows()",
    "[style.gap]": "ToLength(gap())",
    "[style.row-gap]": "ToLength(rowGap())",
    "[style.column-gap]": "ToLength(columnGap())",
    "[style.width]": "ToLength(width())",
    "[style.height]": "ToLength(height())",
  },
  template: `<ng-content />`,
})
export class HarGrid {
  /** Sütun sayısı ya da `grid-template-columns` metni. */
  readonly columns = input<number | string>();
  /** Satır sayısı ya da `grid-template-rows` metni. */
  readonly rows = input<number | string>();
  readonly autoFlow = input<AutoFlow>();
  readonly justifyItems = input<AlignItems>();
  readonly alignItems = input<AlignItems>();
  readonly justifyContent = input<JustifyContent>();
  readonly alignContent = input<AlignContent>();
  readonly gap = input<Length>();
  readonly rowGap = input<Length>();
  readonly columnGap = input<Length>();
  readonly width = input<Length>();
  readonly height = input<Length>();
  readonly inline = input(false, { transform: booleanAttribute });

  // variables
  protected readonly isCount = isCount;
  protected readonly ToLength = STYLE.ToLength;
  protected readonly _gridClassName = computed(() =>
    [
      "har-grid",
      this.inline() ? "inline-grid" : "grid",
      isCount(this.columns()) ? "grid-columns" : undefined,
      isCount(this.rows()) ? "grid-rows" : undefined,
      this.autoFlow() ? `grid-auto-flow-${this.autoFlow()?.replace(/\s+/g, "-")}` : undefined,
      this.justifyItems() ? `justify-items-${this.justifyItems()}` : undefined,
      this.alignItems() ? `align-items-${this.alignItems()}` : undefined,
      this.justifyContent() ? `justify-content-${this.justifyContent()}` : undefined,
      this.alignContent() ? `align-content-${this.alignContent()}` : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );
}
