import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from "@angular/core";
import type { TableSettings } from "./IProps";
import { HarTableFilterContent } from "./filter/FilterContent";
import useAnchoredPosition from "./popup/useAnchoredPosition";
import usePopupDismiss from "./popup/usePopupDismiss";
import type { TableSearch } from "./state/useTableSearch";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import type { FilterDataType, TableColumnProps } from "../../../libs/infrastructure/types";
import type ITableLocale from "../../../libs/core/application/locales/table/ITableLocale";

export interface ITableFilter<T> {
  column: TableColumnProps<T>;
  dataType: FilterDataType;
  /** Menüyü açan düğme; yeniden basılınca panel kapanıp açılmaz. */
  trigger: HTMLElement;
  x: number;
  y: number;
}

@Component({
  selector: "har-table-filter",
  imports: [HarPortal, HarTableFilterContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      *harPortal="filter() !== null"
      #popup
      class="har-table-filter-popup"
      role="dialog"
      [attr.aria-label]="t()('Table.Filters.Popup.Label')"
      [style.top.px]="position().y"
      [style.left.px]="position().x"
    >
      @if (filter(); as filter) {
        <div
          harTableFilterContent
          [column]="filter.column"
          [dataType]="filter.dataType"
          [config]="config()"
          [search]="search()"
          [t]="t()"
        ></div>
      }
    </div>
  `,
})
export class HarTableFilterPopup<T extends object> {
  readonly filter = input.required<ITableFilter<T> | null>();
  readonly config = input.required<TableSettings<T>>();
  readonly search = input.required<TableSearch>();
  readonly content = input.required<HTMLElement>();
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  readonly closed = output<void>();

  // refs
  private readonly _popup = viewChild<ElementRef<HTMLElement>>("popup");

  // hooks
  protected readonly position = useAnchoredPosition(this.filter, () => this._popup()?.nativeElement);

  constructor() {
    // effects
    usePopupDismiss({
      open: () => this.filter() !== null,
      content: this.content,
      inside: () => [this._popup()?.nativeElement, this.filter()?.trigger],
      portals: ".har-date-calendar, .har-select-options",
      close: () => this.closed.emit(),
    });
  }
}
