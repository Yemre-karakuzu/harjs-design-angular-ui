import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
} from "@angular/core";
import type { TableSettings } from "../IProps";
import type { TableSearch } from "../state/useTableSearch";
import { HarDatePicker } from "../../../form/date-picker";
import { HarIcon } from "../../../icons";
import { ExtractKey } from "../Helpers";
import DATE from "../../../../libs/infrastructure/shared/DATE";
import type { TableColumnProps } from "../../../../libs/infrastructure/types";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";

/** Arama satırında tek sütunun alanı: metin, tarih ya da filtre menüsünü açan seçim düğmesi. */
@Component({
  selector: "th[harTableSearchCell]",
  imports: [HarDatePicker, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_searchClassName()", "[attr.data-sticky-position]": "column().config?.sticky" },
  template: `
    <div class="search-collapse">
      <div class="search-inner">
        @switch (kind()) {
          @case ("date") {
            <har-date-picker
              color="white"
              variant="outlined"
              size="md"
              [name]="key()"
              [value]="dateValue()"
              [config]="dateConfig()"
              (valueChange)="search().search(key(), $event ?? '', column().filterDataType)"
              (click)="focused.emit()"
            />
          }
          @case ("select") {
            <div class="search-select">
              <button
                type="button"
                class="trigger"
                [class.has-value]="options().length > 0"
                [attr.tabindex]="open() ? null : -1"
                [attr.title]="optionText() || null"
                aria-haspopup="dialog"
                [attr.aria-label]="title() + ': ' + (optionText() || t()('Table.Filters.Boolean.Placeholder'))"
                (click)="handleFilter($event)"
              >
                <span>{{ optionText() || t()("Table.Filters.Boolean.Placeholder") }}</span>
                <svg harIcon="ChevronDown"></svg>
              </button>
              @if (options().length > 0) {
                <button
                  type="button"
                  class="search-clear"
                  [attr.tabindex]="open() ? null : -1"
                  [attr.aria-label]="t()('Table.Search.Clear')"
                  (click)="search().setOptions(key(), [])"
                >
                  <svg harIcon="X"></svg>
                </button>
              }
            </div>
          }
          @case ("input") {
            <div class="search-wrap">
              <input
                #field
                type="search"
                [attr.tabindex]="open() ? null : -1"
                [value]="text()"
                [attr.title]="readOnly() && text() ? text() : null"
                [placeholder]="isDateRange() ? t()('Table.Filters.DateRange.Placeholder') : label()"
                [attr.aria-label]="label()"
                [name]="key()"
                autocomplete="off"
                [readOnly]="readOnly()"
                (click)="focused.emit()"
                (input)="search().search(key(), field.value)"
              />
              @if (text() && !isDateRange()) {
                <!-- Odak alanda kalsın: blur olursa alan daralır ve tıklama düğmeyi kaçırır -->
                <button
                  type="button"
                  class="search-clear"
                  [attr.tabindex]="open() ? null : -1"
                  [attr.aria-label]="t()('Table.Search.Clear')"
                  (mousedown)="$event.preventDefault()"
                  (click)="search().search(key(), ''); field.focus()"
                >
                  <svg harIcon="X"></svg>
                </button>
              }
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class HarTableSearchCell<T extends object> {
  readonly column = input.required<TableColumnProps<T>>();
  readonly config = input.required<TableSettings<T>>();
  readonly search = input.required<TableSearch>();
  /** Arama satırı açık mı; kapalıyken alanlar klavyeyle erişilemez. */
  readonly open = input(false, { transform: booleanAttribute });
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  readonly filtered = output<HTMLElement>();
  readonly focused = output<void>();

  // variables
  protected readonly key = computed(() => String(ExtractKey<T>(this.column().key) ?? ""));
  protected readonly title = computed(() => this.column().title ?? this.key());
  protected readonly label = computed(() => this.t()("Table.Search.Column.Placeholder", this.title()));
  private readonly value = computed(() => this.search().getParam(this.key())?.value);
  protected readonly kind = computed(() => {
    const { key, filterDataType, filters } = this.column();
    if (!key) return null;
    if (filterDataType === "date" || filterDataType === "datetime-local") return "date";
    return filters?.length || filterDataType === "boolean" ? "select" : "input";
  });
  protected readonly _searchClassName = computed(() => {
    const { alignContent, sticky } = this.column().config ?? {};
    return [sticky ? `sticky sticky-${sticky}` : undefined, alignContent ? `align-content-${alignContent}` : undefined]
      .filter(Boolean)
      .join(" ");
  });

  // variables -> Date
  protected readonly dateValue = computed(() => {
    const value = this.value();
    return typeof value === "string" ? value : "";
  });
  protected readonly dateConfig = computed(() => ({
    locale: this.config().locale,
    isClock: this.column().filterDataType === "datetime-local",
    isFooterButton: true,
    step: { minutes: this.column().config?.step?.minutes },
  }));

  // variables -> Select
  protected readonly options = computed(() => this.search().getOptions(this.key()));
  protected readonly optionText = computed(() => {
    const { filters = [] } = this.column();
    const selected = this.options();
    if (selected.length > 0 && selected.length === filters.length) return this.t()("Table.Filters.All.Text");

    return selected
      .map(({ value }) => filters.find((option) => String(option.value) === String(value))?.text ?? String(value))
      .join(", ");
  });

  // variables -> Input
  protected readonly isDateRange = computed(() =>
    ["date-multiple", "datetime-local-multiple"].includes(this.column().filterDataType ?? ""),
  );
  // Tarih ve sayı aralığı filtre menüsünden gelir, alan yalnız gösterir
  protected readonly readOnly = computed(() => this.isDateRange() || typeof this.value() === "object");
  protected readonly text = computed(() => {
    const value = this.value();
    if (typeof value !== "object") return String(value ?? "");
    if ("start" in value) return [value.start, value.end].map(this.formatDate).filter(Boolean).join(" - ");
    return `${value.min ?? ""} – ${value.max ?? ""}`.trim();
  });

  // methods
  private readonly formatDate = (value: string) => {
    if (!value || !DATE.IsValid(value)) return "";

    const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
    return this.column().filterDataType === "datetime-local-multiple"
      ? DATE.VerboseWithTime(date, this.config().locale ?? "tr")
      : DATE.DMY(date);
  };

  protected handleFilter(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.filtered.emit(event.currentTarget as HTMLElement);
  }
}
