import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { HarKanbanFilterPanel } from "./FilterPanel";
import type { DateFiltersState, DateRange, SelectFiltersState, SelectedFiltersState } from "./types";
import { HarCheckbox } from "../../../form/checkbox/Checkbox";
import { HarDatePicker } from "../../../form/date-picker";
import { HarInput } from "../../../form/input/Input";
import type IKanbanBoardLocale from "../../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";

const SEARCH_DELAY = 750;

@Component({
  selector: "div[harKanbanFilter]",
  imports: [HarCheckbox, HarDatePicker, HarInput, HarKanbanFilterPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-kanban-filters", role: "search", "[attr.aria-label]": "t()('KanbanBoard.Filters.Label')" },
  template: `
    <div class="search">
      <har-input
        variant="outlined"
        size="md"
        [border]="{ radius: '6' }"
        [placeholder]="t()('KanbanBoard.Search.Input.Placeholder')"
        (valueChange)="handleSearch($event)"
      />
    </div>

    <div class="groups">
      @for (entry of dates(); track entry.name) {
        <div
          harKanbanFilterPanel
          [label]="entry.name"
          [open]="openName() === entry.name"
          [count]="entry.from || entry.to ? 1 : 0"
          [clearText]="t()('KanbanBoard.Search.Button.Clear.Text')"
          (toggled)="handleOpen(entry.name)"
          (cleared)="setRange(entry.name, { from: null, to: null })"
        >
          @if (openName() === entry.name) {
            <div class="dates">
              <har-date-picker
                [value]="entry.from"
                [placeholder]="t()('KanbanBoard.Filter.From')"
                [config]="{ locale: locale() }"
                (valueChange)="setRange(entry.name, { from: toDate($event) })"
              />
              <har-date-picker
                [value]="entry.to"
                [placeholder]="t()('KanbanBoard.Filter.To')"
                [config]="{ locale: locale() }"
                (valueChange)="setRange(entry.name, { to: toDate($event) })"
              />
            </div>
          }
        </div>
      }

      @for (entry of selects(); track entry.name) {
        <div
          harKanbanFilterPanel
          [label]="entry.name"
          [open]="openName() === entry.name"
          [count]="selectedFilters()[entry.name]?.size ?? 0"
          [clearText]="t()('KanbanBoard.Search.Button.Clear.Text')"
          (toggled)="handleOpen(entry.name)"
          (cleared)="clear(entry.name)"
        >
          @if (openName() === entry.name) {
            <div class="options">
              @for (value of entry.values; track value) {
                <har-checkbox
                  [label]="value ?? '-'"
                  [checked]="selectedFilters()[entry.name]?.has(value) ?? false"
                  (checkedChange)="toggle(entry.name, value)"
                />
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class HarKanbanFilter {
  readonly dateFilters = input.required<DateFiltersState>();
  readonly selectFilters = input.required<SelectFiltersState>();
  readonly selectedFilters = input.required<SelectedFiltersState>();
  readonly t = input.required<(key: keyof IKanbanBoardLocale) => string>();
  readonly locale = input.required<string>();
  readonly searched = output<string>();
  readonly dateFiltersChange = output<DateFiltersState>();
  readonly selectedFiltersChange = output<SelectedFiltersState>();

  // refs
  private readonly _root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;

  // states
  protected readonly openName = signal<string | null>(null);

  // variables
  protected readonly dates = computed(() =>
    Object.entries(this.dateFilters()).map(([name, { from, to }]) => ({
      name,
      from: from?.toISOString() ?? "",
      to: to?.toISOString() ?? "",
    })),
  );
  protected readonly selects = computed(() =>
    Object.entries(this.selectFilters()).map(([name, values]) => ({ name, values })),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this._searchTimer));

    // effects
    // Panel açıkken dışarı tıklama ve Escape dinlenir
    effect((onCleanup) => {
      if (!this.openName()) return;

      document.addEventListener("pointerdown", this.handleClickOutside);
      window.addEventListener("keydown", this.handleKeyDown);
      onCleanup(() => {
        document.removeEventListener("pointerdown", this.handleClickOutside);
        window.removeEventListener("keydown", this.handleKeyDown);
      });
    });
  }

  // methods
  protected toDate(value: unknown) {
    return typeof value === "string" && value ? new Date(value) : null;
  }

  protected handleOpen(name: string) {
    this.openName.update((open) => (open === name ? null : name));
  }

  protected handleSearch(value: string) {
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this.searched.emit(value.toLocaleLowerCase()), SEARCH_DELAY);
  }

  protected setRange(name: string, range: Partial<DateRange>) {
    const filters = this.dateFilters();
    this.dateFiltersChange.emit({ ...filters, [name]: { ...filters[name], ...range } });
  }

  protected toggle(name: string, value: string | null) {
    const next = new Set(this.selectedFilters()[name] ?? []);
    if (!next.delete(value)) next.add(value);
    this.selectedFiltersChange.emit({ ...this.selectedFilters(), [name]: next });
  }

  protected clear(name: string) {
    const next = { ...this.selectedFilters() };
    delete next[name];
    this.selectedFiltersChange.emit(next);
  }

  private readonly handleClickOutside = (event: PointerEvent) => {
    const path = event.composedPath();
    if (path.includes(this._root)) return;
    // Date Picker'ın takvimi body'ye taşınır; oradaki tıklama paneli kapatmaz
    if (path.some((node) => node instanceof Element && node.matches(".har-date-calendar, .har-date-picker"))) return;

    this.openName.set(null);
  };

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") this.openName.set(null);
  };
}
