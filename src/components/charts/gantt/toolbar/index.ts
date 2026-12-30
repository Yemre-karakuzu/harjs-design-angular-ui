import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from "@angular/core";
import type { GanttZoomLevel } from "../IProps";
import { ZOOM_ORDER } from "../helpers";
import { HarButton } from "../../../form/button";
import { HarInput } from "../../../form/input/Input";
import { HarSelect } from "../../../form/select";
import type { Option } from "../../../../libs/infrastructure/types";
import type IGanttLocale from "../../../../libs/core/application/locales/gantt/IGanttLocale";

const ZOOM_KEY: Record<GanttZoomLevel, keyof IGanttLocale> = {
  hour: "Gantt.Zoom.Hour",
  "4hour": "Gantt.Zoom.FourHour",
  day: "Gantt.Zoom.Day",
  week: "Gantt.Zoom.Week",
  month: "Gantt.Zoom.Month",
  quarter: "Gantt.Zoom.Quarter",
};

@Component({
  selector: "div[harGanttToolbar]",
  imports: [HarButton, HarInput, HarSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-gantt-toolbar", role: "toolbar", "[attr.aria-label]": "t()('Gantt.Toolbar.Label')" },
  template: `
    <div class="har-gantt-toolbar-leading">
      @if (title() || description()) {
        <div class="har-gantt-toolbar-titles">
          @if (title()) {
            <span class="har-gantt-title">{{ title() }}</span>
          }
          @if (description()) {
            <span class="har-gantt-description">{{ description() }}</span>
          }
        </div>
      }
    </div>

    <div class="har-gantt-toolbar-actions">
      <div class="har-gantt-toolbar-field">
        <har-select
          size="sm"
          variant="outlined"
          color="gray"
          [placeholder]="t()('Gantt.Toolbar.Zoom')"
          [options]="zoomOptions()"
          [value]="selectedZoom()"
          [config]="{ clear: false, locale: language() }"
          (valueChange)="handleZoom($event)"
        />
      </div>

      <button harButton variant="outlined" color="gray" size="sm" (click)="today.emit()">
        {{ t()("Gantt.Toolbar.Today") }}
      </button>
      <button harButton variant="outlined" color="gray" size="sm" (click)="fitted.emit()">
        {{ t()("Gantt.Toolbar.Fit") }}
      </button>
      <button harButton variant="outlined" color="gray" size="sm" [disabled]="!canUndo()" (click)="undone.emit()">
        {{ t()("Gantt.Toolbar.Undo") }}
      </button>
      <button harButton variant="outlined" color="gray" size="sm" [disabled]="!canRedo()" (click)="redone.emit()">
        {{ t()("Gantt.Toolbar.Redo") }}
      </button>
      <button
        harButton
        size="sm"
        [variant]="showFilters() ? 'filled' : 'outlined'"
        [color]="showFilters() ? 'blue' : 'gray'"
        [attr.aria-pressed]="showFilters()"
        (click)="filtersToggled.emit()"
      >
        {{ t()("Gantt.Toolbar.Filters") }}
      </button>

      <div class="har-gantt-toolbar-search">
        <har-input
          size="sm"
          variant="outlined"
          color="gray"
          [value]="searchQuery()"
          [placeholder]="t()('Gantt.Toolbar.Search')"
          [aria-label]="t()('Gantt.Toolbar.Search.Label')"
          (valueChange)="searched.emit($event)"
        />
      </div>
    </div>
  `,
})
export class HarGanttToolbar {
  readonly title = input<string>();
  readonly description = input<string>();
  readonly zoom = input.required<GanttZoomLevel>();
  readonly canUndo = input(false, { transform: booleanAttribute });
  readonly canRedo = input(false, { transform: booleanAttribute });
  readonly searchQuery = input("");
  readonly showFilters = input(false, { transform: booleanAttribute });
  readonly language = input<string>();
  readonly t = input.required<(key: Extract<keyof IGanttLocale, string>, ...args: unknown[]) => string>();
  readonly zoomed = output<GanttZoomLevel>();
  readonly today = output<void>();
  readonly fitted = output<void>();
  readonly undone = output<void>();
  readonly redone = output<void>();
  readonly searched = output<string>();
  readonly filtersToggled = output<void>();

  // variables
  protected readonly zoomOptions = computed<Option[]>(() =>
    ZOOM_ORDER.map((level) => ({ value: level, text: this.t()(ZOOM_KEY[level]) })),
  );
  protected readonly selectedZoom = computed(() => this.zoomOptions().find((option) => option.value === this.zoom()));

  // methods
  protected handleZoom(option: Option | undefined) {
    if (option?.value) this.zoomed.emit(String(option.value) as GanttZoomLevel);
  }
}
