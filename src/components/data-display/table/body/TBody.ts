import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "../IProps";
import type { ITableRowClick, ITableRowEdit, TableSettings } from "../IProps";
import { HarCheckbox } from "../../../form/checkbox/Checkbox";
import { HarIcon } from "../../../icons";
import { HarTableEditable } from "./Editable";
import { BuildTableLines, GetSubitems } from "./lines";
import type { TableLine } from "./lines";
import { ExtractKey, GetColumnValue, GetTreeLineLeft, GetTreePaddingLeft } from "../Helpers";
import useTableDnd from "../dnd/useTableDnd";
import { IsInteractiveRowTarget, IsRowPointerDrag } from "../rowClick";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { HarContent, TableColumnProps } from "../../../../libs/infrastructure/types";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";

const DEFAULT_SELECTOR = "subitems";

@Component({
  selector: "tbody[harTableBody]",
  imports: [HarCheckbox, HarIcon, HarTableEditable, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (line of lines(); track line.key) {
      @if (line.kind === "content") {
        <tr class="subrow-item" [class]="typeClassName()" [attr.data-level]="line.level">
          <ng-container [ngTemplateOutlet]="emptyCells" />
          @if (config().subrow?.button) {
            <td class="sticky sticky-left" data-sticky-position="left"></td>
          }
          <td
            [class.sticky]="columnNumber() > 0"
            [class.sticky-left]="columnNumber() > 0"
            [attr.data-sticky-position]="columnNumber() > 0 ? 'left' : null"
            [attr.colspan]="columnNumber() || columns().length || 1"
            [style]="contentStyle()"
          >
            @let info = { items: getSubitems(line.item) };
            @let content = renderSubrow(line.item, info.items);
            <ng-container
              [ngTemplateOutlet]="CONTENT.Template(content)"
              [ngTemplateOutletContext]="CONTENT.Scope(line.item, info)"
            />{{ CONTENT.Text(content) }}
          </td>
        </tr>
      } @else {
        @let isRow = line.kind === "row";
        <tr
          [class]="isRow ? '' : 'subrow-item ' + typeClassName()"
          [class.draggable]="isRow && isDraggable()"
          [class.branch-end]="line.isBranchEnd && config().isTreeView"
          [class.is-clickable]="clickable()"
          [style.background-color]="isRow ? rowBackgroundColor()?.(line.item) : null"
          [attr.draggable]="isRow && isDraggable() ? true : null"
          [attr.data-level]="isRow ? null : line.level"
          [attr.tabindex]="clickable() ? 0 : null"
          (pointerdown)="handlePointerDown($event)"
          (click)="handleClick($event, line.item)"
          (keydown)="handleKeyDown($event, line.item)"
        >
          @if (!isRow) {
            <ng-container [ngTemplateOutlet]="emptyCells" />
          } @else {
            @if (reorderable()) {
              <td class="dnd-col sticky sticky-left" data-sticky-position="left" [style]="CELL_STYLE">
                <div class="flex justify-content-center align-items-center" style="width: 100%; height: 100%">
                  <span class="dnd-handle" aria-hidden="true"><svg harIcon="GripVertical"></svg></span>
                </div>
              </td>
            }
            @if (hasSelection()) {
              <td class="sticky sticky-left" data-sticky-position="left" [style]="CELL_STYLE">
                <div class="flex justify-content-center align-items-center" style="width: 100%; height: 100%">
                  <har-checkbox
                    variant="filled"
                    color="primary"
                    [checked]="isSelected()(line.item)"
                    [disabled]="selectionDisabled()?.(line.item)"
                    (checkedChange)="selected.emit({ item: line.item, selected: $event })"
                  />
                </div>
              </td>
            }
          }

          @if (config().subrow?.button) {
            @let isPassive = !getSubitems(line.item);
            <td class="subrow-col sticky sticky-left" data-sticky-position="left" [style]="CELL_STYLE">
              <div
                class="subitem-open-button-wrapper"
                style="display: flex; justify-content: center; align-items: center"
              >
                <span
                  class="subitem-open-button"
                  [class.opened]="openRows()[line.key]"
                  [class.passive]="isPassive"
                  [class.passive-arrow]="isPassive"
                  (click)="!isPassive && toggled.emit(line.key)"
                ></span>
              </div>
            </td>
          }

          @for (cell of cellColumns(); track cell.index) {
            @let hasTreeLines = cell.isIndented && !!config().isTreeView && line.level > 0;
            @let value = GetColumnValue(line.item, cell.column.key);
            @let content = renderCell(cell.key, cell.column, line.item, value, line.index);
            <td [class]="cell.className" [style]="cell.style" [attr.data-sticky-position]="cell.sticky">
              @if (cell.column.editable && !CONTENT.Template(content)) {
                <div
                  harTableEditable
                  class="table-cell"
                  [class.tree-cell]="hasTreeLines"
                  [style.padding-left]="getPaddingLeft(line, cell.isIndented, hasTreeLines)"
                  [column]="cell.column"
                  [item]="line.item"
                  [trackByValue]="line.id"
                  [config]="config()"
                  (edited)="edited.emit($event)"
                >
                  @if (hasTreeLines) {
                    <ng-container [ngTemplateOutlet]="treeLines" [ngTemplateOutletContext]="{ $implicit: line }" />
                  }
                </div>
              } @else {
                <div
                  class="table-cell"
                  [class.tree-cell]="hasTreeLines"
                  [style.padding-left]="getPaddingLeft(line, cell.isIndented, hasTreeLines)"
                >
                  @if (hasTreeLines) {
                    <ng-container [ngTemplateOutlet]="treeLines" [ngTemplateOutletContext]="{ $implicit: line }" />
                  }
                  @if (CONTENT.Template(content); as template) {
                    @let info = { value, index: line.index };
                    <ng-container
                      [ngTemplateOutlet]="template"
                      [ngTemplateOutletContext]="CONTENT.Scope(line.item, info)"
                    />
                  } @else {
                    <span [class.tree-cell-content]="hasTreeLines">{{ CONTENT.Text(content) }}</span>
                  }
                </div>
              }
            </td>
          }
        </tr>
      }
    } @empty {
      <tr>
        <td [attr.colspan]="cellColumns().length || 1">
          <div class="no-item">
            <svg harIcon="Inbox-Fill" [size]="64" style="position: relative; z-index: 1"></svg>
            <span>{{ t()("Table.Body.NoData.Text") }}</span>
            <p>{{ t()("Table.Body.NoData.Hint") }}</p>
          </div>
        </td>
      </tr>
    }

    <ng-template #emptyCells>
      @if (reorderable()) {
        <td class="dnd-col sticky sticky-left" data-sticky-position="left" [style]="CELL_STYLE"></td>
      }
      @if (hasSelection()) {
        <td class="sticky sticky-left" data-sticky-position="left" [style]="CELL_STYLE"></td>
      }
    </ng-template>

    <ng-template #treeLines let-line>
      <div class="tree-lines" aria-hidden="true">
        @for (left of getGuides(line.level); track $index) {
          <span class="tree-vline is-guide" [class.is-end]="line.isBranchEnd && $last" [style.left]="left"></span>
        }
        <span
          class="tree-vline is-rail"
          [class.is-end]="line.isBranchEnd"
          [style.left]="GetTreeLineLeft(line.level - 1)"
        ></span>
        <span class="tree-fork" [style.left]="GetTreeLineLeft(line.level - 1)"></span>
        @if (line.hasExpandedChildren) {
          <span class="tree-vline is-descent" [style.left]="GetTreeLineLeft(line.level)"></span>
        }
      </div>
    </ng-template>
  `,
})
export class HarTableBody<T extends object> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<TableColumnProps<T>[]>();
  readonly config = input.required<TableSettings<T>>();
  /** Alt satır tek hücrede çizilirken kapladığı sütun sayısı. */
  readonly columnNumber = input.required<number>();
  /** Açık alt satırların anahtarları. */
  readonly openRows = input.required<Record<string, boolean>>();
  readonly hasSelection = input(false, { transform: booleanAttribute });
  readonly reorderable = input(false, { transform: booleanAttribute });
  readonly clickable = input(false, { transform: booleanAttribute });
  readonly trackBy = input<IProps<T>["trackBy"]>();
  readonly isSelected = input.required<(item: T) => boolean>();
  readonly selectionDisabled = input<IProps<T>["selectionDisabled"]>();
  readonly rowBackgroundColor = input<IProps<T>["rowBackgroundColor"]>();
  readonly cells = input<IProps<T>["cells"]>();
  readonly subrow = input<IProps<T>["subrow"]>();
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  readonly selected = output<{ item: T; selected: boolean }>();
  readonly toggled = output<string>();
  readonly edited = output<ITableRowEdit<T>>();
  readonly rowClicked = output<ITableRowClick<T>>();
  readonly reordered = output<T[]>();

  // refs
  private readonly _tBody = inject<ElementRef<HTMLTableSectionElement>>(ElementRef).nativeElement;
  private _pointerDown: { x: number; y: number } | null = null;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly CELL_STYLE = "display: table-cell; vertical-align: middle";
  protected readonly GetColumnValue = GetColumnValue;
  protected readonly GetTreeLineLeft = GetTreeLineLeft;
  private readonly selector = computed(() => this.config().subrow?.selector ?? DEFAULT_SELECTOR);
  protected readonly typeClassName = computed(() => (this.config().subrow?.button ? "type-b" : "type-a"));
  protected readonly isDraggable = computed(() => this.reorderable() && this.rows().length > 1);
  protected readonly contentStyle = computed(() => ({
    ...this.config().subrow?.render?.styles,
    padding: "var(--space-8)",
  }));
  protected readonly lines = computed(() =>
    BuildTableLines(this.rows(), {
      trackBy: this.trackBy(),
      selector: this.selector(),
      openRows: this.openRows(),
      hasContent: Boolean(this.subrow() || this.config().subrow?.render),
      isTreeView: Boolean(this.config().isTreeView),
    }),
  );
  protected readonly cellColumns = computed(() => {
    // Ağaç girintisi solda yapışık olmayan ilk sütuna verilir
    const indented = this.columns().find((column) => column.config?.sticky !== "left");

    return this.columns().flatMap((column, index) => {
      if (column.isShow === false) return [];

      const { alignContent, sticky, textWrap, width } = column.config ?? {};
      const length = STYLE.ToLength(width);
      return [
        {
          column,
          index,
          key: String(ExtractKey<T>(column.key) ?? ""),
          sticky,
          isIndented: column === indented,
          className: [
            alignContent ? `align-content-${alignContent}` : undefined,
            sticky ? `sticky sticky-${sticky}` : undefined,
            textWrap ? `text-${textWrap}` : undefined,
          ]
            .filter(Boolean)
            .join(" "),
          style: length ? { width: length, minWidth: length, maxWidth: length, overflow: "hidden" } : {},
        },
      ];
    });
  });

  constructor() {
    // effects
    useTableDnd<T>({
      tBody: this._tBody,
      enabled: this.reorderable,
      rows: this.rows,
      ghost: () => this.config().dnd?.renderItem,
      onReorder: (rows) => this.reordered.emit(rows),
    });

    // Satırlar değişince yapışık hücrelerin yüksekliği satırınkiyle eşitlenir
    afterRenderEffect(() => {
      this.lines();
      this.cellColumns();
      this.measureRows();
    });

    // Alt satır açılınca yapışık sütunlar yeni satırlarda da yerine otursun diye kaydırma tetiklenir
    afterRenderEffect((onCleanup) => {
      this.openRows();
      const content = this._tBody.closest("div");
      if (!content || content.scrollLeft <= 0) return;

      const { scrollLeft } = content;
      const frame = requestAnimationFrame(() => {
        content.scrollLeft = scrollLeft + 1;
        content.scrollLeft = scrollLeft;
      });
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  // methods
  protected getSubitems(item: T) {
    return GetSubitems(item, this.selector());
  }

  protected getGuides(level: number) {
    return Array.from({ length: level - 1 }, (_, line) => GetTreeLineLeft(line));
  }

  protected getPaddingLeft(line: TableLine<T>, isIndented: boolean, hasTreeLines: boolean) {
    if (hasTreeLines) return GetTreePaddingLeft(line.level);
    return isIndented ? line.paddingLeft : undefined;
  }

  protected renderCell(key: string, column: TableColumnProps<T>, item: T, value: unknown, index: number): HarContent {
    const cell = this.cells()?.[key];
    if (cell) return CONTENT.Render(cell, item, { value, index });

    return column.render ? column.render(item) : (value as HarContent);
  }

  protected renderSubrow(item: T, items: unknown): HarContent {
    const subrow = this.subrow();
    return subrow ? CONTENT.Render(subrow, item, { items }) : this.config().subrow?.render?.element?.(item, items);
  }

  protected handlePointerDown(event: PointerEvent) {
    this._pointerDown = { x: event.clientX, y: event.clientY };
  }

  protected handleClick(event: MouseEvent, item: T) {
    const isDragged = IsRowPointerDrag(this._pointerDown, { x: event.clientX, y: event.clientY });
    this._pointerDown = null;
    if (this.clickable() && !isDragged && !IsInteractiveRowTarget(event.target)) this.rowClicked.emit({ item, event });
  }

  protected handleKeyDown(event: KeyboardEvent, item: T) {
    if (!this.clickable() || (event.key !== "Enter" && event.key !== " ")) return;
    if (event.target !== event.currentTarget) return;

    event.preventDefault();
    this.rowClicked.emit({ item, event });
  }

  // Ölçüm, önceden yazılan yükseklikler kaldırılarak yapılır; yoksa her ölçümde satır biraz daha uzar
  private measureRows() {
    const rows = [...this._tBody.querySelectorAll<HTMLElement>(":scope > tr:not(.subrow-item)")];
    const cells = rows.map((row) => [
      ...row.querySelectorAll<HTMLElement>(":scope > td[data-sticky-position]:has(> .table-cell)"),
    ]);

    cells.flat().forEach((cell) => (cell.style.height = ""));
    const heights = rows.map((row) => Math.round(row.getBoundingClientRect().height));
    cells.forEach((row, index) => {
      if (heights[index] > 0) row.forEach((cell) => (cell.style.height = `${heights[index]}px`));
    });
  }
}
