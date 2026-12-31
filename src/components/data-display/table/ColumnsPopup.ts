import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from "@angular/core";
import type { TableSettings } from "./IProps";
import { HarButton } from "../../form/button";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarDnD } from "../dnd";
import { COLUMNS_POPUP_WIDTH, GetColumnId } from "./Helpers";
import useAnchoredPosition from "./popup/useAnchoredPosition";
import usePopupDismiss from "./popup/usePopupDismiss";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import type { TableColumnProps } from "../../../libs/infrastructure/types";
import type ITableLocale from "../../../libs/core/application/locales/table/ITableLocale";

@Component({
  selector: "har-table-columns",
  imports: [HarButton, HarCheckbox, HarDnD, HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      *harPortal="coordinate() !== null"
      #popup
      class="har-table-columns-popup"
      [class.has-pdf]="pdfExportEnabled()"
      role="dialog"
      [attr.aria-label]="t()('Table.Columns.Title.Text')"
      [style.top.px]="position().y"
      [style.left.px]="position().x"
      [style.width.px]="WIDTH"
    >
      <div class="header">
        <strong>{{ t()("Table.Columns.Title.Text") }}</strong>
        <button type="button" class="show-all" (click)="visibilityChange.emit(selectAll(visibility()))">
          {{ t()("Table.Columns.ShowAll.Text") }}
        </button>
      </div>

      <div class="body">
        <har-dnd [data]="columns()" [itemKey]="itemKey" [renderItem]="row" (dataChange)="handleOrder($event)" />
        <ng-template #row let-column let-index="index">
          @let id = itemKey(column, index);
          @let isVisible = visible().has(id);
          @let isPdf = exported().has(id);
          <div class="rows">
            <label class="name" [title]="column.title ?? id">
              <har-checkbox
                variant="filled"
                color="primary"
                size="sm"
                [checked]="isVisible"
                [disabled]="isVisible && visible().size <= 1"
                (checkedChange)="visibilityChange.emit(patch(visibility(), id, $event))"
              />
              <span>{{ column.title ?? id }}</span>
            </label>

            @if (pdfExportEnabled()) {
              <har-checkbox
                variant="filled"
                color="red"
                size="xs"
                [checked]="isPdf"
                [disabled]="isPdf && exported().size <= 1"
                [aria-label]="t()('Table.Columns.Pdf.Text')"
                (checkedChange)="pdfChange.emit(patch(pdf(), id, $event))"
              />
            }
          </div>
        </ng-template>
      </div>

      <p class="hint">{{ t()("Table.Columns.Hint.Text") }}</p>

      @if (pdfExportEnabled()) {
        <div class="footer">
          <button harButton variant="surface" color="red" size="xs" (click)="pdfChange.emit(selectAll(pdf()))">
            {{ t()("Table.Columns.Pdf.SelectAll.Text") }}
          </button>
        </div>
      }
    </div>
  `,
})
export class HarTableColumnsPopup<T extends object> {
  /** Panelin açılacağı yer; kapalıyken `null`. */
  readonly coordinate = input.required<{ x: number; y: number } | null>();
  readonly columns = input.required<TableColumnProps<T>[]>();
  readonly visibility = input.required<Record<string, boolean>>();
  readonly pdf = input.required<Record<string, boolean>>();
  readonly config = input.required<TableSettings<T>>();
  readonly content = input.required<HTMLElement>();
  readonly trigger = input.required<HTMLElement | undefined>();
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  readonly closed = output<void>();
  readonly visibilityChange = output<Record<string, boolean>>();
  readonly orderChange = output<string[]>();
  readonly pdfChange = output<Record<string, boolean>>();

  // refs
  private readonly _popup = viewChild<ElementRef<HTMLElement>>("popup");

  // hooks
  protected readonly position = useAnchoredPosition(this.coordinate, () => this._popup()?.nativeElement);

  // variables
  protected readonly WIDTH = COLUMNS_POPUP_WIDTH;
  protected readonly pdfExportEnabled = computed(() => this.config().columnManagement?.pdfExport !== false);
  // En az bir sütun görünür, en az biri de PDF'te kalmalı; sonuncusu kapatılamaz
  protected readonly visible = computed(() =>
    this.collectIds((column, id) => this.visibility()[id] ?? column.isShow ?? true),
  );
  protected readonly exported = computed(() =>
    this.collectIds((column, id) => this.pdf()[id] ?? column.pdfExport ?? true),
  );

  constructor() {
    // effects
    usePopupDismiss({
      open: () => this.coordinate() !== null,
      content: this.content,
      inside: () => [this._popup()?.nativeElement, this.trigger()],
      close: () => this.closed.emit(),
    });
  }

  // methods
  protected readonly itemKey = (column: TableColumnProps<T>, index: number) => GetColumnId(column, index);

  private collectIds(isOn: (column: TableColumnProps<T>, id: string) => boolean) {
    return new Set(
      this.columns().flatMap((column, index) => {
        const id = GetColumnId(column, index);
        return isOn(column, id) ? [id] : [];
      }),
    );
  }

  protected selectAll(state: Record<string, boolean>) {
    return {
      ...state,
      ...Object.fromEntries(this.columns().map((column, index) => [GetColumnId(column, index), true])),
    };
  }

  protected patch(state: Record<string, boolean>, id: string, value: boolean) {
    return { ...state, [id]: value };
  }

  protected handleOrder(columns: TableColumnProps<T>[]) {
    this.orderChange.emit(columns.map(this.itemKey));
  }
}
