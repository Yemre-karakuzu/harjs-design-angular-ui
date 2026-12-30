import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { isCount } from "./isCount";

export type GridSpan = number | "full" | (string & {});

@Component({
  selector: "har-grid-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_itemClassName()",
    "[style.--har-col-span]": "isCount(colSpan()) ? colSpan() : null",
    "[style.grid-column]": "isCount(colSpan()) || colSpan() === 'full' ? null : colSpan()",
    "[style.--har-row-span]": "isCount(rowSpan()) ? rowSpan() : null",
    "[style.grid-row]": "isCount(rowSpan()) || rowSpan() === 'full' ? null : rowSpan()",
  },
  template: `<ng-content />`,
})
export class HarGridItem {
  /** Kaplanan sütun sayısı, `full` ya da `grid-column` metni. */
  readonly colSpan = input<GridSpan>();
  /** Kaplanan satır sayısı, `full` ya da `grid-row` metni. */
  readonly rowSpan = input<GridSpan>();

  // variables
  protected readonly isCount = isCount;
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
