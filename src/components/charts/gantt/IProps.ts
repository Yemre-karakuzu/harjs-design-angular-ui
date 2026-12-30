import type { TemplateRef } from "@angular/core";
import type { HarContent, HarRender } from "../../../libs/infrastructure/types";

/** Gantt'ın kabul ettiği tarih değerleri. */
export type GanttDateInput = string | Date | number;

export type GanttTaskType =
  "production-order" | "operation" | "sub-operation" | "maintenance" | "downtime" | "setup" | "milestone" | "task";

export type GanttTaskStatus = "planned" | "released" | "in-progress" | "completed" | "paused" | "cancelled" | "delayed";

export type GanttDependencyType = "FS" | "SS" | "FF" | "SF";

export type GanttZoomLevel = "hour" | "4hour" | "day" | "week" | "month" | "quarter";

export type GanttSnapUnit = "none" | "15min" | "30min" | "1hour" | "day";

export type GanttDensity = "compact" | "comfortable" | "spacious";

export type GanttViewMode = "task" | "resource";

export interface Task {
  id: string | number;
  name: string;
  start: GanttDateInput;
  end: GanttDateInput;

  parentId?: string | number;
  type?: GanttTaskType;
  code?: string;

  plannedStart?: GanttDateInput;
  plannedEnd?: GanttDateInput;
  actualStart?: GanttDateInput;
  actualEnd?: GanttDateInput;

  /** 0–100 */
  progress?: number;

  resourceId?: string | number;
  machineId?: string | number;
  workCenterId?: string | number;

  status?: GanttTaskStatus;
  priority?: number;
  critical?: boolean;

  quantity?: number;
  completedQuantity?: number;

  color?: string;
  /** Göreve yazılan bağımlılıklar; `dependencies` ile birleştirilir. */
  dependencies?: GanttDependency[];

  /** Satır başlangıçta kapalı gelir; kullanıcı açabilir. */
  collapsed?: boolean;
  metadata?: Record<string, unknown>;
}

export interface GanttDependency {
  id?: string | number;
  fromId: string | number;
  toId: string | number;
  type?: GanttDependencyType;
  lagMs?: number;
}

export interface GanttResource {
  id: string | number;
  name: string;
  parentId?: string | number;
  type?: "plant" | "work-center" | "machine" | "resource" | string;
  code?: string;
  capacity?: number;
  calendarId?: string;
  color?: string;
  /** Satır başlangıçta kapalı gelir; kullanıcı açabilir. */
  collapsed?: boolean;
  metadata?: Record<string, unknown>;
}

export interface GanttShift {
  /** "HH:mm" */
  start: string;
  /** "HH:mm" */
  end: string;
}

export interface GanttWorkingCalendar {
  /** 0=Sun … 6=Sat. Varsayılan pazartesi–cuma. */
  workingDays?: number[];
  shifts?: GanttShift[];
  /** Çalışılmayan günler (YYYY-MM-DD). */
  holidays?: string[];
  /** Kaynağa özel takvimler; anahtar kaynağın id'sidir. */
  resourceCalendars?: Record<string, Omit<GanttWorkingCalendar, "resourceCalendars">>;
}

export interface GanttColumn {
  key: string;
  title: string;
  width?: number;
  minWidth?: number;
  /** Görevden okunacak alan; verilmezse `key` kullanılır. */
  field?: string;
  sticky?: boolean;
  align?: "left" | "center" | "right";
}

export interface GanttFilterState {
  statuses?: GanttTaskStatus[];
  resourceIds?: Array<string | number>;
  priorities?: number[];
  criticalOnly?: boolean;
  query?: string;
}

export interface GanttTheme {
  task?: Partial<Record<GanttTaskStatus | "default" | "critical" | "milestone", string>>;
  dependency?: { stroke?: string; width?: number };
  grid?: { line?: string; weekend?: string; nonWorking?: string };
  todayLine?: { stroke?: string; width?: number };
  planned?: { fill?: string; opacity?: number };
  actual?: { fill?: string; opacity?: number };
  progress?: { fill?: string };
  selection?: { stroke?: string; width?: number };
}

export type GanttConfig = {
  locale?: Intl.LocalesArgument;
  timezone?: string;
  /** Sayfalama sunucuda yapılır; `data` yalnızca açık sayfanın görevlerini taşır. */
  isServerSide?: boolean;
};

export interface TimelineDay {
  date: Date;
  number: number;
  name: string;
  isWeekend: boolean;
  isHoliday?: boolean;
  isWorking?: boolean;
}

export interface TimelineMonth {
  year: number;
  number: number;
  name: string;
  totalDays: number;
}

export interface GanttTimeline {
  timelineStart: Date | null;
  timelineEnd: Date | null;
  months: TimelineMonth[];
  days: TimelineDay[];
}

export interface TimelineUnit {
  start: Date;
  end: Date;
  label: string;
  secondaryLabel?: string;
  isWeekend?: boolean;
  isWorking?: boolean;
}

export interface TaskBarLayout {
  id: string | number;
  task: Task;
  x: number;
  y: number;
  width: number;
  height: number;
  planned?: { x: number; width: number };
  actual?: { x: number; width: number };
  progressWidth: number;
  color: string;
  isMilestone: boolean;
  rowIndex: number;
}

export interface DependencyPath {
  id: string;
  fromId: string | number;
  toId: string | number;
  type: GanttDependencyType;
  d: string;
}

export interface FlatRow {
  id: string;
  kind: "task" | "resource" | "group";
  depth: number;
  task?: Task;
  resource?: GanttResource;
  label: string;
  expandable?: boolean;
  collapsed?: boolean;
}

export interface GanttTaskChangePayload {
  task: Task;
  previous: Task;
  /** `update`: geri alma ya da yineleme. */
  reason: "move" | "resize-start" | "resize-end" | "update";
}

export interface GanttSelectionChangePayload {
  selectedIds: Array<string | number>;
  tasks: Task[];
}

export type GanttCommandType =
  "move-task" | "resize-task" | "change-resource" | "delete-task" | "create-dependency" | "delete-dependency" | "batch";

export interface GanttHistorySnapshot {
  tasks: Task[];
  dependencies: GanttDependency[];
}

export interface GanttCommand {
  type: GanttCommandType;
  label?: string;
  undo: GanttHistorySnapshot;
  redo: GanttHistorySnapshot;
}

export interface GanttHistoryState {
  past: GanttCommand[];
  future: GanttCommand[];
}

export interface GanttPagination {
  totalRecords: number;
  perPage: number;
  currentPage?: number;
  onChange?: (currentPage: number, perPage: number) => void;
}

/** `(taskClick)`, `(taskDoubleClick)` ve `(taskSelect)` olaylarının verdiği nesne. */
export interface IGanttTaskEvent<E extends Event = MouseEvent> {
  task: Task;
  event: E;
}

/** `(taskContextMenu)` olayının verdiği nesne; boş alana sağ tıklanınca `task` `null` gelir. */
export interface IGanttContextMenu {
  task: Task | null;
  event: MouseEvent;
}

/** `(resourceChange)` olayının verdiği nesne. */
export interface IGanttResourceChange {
  task: Task;
  resourceId: string | number | undefined;
}

interface IProps {
  title?: string;
  description?: string;
  data?: Task[];
  resources?: GanttResource[];
  dependencies?: GanttDependency[];
  startDate?: GanttDateInput;
  endDate?: GanttDateInput;
  zoom?: GanttZoomLevel;
  viewMode?: GanttViewMode;
  density?: GanttDensity;
  snap?: GanttSnapUnit;
  columns?: GanttColumn[];
  calendar?: GanttWorkingCalendar;
  theme?: GanttTheme;
  filters?: GanttFilterState;
  selectedIds?: Array<string | number>;
  pagination?: GanttPagination;
  config?: GanttConfig;
  emptyText?: string;
  header?: HarContent;
  /** SVG çizen şablon: `<ng-template let-bar><svg:rect ... /></ng-template>`. */
  renderBar?: TemplateRef<unknown>;
  renderDependency?: TemplateRef<unknown>;
  renderRow?: HarRender<FlatRow>;
  renderTooltip?: HarRender<Task>;
}

export default IProps;
