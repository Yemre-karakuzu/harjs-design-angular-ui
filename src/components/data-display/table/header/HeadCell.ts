import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from "@angular/core";
import { HarIcon } from "../../../icons";
import { ExtractKey } from "../Helpers";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { TableColumnProps } from "../../../../libs/infrastructure/types";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";

const SORT_ICON = { asc: "ArrowUp", desc: "ArrowDown" } as const;
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/** Sütun başlığı: sıralama düğmesi ya da metin, yanında filtre düğmesi. */
@Component({
  selector: "th[harTableHeadCell]",
  imports: [HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_headClassName()",
    "[style.min-width]": "width()",
    "[style.max-width]": "width()",
    "[attr.data-sticky-position]": "column().config?.sticky",
    "[attr.aria-sort]": "ariaSort()",
  },
  template: `
    <div class="head-content">
      @if (sortable()) {
        <button type="button" class="sort" [attr.aria-label]="t()('Table.Sort.Label', label())" (click)="sorted.emit()">
          <svg [harIcon]="sortIcon()"></svg>
          <span>{{ column().title }}</span>
        </button>
      } @else {
        <span class="title">{{ column().title }}</span>
      }

      @if (filterable()) {
        <button
          type="button"
          class="filter-trigger"
          [class.is-active]="filterActive()"
          [attr.aria-label]="t()('Table.Filter.Label', label())"
          aria-haspopup="dialog"
          (click)="handleFilter($event)"
        >
          <svg harIcon="Filter"></svg>
        </button>
      }
    </div>
  `,
})
export class HarTableHeadCell<T extends object> {
  readonly column = input.required<TableColumnProps<T>>();
  readonly direction = input.required<"asc" | "desc" | null>();
  readonly sortable = input(false, { transform: booleanAttribute });
  readonly filterable = input(false, { transform: booleanAttribute });
  readonly filterActive = input(false, { transform: booleanAttribute });
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  readonly sorted = output<void>();
  /** Filtre menüsünün altına açılacağı düğmeyi verir. */
  readonly filtered = output<HTMLElement>();

  // variables
  protected readonly width = computed(() => STYLE.ToLength(this.column().config?.width || undefined));
  protected readonly label = computed(() => this.column().title ?? String(ExtractKey<T>(this.column().key) ?? ""));
  protected readonly sortIcon = computed(() => {
    const direction = this.direction();
    return direction ? SORT_ICON[direction] : "ArrowDownUp";
  });
  protected readonly ariaSort = computed(() => {
    const direction = this.direction();
    if (!this.sortable()) return null;
    return direction ? ARIA_SORT[direction] : "none";
  });
  protected readonly _headClassName = computed(() => {
    const { alignContent, sticky } = this.column().config ?? {};
    return [
      sticky ? `sticky sticky-${sticky}` : undefined,
      this.width() ? undefined : "min-w",
      alignContent ? `align-content-${alignContent}` : undefined,
    ]
      .filter(Boolean)
      .join(" ");
  });

  // methods
  protected handleFilter(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.filtered.emit(event.currentTarget as HTMLElement);
  }
}
