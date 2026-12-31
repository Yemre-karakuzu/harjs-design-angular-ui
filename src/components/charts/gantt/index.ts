import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type {
  FlatRow,
  GanttFilterState,
  GanttHistorySnapshot,
  GanttHistoryState,
  GanttSelectionChangePayload,
  GanttTaskChangePayload,
  GanttTaskStatus,
  GanttZoomLevel,
  IGanttContextMenu,
  IGanttResourceChange,
  IGanttTaskEvent,
  Task,
} from "./IProps";
import "../../../assets/css/components/charts/gantt/styles.css";
import { HarCheckbox } from "../../form/checkbox/Checkbox";
import { HarPagination } from "../../navigation/pagination";
import { STATUS_KEY } from "./constants";
import {
  buildDependencyPaths,
  buildResourceRows,
  buildTaskTreeRows,
  buildTimelineUnits,
  canRedo,
  canUndo,
  cloneSnapshot,
  collectCollapsedIds,
  collectDependencies,
  computeCriticalTaskIds,
  createHistory,
  createTimelineGeometry,
  DENSITY_ROW_HEIGHT,
  expandAncestorsForMatches,
  filterTasks,
  formatGanttDateTime,
  generateGanttTimeline,
  getNonWorkingDayRanges,
  getThemeCssVars,
  hasScheduleChange,
  layoutTaskBars,
  nextZoomFromWheel,
  parseGanttDate,
  preserveFocalScroll,
  pushCommand,
  redo,
  resolveDraggedRange,
  resolveGanttLanguage,
  restoreSchedule,
  undo,
  visibleRowRange,
  visibleUnitRange,
} from "./helpers";
import { HarGanttPanel } from "./resource-panel";
import { HarGanttToolbar } from "./toolbar";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IGanttLocale from "../../../libs/core/application/locales/gantt/IGanttLocale";
import GanttEN from "../../../libs/core/application/locales/gantt/en";
import GanttTR from "../../../libs/core/application/locales/gantt/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";

const HEADER_BAND = 56;
const EMPTY_HEIGHT = 160;
const MAX_BODY_HEIGHT = 440;
const MIN_DURATION = 15 * 60_000;
/** Bu genişlikten dar çubuklara metin sığmaz. */
const MIN_LABEL_WIDTH = 56;
/** Tıklarken elin titremesi görevi kaydırmasın diye beklenen uzaklık. */
const DRAG_THRESHOLD = 3;
/** Sürüklerken kenara bu kadar yaklaşılınca çizelge kendiliğinden kayar. */
const SCROLL_EDGE = 40;
const FILTER_STATUSES: GanttTaskStatus[] = ["planned", "in-progress", "completed", "delayed"];

type TaskDragMode = Exclude<GanttTaskChangePayload["reason"], "update">;

type DragState =
  | { mode: "pan"; clientX: number; scrollX: number }
  | { mode: TaskDragMode; task: Task; start: Date; end: Date; clientX: number; scrollX: number; moved: boolean };

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * @example
 * ```html
 * <har-gantt title="Üretim" [(data)]="tasks" [resources]="machines" (taskChange)="save($event)" />
 * ```
 */
@Component({
  selector: "har-gantt",
  imports: [HarCheckbox, HarGanttPanel, HarGanttToolbar, HarPagination, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "har-gantt-chart",
    "[class.is-loading]": "loading()",
    "[style]": "styles()",
    role: "application",
    "[attr.aria-label]": "title() ?? t('Gantt.Label')",
    "[attr.title]": "null",
  },
  template: `
    @if (showToolbar()) {
      @if (CONTENT.IsEmpty(header())) {
        <div
          harGanttToolbar
          [title]="title()"
          [description]="description()"
          [zoom]="zoom()"
          [canUndo]="canUndo(history())"
          [canRedo]="canRedo(history())"
          [searchQuery]="searchQuery()"
          [showFilters]="showFilters()"
          [language]="currentLanguage()"
          [t]="t"
          (zoomed)="changeZoom($event)"
          (today)="handleToday()"
          (fitted)="handleFit()"
          (undone)="handleUndo()"
          (redone)="handleRedo()"
          (searched)="setSearch($event)"
          (filtersToggled)="showFilters.set(!showFilters())"
        ></div>
      } @else {
        <ng-container [ngTemplateOutlet]="CONTENT.Template(header())" />{{ CONTENT.Text(header()) }}
      }
    }

    @if (showFilters()) {
      <div class="har-gantt-filters" role="region" [attr.aria-label]="t('Gantt.Filters.Label')">
        @for (status of FILTER_STATUSES; track status) {
          <har-checkbox
            size="sm"
            color="blue"
            [label]="t(STATUS_KEY[status])"
            [checked]="!!filters().statuses?.includes(status)"
            (checkedChange)="toggleStatus(status)"
          />
        }
        <har-checkbox
          size="sm"
          color="blue"
          [label]="t('Gantt.Filters.CriticalOnly')"
          [checked]="!!filters().criticalOnly"
          (checkedChange)="setFilters({ ...filters(), criticalOnly: $event })"
        />
      </div>
    }

    <div class="har-gantt-main" [style.height.px]="HEADER_BAND + (rows().length === 0 ? EMPTY_HEIGHT : bodyHeight())">
      <div
        harGanttPanel
        [rows]="rows()"
        [columns]="columns()"
        [rowHeight]="rowHeight()"
        [headerHeight]="HEADER_BAND"
        [scrollTop]="scrollY()"
        [selectedIds]="selectedSet()"
        [config]="config()"
        [renderRow]="renderRow()"
        [t]="t"
        (scrolled)="setScrollY($event)"
        (collapseToggled)="toggleCollapse($event)"
        (rowClicked)="handleRowClick($event.row, $event.event)"
      ></div>

      <div #timeline class="har-gantt-timeline">
        @if (geometry() === null || rows().length === 0) {
          <div class="har-gantt-empty">{{ loading() ? t("Gantt.Loading") : (emptyText() ?? t("Gantt.Empty")) }}</div>
        } @else {
          <svg
            class="har-gantt-chart-svg"
            width="100%"
            [attr.height]="HEADER_BAND + bodyHeight()"
            role="img"
            [attr.aria-label]="t('Gantt.Timeline.Label')"
            (mousedown)="startPan($event)"
            (contextmenu)="handleContextMenu(null, $event)"
          >
            <defs>
              <marker
                [attr.id]="markerId + '-arrow'"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--gantt-dependency, var(--gray-600))" />
              </marker>
              <pattern [attr.id]="markerId + '-stripes'" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill="var(--gantt-non-working)" />
                <path
                  d="M0 6 L6 0"
                  stroke="color-mix(in srgb, var(--color-border-strong) 35%, transparent)"
                  stroke-width="0.75"
                />
              </pattern>
            </defs>

            <g class="har-gantt-time-header">
              <rect
                x="0"
                y="0"
                width="100%"
                [attr.height]="HEADER_BAND"
                fill="var(--gantt-header-bg, var(--color-background-neutral-weaker))"
              />
              <g [attr.transform]="'translate(' + -scrollX() + ', 0)'">
                @for (unit of headerUnits(); track unit.key) {
                  <g>
                    <text
                      [attr.x]="unit.x + unit.width / 2"
                      y="22"
                      text-anchor="middle"
                      class="har-gantt-unit-primary"
                      [attr.fill]="unit.fill"
                    >
                      {{ unit.label }}
                    </text>
                    @if (unit.secondaryLabel) {
                      <text
                        [attr.x]="unit.x + unit.width / 2"
                        y="38"
                        text-anchor="middle"
                        class="har-gantt-unit-secondary"
                        fill="var(--gray-500)"
                      >
                        {{ unit.secondaryLabel }}
                      </text>
                    }
                    <line
                      [attr.x1]="unit.x + unit.width"
                      y1="8"
                      [attr.x2]="unit.x + unit.width"
                      [attr.y2]="HEADER_BAND - 8"
                      stroke="var(--gantt-grid-line)"
                      stroke-width="1"
                    />
                  </g>
                }
              </g>
              <line
                x1="0"
                [attr.y1]="HEADER_BAND - 0.5"
                x2="100%"
                [attr.y2]="HEADER_BAND - 0.5"
                stroke="var(--gantt-row-line)"
                stroke-width="1"
              />
            </g>

            <g [attr.transform]="'translate(0, ' + HEADER_BAND + ')'">
              <svg x="0" y="0" width="100%" [attr.height]="bodyHeight()" overflow="hidden">
                <g [attr.transform]="'translate(0, ' + -scrollY() + ')'">
                  @for (row of rowViews(); track row.id) {
                    <rect
                      x="0"
                      [attr.y]="row.index * rowHeight()"
                      width="100%"
                      [attr.height]="rowHeight()"
                      [attr.fill]="row.fill"
                      pointer-events="none"
                    />
                  }

                  <g [attr.transform]="'translate(' + -scrollX() + ', 0)'">
                    @for (range of offRanges(); track range.key) {
                      <rect
                        [attr.x]="range.x"
                        y="0"
                        [attr.width]="range.width"
                        [attr.height]="contentHeight()"
                        [attr.fill]="'url(#' + markerId + '-stripes)'"
                        pointer-events="none"
                      />
                    }
                    @for (unit of headerUnits(); track unit.key) {
                      <line
                        [attr.x1]="unit.x"
                        y1="0"
                        [attr.x2]="unit.x"
                        [attr.y2]="contentHeight()"
                        stroke="var(--gantt-grid-line)"
                        stroke-width="1"
                        pointer-events="none"
                      />
                    }
                    @for (row of rowViews(); track row.index) {
                      <line
                        x1="0"
                        [attr.y1]="(row.index + 1) * rowHeight() - 0.5"
                        [attr.x2]="geometry()?.totalWidth"
                        [attr.y2]="(row.index + 1) * rowHeight() - 0.5"
                        stroke="var(--gantt-row-line)"
                        stroke-width="1"
                        pointer-events="none"
                      />
                    }

                    @if (todayX() !== null) {
                      @let x = todayX()!;
                      <g pointer-events="none">
                        <line
                          [attr.x1]="x"
                          y1="0"
                          [attr.x2]="x"
                          [attr.y2]="contentHeight()"
                          stroke="var(--gantt-today)"
                          [attr.stroke-width]="theme()?.todayLine?.width ?? 1.5"
                        />
                        <rect [attr.x]="x + 2" y="4" width="52" height="16" rx="3" fill="var(--gantt-today)" />
                        <text
                          [attr.x]="x + 28"
                          y="15"
                          text-anchor="middle"
                          fill="var(--color-text-on-dark)"
                          font-size="9"
                          font-weight="700"
                        >
                          {{ t("Gantt.Today") }}
                        </text>
                      </g>
                    }

                    @for (path of dependencyPaths(); track path.id) {
                      @if (renderDependency(); as template) {
                        <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: path }" />
                      } @else {
                        <path
                          [attr.d]="path.d"
                          fill="none"
                          stroke="var(--gantt-dependency, var(--gray-600))"
                          [attr.stroke-width]="theme()?.dependency?.width ?? 1.25"
                          [attr.marker-end]="'url(#' + markerId + '-arrow)'"
                          pointer-events="none"
                        />
                      }
                    }

                    @for (view of barViews(); track view.bar.id) {
                      @let bar = view.bar;
                      @if (renderTask(); as template) {
                        <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: bar }" />
                      } @else if (bar.isMilestone && renderMilestone()) {
                        <ng-container
                          [ngTemplateOutlet]="renderMilestone()!"
                          [ngTemplateOutletContext]="{ $implicit: bar }"
                        />
                      } @else {
                        <g
                          class="har-gantt-task"
                          [class.har-gantt-milestone]="bar.isMilestone"
                          [class.is-selected]="view.isSelected && !bar.isMilestone"
                          [class.is-critical]="view.isCritical && !bar.isMilestone"
                          [class.is-search-hit]="view.isHit && !bar.isMilestone"
                          [attr.transform]="
                            bar.isMilestone ? 'translate(' + bar.x + ', ' + (bar.y + bar.height / 2) + ')' : null
                          "
                          role="button"
                          tabindex="0"
                          [attr.aria-label]="view.label"
                          (mouseenter)="showTooltip(bar.task, $event)"
                          (mousemove)="showTooltip(bar.task, $event)"
                          (mouseleave)="tooltip.set(null)"
                          (mousedown)="startTaskDrag(bar.task, 'move', $event)"
                          (click)="handleBarClick(bar.task, $event)"
                          (dblclick)="taskDoubleClick.emit({ task: bar.task, event: $event })"
                          (contextmenu)="handleContextMenu(bar.task, $event)"
                          (keydown)="handleBarKeyDown(bar.task, $event)"
                        >
                          @if (bar.isMilestone) {
                            <polygon
                              [attr.points]="view.points"
                              [attr.fill]="bar.color"
                              [attr.stroke]="
                                view.isSelected
                                  ? 'var(--gantt-selection, light-dark(var(--blue-700), var(--blue-300)))'
                                  : 'none'
                              "
                              [attr.stroke-width]="view.isSelected ? 2 : 0"
                            />
                          } @else {
                            @if (bar.planned; as planned) {
                              <rect
                                [attr.x]="planned.x"
                                [attr.y]="bar.y - 3"
                                [attr.width]="planned.width"
                                height="3"
                                fill="var(--gantt-planned, var(--gray-400))"
                                [attr.opacity]="theme()?.planned?.opacity ?? 0.7"
                                rx="1"
                                pointer-events="none"
                              />
                            }
                            @if (bar.actual; as actual) {
                              <rect
                                [attr.x]="actual.x"
                                [attr.y]="bar.y + bar.height"
                                [attr.width]="actual.width"
                                height="3"
                                fill="var(--gantt-actual, var(--orange-500))"
                                [attr.opacity]="theme()?.actual?.opacity ?? 0.85"
                                rx="1"
                                pointer-events="none"
                              />
                            }

                            <rect
                              [attr.x]="bar.x"
                              [attr.y]="bar.y"
                              [attr.width]="bar.width"
                              [attr.height]="bar.height"
                              [attr.fill]="bar.color"
                              rx="4"
                              [attr.stroke]="view.stroke"
                              [attr.stroke-width]="view.isSelected || view.isCritical || view.isHit ? 1.5 : 0"
                            />

                            @if (showProgress() && bar.progressWidth > 0) {
                              <rect
                                [attr.x]="bar.x"
                                [attr.y]="bar.y"
                                [attr.width]="view.progressWidth"
                                [attr.height]="bar.height"
                                fill="var(--gantt-progress)"
                                rx="4"
                                pointer-events="none"
                              />
                            }

                            @if (bar.width > MIN_LABEL_WIDTH) {
                              @if (renderTaskContent(); as template) {
                                <ng-container
                                  [ngTemplateOutlet]="template"
                                  [ngTemplateOutletContext]="{ $implicit: bar }"
                                />
                              } @else {
                                <text
                                  [attr.x]="bar.x + 10"
                                  [attr.y]="bar.y + bar.height / 2 + 4"
                                  font-size="11"
                                  font-weight="600"
                                  fill="var(--color-text-on-dark)"
                                  style="pointer-events: none"
                                >
                                  {{ view.text }}
                                </text>
                              }
                            }

                            @for (mode of RESIZE_MODES; track mode) {
                              <rect
                                class="har-gantt-resize-handle"
                                [attr.x]="mode === 'resize-start' ? bar.x - 2 : bar.x + bar.width - 4"
                                [attr.y]="bar.y"
                                width="6"
                                [attr.height]="bar.height"
                                fill="transparent"
                                style="cursor: ew-resize"
                                (mousedown)="startTaskDrag(bar.task, mode, $event)"
                              />
                            }
                          }
                        </g>
                      }
                    }
                  </g>
                </g>
              </svg>
            </g>
          </svg>
        }
      </div>
    </div>

    @if (tooltip(); as tip) {
      <div class="har-gantt-tooltip" [style.left.px]="tip.x + 12" [style.top.px]="tip.y + 12" role="tooltip">
        @let task = tip.task;
        @if (renderTooltip(); as render) {
          @let content = CONTENT.Render(render, task, {});
          <ng-container
            [ngTemplateOutlet]="CONTENT.Template(content)"
            [ngTemplateOutletContext]="CONTENT.Scope(task, {})"
          />{{ CONTENT.Text(content) }}
        } @else {
          <div class="har-gantt-tooltip-content">
            @if (task.type) {
              <div class="har-gantt-tooltip-type">{{ task.type }}</div>
            }
            <div class="har-gantt-tooltip-title">{{ task.code ? task.code + " · " : "" }}{{ task.name }}</div>
            @if (task.status; as status) {
              <div>{{ t("Gantt.Tooltip.Status") }}: {{ t(STATUS_KEY[status]) }}</div>
            }
            <div>
              {{ t("Gantt.Tooltip.Planned") }}: {{ formatDate(task.plannedStart ?? task.start) }} →
              {{ formatDate(task.plannedEnd ?? task.end) }}
            </div>
            @if (task.actualStart || task.actualEnd) {
              <div>
                {{ t("Gantt.Tooltip.Actual") }}: {{ formatDate(task.actualStart) }} → {{ formatDate(task.actualEnd) }}
              </div>
            }
            @if (task.progress !== undefined) {
              <div>{{ t("Gantt.Tooltip.Progress") }}: {{ task.progress }}%</div>
            }
            @if (task.quantity !== undefined) {
              <div>{{ t("Gantt.Tooltip.Quantity") }}: {{ task.completedQuantity ?? 0 }} / {{ task.quantity }}</div>
            }
            @if ((task.machineId ?? task.resourceId) !== undefined) {
              <div>{{ t("Gantt.Tooltip.Resource") }}: {{ task.machineId ?? task.resourceId }}</div>
            }
          </div>
        }
      </div>
    }

    <div class="footer">
      <span>
        @if (isMobile()) {
          <strong>{{ t("Gantt.Pagination.Range", ...pageRange()) }}</strong>
        } @else {
          {{ t("Gantt.Pagination.Information", ...pageRange()) }}
        }
      </span>

      @if (pagination(); as pagination) {
        <nav
          harPagination
          [totalRecords]="config()?.isServerSide ? pagination.totalRecords : filteredTasks().length"
          [currentPage]="currentPage()"
          [perPage]="perPage()"
          [locale]="currentLanguage()"
          [showTotal]="false"
          (pageChange)="handlePageChange($event.page, $event.perPage)"
        ></nav>
      }
    </div>
  `,
})
export class HarGantt {
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  /** Görevler (`[(data)]`). Sürükleme, boyutlandırma ve geri alma yeni listeyi bildirir. */
  readonly data = input<IProps["data"]>();
  readonly resources = input<IProps["resources"]>();
  readonly dependencies = input<IProps["dependencies"]>();
  readonly startDate = input<IProps["startDate"]>();
  readonly endDate = input<IProps["endDate"]>();
  readonly zoomLevel = input<GanttZoomLevel>("day", { alias: "zoom" });
  readonly viewMode = input<IProps["viewMode"]>("task");
  readonly density = input<NonNullable<IProps["density"]>>("comfortable");
  readonly snap = input<NonNullable<IProps["snap"]>>("15min");
  readonly minDurationMs = input(MIN_DURATION);
  readonly columns = input<IProps["columns"]>();
  readonly calendar = input<IProps["calendar"]>();
  readonly theme = input<IProps["theme"]>();
  readonly showToday = input(true, { transform: booleanAttribute });
  readonly showCriticalPath = input(false, { transform: booleanAttribute });
  readonly showPlanned = input(true, { transform: booleanAttribute });
  readonly showActual = input(true, { transform: booleanAttribute });
  readonly showProgress = input(true, { transform: booleanAttribute });
  readonly showDependencies = input(true, { transform: booleanAttribute });
  readonly showToolbar = input(true, { transform: booleanAttribute });
  readonly filterState = input<GanttFilterState | undefined>(undefined, { alias: "filters" });
  readonly searchText = input<string | undefined>(undefined, { alias: "searchQuery" });
  readonly selection = input<IProps["selectedIds"]>(undefined, { alias: "selectedIds" });
  readonly pagination = input<IProps["pagination"]>();
  readonly config = input<IProps["config"]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyText = input<IProps["emptyText"]>();
  /** Araç çubuğunun yerine geçer. */
  readonly header = input<IProps["header"]>();
  /** Görev çubuğunun tamamı; SVG içeriği verilir. */
  readonly renderTask = input<IProps["renderBar"]>();
  /** Çubuğun içindeki metin; SVG içeriği verilir. */
  readonly renderTaskContent = input<IProps["renderBar"]>();
  /** Kilometre taşı; SVG içeriği verilir. */
  readonly renderMilestone = input<IProps["renderBar"]>();
  /** Bağımlılık çizgisi; SVG içeriği verilir. */
  readonly renderDependency = input<IProps["renderDependency"]>();
  /** Sol paneldeki satır. */
  readonly renderRow = input<IProps["renderRow"]>();
  readonly renderTooltip = input<IProps["renderTooltip"]>();
  readonly dataChange = output<Task[]>();
  readonly zoomChange = output<GanttZoomLevel>();
  readonly filtersChange = output<GanttFilterState>();
  readonly searchQueryChange = output<string>();
  readonly selectedIdsChange = output<Array<string | number>>();
  readonly taskClick = output<IGanttTaskEvent>();
  readonly taskDoubleClick = output<IGanttTaskEvent>();
  readonly taskSelect = output<IGanttTaskEvent<MouseEvent | KeyboardEvent>>();
  /** Sağ tıklama; tarayıcının menüsünü kapatmak için `event.preventDefault()` çağrılır. */
  readonly taskContextMenu = output<IGanttContextMenu>();
  readonly taskChange = output<GanttTaskChangePayload>();
  readonly taskMove = output<GanttTaskChangePayload>();
  readonly taskResize = output<GanttTaskChangePayload>();
  readonly resourceChange = output<IGanttResourceChange>();
  readonly selectionChange = output<GanttSelectionChangePayload>();
  readonly dateRangeChange = output<{ start: Date; end: Date }>();

  // refs
  private readonly _timeline = viewChild.required<ElementRef<HTMLElement>>("timeline");
  private _drag: DragState | null = null;
  // Fare basılırken seçim yapıldıysa ardından gelen tıklama seçimi ikinci kez değiştirmez
  private _isPressed = false;
  private _isDragged = false;

  // states
  // Dışarıdan verilen değer değişene kadar kullanıcının değişikliği burada durur
  private readonly tasks = linkedSignal<Task[]>(() => this.data() ?? []);
  protected readonly zoom = linkedSignal<GanttZoomLevel>(() => this.zoomLevel());
  private readonly selectedIds = linkedSignal<Array<string | number>>(() => this.selection() ?? []);
  protected readonly searchQuery = linkedSignal(() => this.searchText() ?? "");
  protected readonly filters = linkedSignal<GanttFilterState>(() => this.filterState() ?? {});
  protected readonly showFilters = signal(false);
  private readonly toggledIds = signal<Set<string>>(new Set());
  protected readonly scrollX = signal(0);
  protected readonly scrollY = signal(0);
  private readonly viewportWidth = signal(0);
  protected readonly tooltip = signal<{ x: number; y: number; task: Task } | null>(null);
  protected readonly history = signal<GanttHistoryState>(createHistory());
  private readonly preview = signal<{ id: string; start: Date; end: Date } | null>(null);
  protected readonly isMobile = signal(false);
  private readonly now = signal<Date | null>(null);
  // states -> Pagination
  protected readonly currentPage = linkedSignal<number | undefined, number>({
    source: () => this.pagination()?.currentPage,
    computation: (page, previous) => page ?? previous?.value ?? 1,
  });
  protected readonly perPage = linkedSignal<number | undefined, number>({
    source: () => this.pagination()?.perPage,
    computation: (perPage, previous) => perPage ?? previous?.value ?? 10,
  });

  // hooks
  protected readonly markerId = UID.Next("har-gantt");
  private readonly translation = useTranslation<IGanttLocale>(() => resolveGanttLanguage(this.config()?.locale), {
    tr: GanttTR,
    en: GanttEN,
  });
  protected readonly t = this.translation.t;
  protected readonly currentLanguage = this.translation.currentLanguage;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly HEADER_BAND = HEADER_BAND;
  protected readonly EMPTY_HEIGHT = EMPTY_HEIGHT;
  protected readonly MIN_LABEL_WIDTH = MIN_LABEL_WIDTH;
  protected readonly FILTER_STATUSES = FILTER_STATUSES;
  protected readonly RESIZE_MODES = ["resize-start", "resize-end"] as const;
  protected readonly STATUS_KEY = STATUS_KEY;
  protected readonly canUndo = canUndo;
  protected readonly canRedo = canRedo;
  private readonly locale = computed(() => this.config()?.locale);
  protected readonly selectedSet = computed(() => new Set(this.selectedIds().map(String)));
  private readonly query = computed(() => this.searchQuery() || this.filters().query || "");
  protected readonly rowHeight = computed(() => DENSITY_ROW_HEIGHT[this.density()]);
  protected readonly styles = computed(() => ({
    ...getThemeCssVars(this.theme()),
    "--gantt-header-height": `${HEADER_BAND}px`,
    "--gantt-row-height": `${this.rowHeight()}px`,
  }));

  // variables -> Rows
  protected readonly filteredTasks = computed(() =>
    filterTasks(this.tasks(), { ...this.filters(), query: this.query() }),
  );

  private readonly pagedTasks = computed(() => {
    if (!this.pagination() || this.config()?.isServerSide) return this.filteredTasks();
    const end = this.currentPage() * this.perPage();
    return this.filteredTasks().slice(end - this.perPage(), end);
  });

  protected readonly rows = computed(() => {
    const matches = this.query() ? new Set(this.pagedTasks().map((task) => String(task.id))) : new Set<string>();
    const openIds = expandAncestorsForMatches(this.tasks(), matches);

    const resources = this.resources();

    if (this.viewMode() === "resource" && resources?.length) {
      return buildResourceRows(
        resources,
        this.pagedTasks(),
        collectCollapsedIds(resources, this.toggledIds(), openIds),
      );
    }

    return buildTaskTreeRows(this.pagedTasks(), collectCollapsedIds(this.pagedTasks(), this.toggledIds(), openIds));
  });

  private readonly rowIndexByTaskId = computed(
    () => new Map(this.rows().flatMap((row, index) => (row.task ? [[String(row.task.id), index] as const] : []))),
  );

  protected readonly contentHeight = computed(() => this.rows().length * this.rowHeight());
  protected readonly bodyHeight = computed(() => Math.min(this.contentHeight(), MAX_BODY_HEIGHT));

  private readonly visibleRows = computed(() =>
    visibleRowRange(this.scrollY(), this.bodyHeight(), this.rowHeight(), this.rows().length, 4),
  );

  // variables -> Timeline
  private readonly timeline = computed(() =>
    generateGanttTimeline(this.pagedTasks().length ? this.pagedTasks() : this.tasks(), {
      locale: this.locale(),
      startDate: this.startDate(),
      endDate: this.endDate(),
      calendar: this.calendar(),
    }),
  );

  protected readonly geometry = computed(() => {
    const { timelineStart, timelineEnd } = this.timeline();
    return timelineStart && timelineEnd
      ? createTimelineGeometry({ timelineStart, timelineEnd, zoom: this.zoom() })
      : null;
  });

  private readonly units = computed(() => {
    const { timelineStart, timelineEnd } = this.timeline();
    return timelineStart && timelineEnd
      ? buildTimelineUnits(timelineStart, timelineEnd, this.zoom(), this.locale(), this.calendar())
      : [];
  });

  protected readonly visibleUnits = computed(() => {
    const geometry = this.geometry();
    if (!geometry) return [];

    const range = visibleUnitRange(this.scrollX(), this.viewportWidth(), geometry.unitWidth, this.units().length, 3);
    return this.units().slice(range.start, range.end + 1);
  });

  protected readonly nonWorkingRanges = computed(() => {
    const { timelineStart, timelineEnd } = this.timeline();
    return timelineStart && timelineEnd ? getNonWorkingDayRanges(timelineStart, timelineEnd, this.calendar()) : [];
  });

  // variables -> Bars
  private readonly dependencyList = computed(() => collectDependencies(this.pagedTasks(), this.dependencies()));

  private readonly criticalIds = computed(() =>
    this.showCriticalPath() ? computeCriticalTaskIds(this.pagedTasks(), this.dependencyList()) : new Set<string>(),
  );

  private readonly bars = computed(() => {
    const geometry = this.geometry();
    if (!geometry) return [];

    const moving = this.preview();
    return layoutTaskBars({
      tasks: moving
        ? this.pagedTasks().map((task) =>
            String(task.id) === moving.id ? { ...task, start: moving.start, end: moving.end } : task,
          )
        : this.pagedTasks(),
      rowIndexByTaskId: this.rowIndexByTaskId(),
      geometry,
      rowHeight: this.rowHeight(),
      theme: this.theme(),
      showPlanned: this.showPlanned(),
      showActual: this.showActual(),
    }).filter((bar) => this.rowIndexByTaskId().has(String(bar.id)));
  });

  protected readonly dependencyPaths = computed(() =>
    this.showDependencies()
      ? buildDependencyPaths(this.dependencyList(), new Map(this.bars().map((bar) => [String(bar.id), bar])))
      : [],
  );

  // variables -> Views
  protected readonly headerUnits = computed(() => {
    const geometry = this.geometry();
    if (!geometry) return [];

    return this.visibleUnits().map((unit) => {
      const x = geometry.dateToX(unit.start);
      return {
        ...unit,
        key: unit.start.getTime(),
        x,
        width: Math.max(geometry.dateToX(unit.end) - x, 1),
        fill: unit.isWorking === false ? "var(--red-500)" : "light-dark(var(--gray-700), var(--gray-300))",
      };
    });
  });
  protected readonly offRanges = computed(() => {
    const geometry = this.geometry();
    if (!geometry) return [];

    return this.nonWorkingRanges().map(({ start, end }) => {
      const x = geometry.dateToX(start);
      return { key: start.getTime(), x, width: geometry.dateToX(end) - x };
    });
  });
  protected readonly rowViews = computed(() => {
    const { start, end } = this.visibleRows();
    return this.rows()
      .slice(start, end + 1)
      .map((row, offset) => {
        const index = start + offset;
        const isGroup = row.kind === "resource" || row.task?.type === "production-order";
        const [even, odd] = isGroup
          ? ["var(--color-background-neutral-weakest)", "var(--color-background-neutral-weaker)"]
          : ["var(--color-background-default)", "var(--gantt-row-alt)"];

        return { id: row.id, index, fill: index % 2 ? odd : even };
      });
  });
  protected readonly todayX = computed(() => {
    const geometry = this.geometry();
    const now = this.now();
    if (!geometry || !now || !this.showToday()) return null;

    const x = geometry.dateToX(now);
    return x >= 0 && x <= geometry.totalWidth ? x : null;
  });
  protected readonly barViews = computed(() => {
    const { start, end } = this.visibleRows();
    const query = this.query().toLowerCase();

    return this.bars()
      .filter((bar) => bar.rowIndex >= start && bar.rowIndex <= end)
      .map((bar) => {
        const { code, name } = bar.task;
        const isSelected = this.selectedSet().has(String(bar.id));
        const isCritical = this.criticalIds().has(String(bar.id));
        const isHit = query !== "" && `${name} ${code ?? ""}`.toLowerCase().includes(query);
        const half = (bar.height * 0.7) / 2;

        let stroke = "transparent";
        if (isSelected) stroke = "var(--gantt-selection)";
        else if (isCritical) stroke = "var(--color-border-danger)";
        else if (isHit) stroke = "var(--yellow-600)";

        return {
          bar,
          isSelected,
          isCritical,
          isHit,
          stroke,
          label: `${code ?? ""} ${name}`.trim(),
          text: `${code ? `${code}  ` : ""}${name}`,
          points: `0,${-half} ${half},0 0,${half} ${-half},0`,
          progressWidth: Math.min(bar.progressWidth, bar.width),
        };
      });
  });
  protected readonly pageRange = computed(() => {
    const pagination = this.pagination();
    const total = pagination?.totalRecords || this.filteredTasks().length;
    // Sayfalama yoksa görevlerin tümü ekrandadır
    const from = pagination ? (this.currentPage() - 1) * this.perPage() + 1 : 1;
    const to = pagination ? Math.min(this.currentPage() * this.perPage(), total) : total;
    return [Math.min(from, total), to, total];
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    // Satırlar ya da ölçek değişince kaydırma konumu yeni sınırların içinde kalır
    effect(() => {
      this.contentHeight();
      this.bodyHeight();
      untracked(() => this.setScrollY(this.scrollY()));
    });
    effect(() => {
      this.geometry();
      this.viewportWidth();
      untracked(() => this.setScrollX(this.scrollX()));
    });

    afterNextRender(() => {
      const timeline = this._timeline().nativeElement;
      const observer = new ResizeObserver(() => this.viewportWidth.set(timeline.clientWidth));

      // Bugün çizgisi sunucunun saatiyle çizilmesin diye tarih tarayıcıda okunur
      this.now.set(new Date());
      this.handleResize();
      this.viewportWidth.set(timeline.clientWidth);
      observer.observe(timeline);
      timeline.addEventListener("wheel", this.handleWheel, { passive: false });
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("keydown", this.handleKeyDown);

      destroyRef.onDestroy(() => {
        this.stopDrag();
        observer.disconnect();
        window.removeEventListener("resize", this.handleResize);
        window.removeEventListener("keydown", this.handleKeyDown);
      });
    });
  }

  // methods
  private get timelineElement() {
    return this._timeline().nativeElement;
  }

  // methods -> Scroll
  private readonly setScrollX = (next: number) => {
    const max = Math.max(0, (this.geometry()?.totalWidth ?? 0) - this.viewportWidth());
    this.scrollX.set(Math.min(Math.max(0, next), max));
  };

  protected readonly setScrollY = (next: number) => {
    this.scrollY.set(Math.min(Math.max(0, next), Math.max(0, this.contentHeight() - this.bodyHeight())));
  };

  protected readonly scrollToDate = (date: Date) => {
    const geometry = this.geometry();
    if (!geometry) return;
    this.setScrollX(preserveFocalScroll({ focalDate: date, geometry, viewportWidth: this.viewportWidth() }));
  };

  // methods -> Zoom
  private readonly setZoom = (next: GanttZoomLevel) => {
    this.zoom.set(next);
    this.zoomChange.emit(next);
  };

  protected readonly changeZoom = (next: GanttZoomLevel) => {
    if (next === this.zoom()) return;

    // Ortadaki tarih, ölçek değişince de ortada kalır
    const focalDate = this.geometry()?.xToDate(this.scrollX() + this.viewportWidth() / 2);
    this.setZoom(next);
    if (focalDate) this.scrollToDate(focalDate);
  };

  protected readonly handleFit = () => {
    const { timelineStart, timelineEnd } = this.timeline();
    if (!timelineStart || !timelineEnd) return;

    this.dateRangeChange.emit({ start: timelineStart, end: timelineEnd });
    this.scrollX.set(0);
    if (this.zoom() !== "week") this.setZoom("week");
  };

  private readonly handleWheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      this.changeZoom(nextZoomFromWheel(this.zoom(), event.deltaY));
      return;
    }

    const before = [this.scrollX(), this.scrollY()];
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) this.setScrollX(this.scrollX() + event.deltaX);
    else this.setScrollY(this.scrollY() + event.deltaY);

    // Çizelge sona geldiyse kaydırma sayfaya bırakılır
    if (before[0] !== this.scrollX() || before[1] !== this.scrollY()) event.preventDefault();
  };

  // methods -> Filters
  protected readonly setFilters = (next: GanttFilterState) => {
    this.filters.set(next);
    this.filtersChange.emit(next);
  };

  protected readonly toggleStatus = (status: GanttTaskStatus) => {
    const current = this.filters().statuses ?? [];
    this.setFilters({
      ...this.filters(),
      statuses: current.includes(status) ? current.filter((item) => item !== status) : [...current, status],
    });
  };

  protected readonly setSearch = (next: string) => {
    this.searchQuery.set(next);
    this.searchQueryChange.emit(next);
  };

  protected readonly toggleCollapse = (id: string) => {
    const next = new Set(this.toggledIds());
    if (!next.delete(id)) next.add(id);
    this.toggledIds.set(next);
  };

  // methods -> Selection
  protected readonly selectTask = (task: Task, event: MouseEvent | KeyboardEvent) => {
    const id = String(task.id);
    const current = this.selectedIds();
    let next: Array<string | number> = [task.id];

    if (event.metaKey || event.ctrlKey) {
      next = this.selectedSet().has(id) ? current.filter((item) => String(item) !== id) : [...current, task.id];
    } else if (event.shiftKey && current.length) {
      const ids = this.rows().flatMap((row) => (row.task ? [row.task.id] : []));
      const from = ids.findIndex((item) => String(item) === String(current[current.length - 1]));
      const to = ids.findIndex((item) => String(item) === id);
      if (from >= 0 && to >= 0) next = ids.slice(Math.min(from, to), Math.max(from, to) + 1);
    }

    this.selectedIds.set(next);
    this.selectedIdsChange.emit(next);

    const selected = new Set(next.map(String));
    this.selectionChange.emit({
      selectedIds: next,
      tasks: this.tasks().filter((item) => selected.has(String(item.id))),
    });
    this.taskSelect.emit({ task, event });
  };

  // methods -> Tasks
  private readonly applyTasks = (next: Task[], reason: GanttTaskChangePayload["reason"]) => {
    const previousById = new Map(this.tasks().map((task) => [String(task.id), task]));
    this.tasks.set(next);
    this.dataChange.emit(next);

    next.forEach((task) => {
      const previous = previousById.get(String(task.id));
      if (!previous || !hasScheduleChange(task, previous)) return;

      const payload: GanttTaskChangePayload = { task, previous, reason };
      this.taskChange.emit(payload);
      if (reason === "move") this.taskMove.emit(payload);
      if (reason === "resize-start" || reason === "resize-end") this.taskResize.emit(payload);
      if (task.resourceId !== previous.resourceId) this.resourceChange.emit({ task, resourceId: task.resourceId });
    });
  };

  private readonly commitTask = (next: Task, reason: TaskDragMode) => {
    const previous = this.tasks();
    const nextTasks = previous.map((task) => (String(task.id) === String(next.id) ? next : task));

    this.history.set(
      pushCommand(this.history(), {
        type: reason === "move" ? "move-task" : "resize-task",
        undo: cloneSnapshot(previous, []),
        redo: cloneSnapshot(nextTasks, []),
      }),
    );
    this.applyTasks(nextTasks, reason);
  };

  private readonly applyHistory = (result: { state: GanttHistoryState; snapshot: GanttHistorySnapshot | null }) => {
    this.history.set(result.state);
    if (result.snapshot) this.applyTasks(restoreSchedule(this.tasks(), result.snapshot.tasks), "update");
  };

  protected readonly handleUndo = () => this.applyHistory(undo(this.history()));
  protected readonly handleRedo = () => this.applyHistory(redo(this.history()));

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    // Metin alanında geri alma tarayıcıya aittir
    if (!(event.metaKey || event.ctrlKey) || isEditable(event.target)) return;

    const key = event.key.toLowerCase();
    if (key === "y" || (key === "z" && event.shiftKey)) {
      if (!canRedo(this.history())) return;
      event.preventDefault();
      this.handleRedo();
    } else if (key === "z" && canUndo(this.history())) {
      event.preventDefault();
      this.handleUndo();
    }
  };

  // methods -> Drag
  private readonly listenDrag = () => {
    window.addEventListener("mousemove", this.handleDragMove);
    window.addEventListener("mouseup", this.handleDragEnd);
  };

  private readonly stopDrag = () => {
    this._drag = null;
    window.removeEventListener("mousemove", this.handleDragMove);
    window.removeEventListener("mouseup", this.handleDragEnd);
  };

  protected readonly startPan = (event: MouseEvent) => {
    if (event.button !== 0 || (event.target as Element).closest(".har-gantt-task")) return;
    this._drag = { mode: "pan", clientX: event.clientX, scrollX: this.scrollX() };
    this.listenDrag();
  };

  protected readonly startTaskDrag = (task: Task, mode: TaskDragMode, event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();

    this._isPressed = true;
    this._isDragged = false;
    this.selectTask(task, event);

    const start = parseGanttDate(task.start);
    const end = parseGanttDate(task.end);
    if (event.button !== 0 || !start || !end) return;

    this._drag = { mode, task, start, end, clientX: event.clientX, scrollX: this.scrollX(), moved: false };
    this.listenDrag();
  };

  private readonly scrollNearEdge = (event: MouseEvent) => {
    const rect = this.timelineElement.getBoundingClientRect();

    if (event.clientX > rect.right - SCROLL_EDGE) this.setScrollX(this.scrollX() + 24);
    else if (event.clientX < rect.left + SCROLL_EDGE) this.setScrollX(this.scrollX() - 24);

    if (event.clientY > rect.bottom - SCROLL_EDGE) this.setScrollY(this.scrollY() + 16);
    else if (event.clientY < rect.top + SCROLL_EDGE) this.setScrollY(this.scrollY() - 16);
  };

  private readonly handleDragMove = (event: MouseEvent) => {
    if (!this._drag) return;

    if (this._drag.mode === "pan") {
      this.setScrollX(this._drag.scrollX + this._drag.clientX - event.clientX);
      return;
    }

    const geometry = this.geometry();
    if (!geometry) return;
    if (
      !this._drag.moved &&
      Math.abs(event.clientX - this._drag.clientX) < DRAG_THRESHOLD &&
      !this.getDropResource(event)
    )
      return;

    this._drag.moved = true;
    this._isDragged = true;
    this.scrollNearEdge(event);

    const deltaX = event.clientX - this._drag.clientX + this.scrollX() - this._drag.scrollX;
    this.preview.set({
      id: String(this._drag.task.id),
      // Yalnız başka satıra taşınan görevin tarihleri oynamaz
      ...(Math.abs(deltaX) < DRAG_THRESHOLD
        ? { start: this._drag.start, end: this._drag.end }
        : resolveDraggedRange({
            mode: this._drag.mode,
            start: this._drag.start,
            end: this._drag.end,
            deltaMs: geometry.widthToDuration(deltaX),
            snap: this.snap(),
            minDurationMs: this.minDurationMs(),
            calendar: this.calendar(),
          })),
    });
  };

  /** Kaynak görünümünde fare başka bir kaynağın satırındaysa o kaynağı verir. */
  private readonly getDropResource = (event: MouseEvent): string | number | undefined => {
    if (this._drag?.mode !== "move" || this.viewMode() !== "resource" || !this.resources()?.length) {
      return undefined;
    }

    const y = event.clientY - this.timelineElement.getBoundingClientRect().top - HEADER_BAND + this.scrollY();
    const row = this.rows()[Math.floor(y / this.rowHeight())];
    const target = row?.resource?.id ?? row?.task?.resourceId;
    return target !== undefined && String(target) !== String(this._drag.task.resourceId) ? target : undefined;
  };

  private readonly handleDragEnd = (event: MouseEvent) => {
    const drag = this._drag;
    const range = this.preview();
    const resourceId = this.getDropResource(event);
    this.stopDrag();
    this.preview.set(null);
    if (!drag || drag.mode === "pan" || !range) return;

    const current = this.tasks().find((task) => String(task.id) === range.id);
    if (!current) return;

    const next = { ...current };
    if (range.start.getTime() !== drag.start.getTime()) next.start = range.start.toISOString();
    if (range.end.getTime() !== drag.end.getTime()) next.end = range.end.toISOString();
    if (resourceId !== undefined) next.resourceId = resourceId;
    if (hasScheduleChange(next, current)) this.commitTask(next, drag.mode);
  };

  protected readonly handleContextMenu = (task: Task | null, event: MouseEvent) => {
    event.stopPropagation();
    this.taskContextMenu.emit({ task, event });
  };

  private readonly handleResize = () => {
    this.isMobile.set(window.innerWidth <= 768);
  };

  protected readonly handlePageChange = (page: number, size: number) => {
    this.currentPage.set(page);
    this.perPage.set(size);
    this.pagination()?.onChange?.(page, size);
  };

  // methods -> Template
  protected handleToday() {
    this.scrollToDate(new Date());
  }

  protected handleRowClick(row: FlatRow, event: MouseEvent) {
    if (!row.task) return;
    this.selectTask(row.task, event);
    this.taskClick.emit({ task: row.task, event });
  }

  protected showTooltip(task: Task, event: MouseEvent) {
    this.tooltip.set({ x: event.clientX, y: event.clientY, task });
  }

  protected handleBarClick(task: Task, event: MouseEvent) {
    if (!this._isPressed) this.selectTask(task, event);
    // Sürüklemenin sonundaki tıklama görevi açmaz
    if (!this._isDragged) this.taskClick.emit({ task, event });
    this._isPressed = false;
    this._isDragged = false;
  }

  protected handleBarKeyDown(task: Task, event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    this.selectTask(task, event);
  }

  protected formatDate(value: Task["start"] | undefined) {
    const date = parseGanttDate(value);
    return date ? formatGanttDateTime(date, this.locale(), this.config()?.timezone) : "—";
  }
}
