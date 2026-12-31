import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "../IProps";
import type { FlatRow, GanttColumn, GanttConfig } from "../IProps";
import { STATUS_KEY } from "../constants";
import { formatGanttDateTime, parseGanttDate } from "../helpers";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";
import type IGanttLocale from "../../../../libs/core/application/locales/gantt/IGanttLocale";

const DEFAULT_WIDTH = 120;
const NAME_PADDING = 12;
const LEVEL_INDENT = 16;

@Component({
  selector: "div[harGanttPanel]",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-gantt-panel",
    "[style.width.px]": "width()",
    role: "treegrid",
    "[attr.aria-label]": "t()('Gantt.Panel.Label')",
  },
  template: `
    <div class="har-gantt-panel-header" [style.height.px]="headerHeight()">
      @for (column of panelColumns(); track column.key) {
        <div
          class="har-gantt-panel-cell har-gantt-panel-header-cell"
          [class]="column.align ? 'is-' + column.align : ''"
          [style.width.px]="column.width ?? DEFAULT_WIDTH"
        >
          {{ column.title }}
        </div>
      }
    </div>

    <div #body class="har-gantt-panel-body" (scroll)="scrolled.emit(body.scrollTop)">
      <div class="har-gantt-panel-rows" [style.height.px]="rows().length * rowHeight()">
        @for (row of rows(); track row.id; let index = $index) {
          @if (renderRow(); as render) {
            <div
              class="har-gantt-panel-row"
              [class.is-alt]="index % 2"
              [style.top.px]="index * rowHeight()"
              [style.height.px]="rowHeight()"
            >
              @let content = CONTENT.Render(render, row, {});
              <ng-container
                [ngTemplateOutlet]="CONTENT.Template(content)"
                [ngTemplateOutletContext]="CONTENT.Scope(row, {})"
              />{{ CONTENT.Text(content) }}
            </div>
          } @else {
            <div
              class="har-gantt-panel-row"
              [class.is-alt]="index % 2"
              [class.is-selected]="row.task && selectedIds().has('' + row.task.id)"
              [class.is-group]="row.kind === 'resource' || row.task?.type === 'production-order'"
              [class.is-resource]="row.kind === 'resource'"
              [style.top.px]="index * rowHeight()"
              [style.height.px]="rowHeight()"
              role="row"
              [attr.aria-level]="row.depth + 1"
              [attr.aria-expanded]="row.expandable ? !row.collapsed : null"
              (click)="rowClicked.emit({ row, event: $event })"
            >
              @for (column of panelColumns(); track column.key; let first = $first) {
                @let field = column.field ?? column.key;
                @let isName = first || field === "name";
                <div
                  class="har-gantt-panel-cell"
                  [class]="column.align ? 'is-' + column.align : ''"
                  [style.width.px]="column.width ?? DEFAULT_WIDTH"
                  [style.padding-left.px]="isName ? NAME_PADDING + row.depth * LEVEL_INDENT : null"
                  role="gridcell"
                >
                  @if (isName) {
                    @if (row.expandable) {
                      <button
                        type="button"
                        class="har-gantt-collapse"
                        [class.is-collapsed]="row.collapsed"
                        [attr.aria-label]="t()(row.collapsed ? 'Gantt.Expand' : 'Gantt.Collapse')"
                        (click)="handleCollapse($event, row)"
                      >
                        <span class="har-gantt-collapse-icon" aria-hidden="true"></span>
                      </button>
                    } @else {
                      <span class="har-gantt-collapse-spacer"></span>
                    }
                    <span class="har-gantt-panel-name">
                      @if (row.task?.code ?? row.resource?.code; as code) {
                        <span class="har-gantt-code">{{ code }}</span>
                      }
                      <span class="har-gantt-panel-text">{{ row.task?.name ?? row.resource?.name ?? row.label }}</span>
                    </span>
                  } @else if (field === "status") {
                    @if (row.task?.status; as status) {
                      <span [class]="'har-gantt-status har-gantt-status--' + status">{{
                        t()(STATUS_KEY[status])
                      }}</span>
                    } @else {
                      <span class="har-gantt-muted">—</span>
                    }
                  } @else {
                    <span class="har-gantt-panel-text">{{ getCellText(row, field) }}</span>
                  }
                </div>
              }
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class HarGanttPanel {
  readonly rows = input.required<FlatRow[]>();
  readonly columns = input<GanttColumn[]>();
  readonly rowHeight = input.required<number>();
  readonly headerHeight = input.required<number>();
  readonly scrollTop = input.required<number>();
  readonly selectedIds = input.required<Set<string>>();
  readonly config = input<GanttConfig>();
  readonly renderRow = input<IProps["renderRow"]>();
  readonly t = input.required<(key: Extract<keyof IGanttLocale, string>, ...args: unknown[]) => string>();
  readonly scrolled = output<number>();
  readonly collapseToggled = output<string>();
  readonly rowClicked = output<{ row: FlatRow; event: MouseEvent }>();

  // refs
  private readonly _body = viewChild.required<ElementRef<HTMLElement>>("body");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly DEFAULT_WIDTH = DEFAULT_WIDTH;
  protected readonly LEVEL_INDENT = LEVEL_INDENT;
  protected readonly NAME_PADDING = NAME_PADDING;
  protected readonly STATUS_KEY = STATUS_KEY;
  protected readonly panelColumns = computed<GanttColumn[]>(() => {
    const columns = this.columns();
    if (columns?.length) return columns;

    return [
      { key: "name", title: this.t()("Gantt.Column.Name"), width: 240 },
      { key: "status", title: this.t()("Gantt.Column.Status"), width: 110 },
    ];
  });
  protected readonly width = computed(() =>
    this.panelColumns().reduce((sum, column) => sum + (column.width ?? DEFAULT_WIDTH), 0),
  );

  constructor() {
    // effects
    // Panel, zaman çizelgesiyle birlikte dikeyde kayar
    afterRenderEffect(() => {
      const scrollTop = this.scrollTop();
      const body = this._body().nativeElement;
      if (Math.abs(body.scrollTop - scrollTop) > 1) body.scrollTop = scrollTop;
    });
  }

  // methods
  private formatDate(value: Parameters<typeof parseGanttDate>[0]) {
    const date = parseGanttDate(value);
    return date ? formatGanttDateTime(date, this.config()?.locale, this.config()?.timezone) : "";
  }

  protected getCellText({ task, resource }: FlatRow, field: string): string {
    if (field === "code") return task?.code ?? resource?.code ?? "";
    if (!task) return "";

    switch (field) {
      case "progress":
        return task.progress !== undefined ? `${task.progress}%` : "";
      case "start":
      case "end":
      case "plannedStart":
      case "plannedEnd":
      case "actualStart":
      case "actualEnd":
        return this.formatDate(task[field]);
      case "machine":
      case "resourceId":
        return String(task.machineId ?? task.resourceId ?? "");
      default: {
        const value = (task as unknown as Record<string, unknown>)[field];
        return value == null ? "" : String(value);
      }
    }
  }

  protected handleCollapse(event: MouseEvent, row: FlatRow) {
    event.stopPropagation();
    this.collapseToggled.emit(String(row.resource?.id ?? row.id));
  }
}
