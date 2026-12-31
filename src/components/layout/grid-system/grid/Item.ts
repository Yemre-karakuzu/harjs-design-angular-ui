import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { isCount } from "./isCount";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";

export type GridSpan = number | "full" | (string & {});

@Component({
  selector: "har-grid-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_itemClassName()",
    "[style]": "_style()",
  },
  template: `<ng-content />`,
})
export class HarGridItem {
  /** Kaplanan sütun sayısı, `full` ya da `grid-column` metni. */
  readonly colSpan = input<GridSpan>();
  /** Kaplanan satır sayısı, `full` ya da `grid-row` metni. */
  readonly rowSpan = input<GridSpan>();

  // variables
  protected readonly _style = computed(() =>
    STYLE.Compact({
      [isCount(this.colSpan()) ? "--har-col-span" : "grid-column"]: this.colSpan() === "full" ? undefined : this.colSpan(),
      [isCount(this.rowSpan()) ? "--har-row-span" : "grid-row"]: this.rowSpan() === "full" ? undefined : this.rowSpan(),
    }),
  );
  protected readonly _itemClassName = computed(() =>
    [
      "har-grid-item",
      isCount(this.colSpan()) ? "col-span" : undefined,
      this.colSpan() === "full" ? "col-span-full" : undefined,
      isCount(this.rowSpan()) ? "row-span" : undefined,
      this.rowSpan() === "full" ? "row-span-full" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );
}
