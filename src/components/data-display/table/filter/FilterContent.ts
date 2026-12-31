import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from "@angular/core";
import type { NumberRangeValue, TableSettings } from "../IProps";
import { VALUELESS_OPERATORS } from "../state/useTableSearch";
import type { TableSearch } from "../state/useTableSearch";
import type { DateRangeValue } from "../../../form/date-picker/IProps";
import { HarButton } from "../../../form/button";
import { HarCheckbox } from "../../../form/checkbox/Checkbox";
import { HarDatePicker } from "../../../form/date-picker";
import { HarInput } from "../../../form/input/Input";
import { HarSearchField } from "../../../form/search-field";
import { HarSelect } from "../../../form/select";
import { HarFlex } from "../../../layout/grid-system/flex/Flex";
import { ExtractKey } from "../Helpers";
import { FilterOperator } from "../../../../libs/infrastructure/shared/Enums";
import type { FilterDataType, Option, TableColumnProps } from "../../../../libs/infrastructure/types";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";

const OPERATORS = [
  [FilterOperator.Contains, "Table.Filters.Where.Input.Item.1.Text"],
  [FilterOperator.DoesNotContains, "Table.Filters.Where.Input.Item.2.Text"],
  [FilterOperator.Equals, "Table.Filters.Where.Input.Item.3.Text"],
  [FilterOperator.DoesNotEquals, "Table.Filters.Where.Input.Item.4.Text"],
  [FilterOperator.BeginsWith, "Table.Filters.Where.Input.Item.5.Text"],
  [FilterOperator.EndsWith, "Table.Filters.Where.Input.Item.6.Text"],
  [FilterOperator.Blank, "Table.Filters.Where.Input.Item.7.Text"],
  [FilterOperator.NotBlank, "Table.Filters.Where.Input.Item.8.Text"],
] as const;

/** Filtre menüsünün içi; sütunun veri tipine göre koşul, sayı aralığı, tarih aralığı ya da seçenek listesi. */
@Component({
  selector: "div[harTableFilterContent]",
  imports: [HarButton, HarCheckbox, HarDatePicker, HarFlex, HarInput, HarSearchField, HarSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "content" },
  template: `
    <div class="filter-header">
      <span class="title">{{ column().title }}</span>
      <button
        harButton
        variant="borderless"
        color="primary"
        size="xs"
        [disabled]="value() === undefined && checked().size === 0"
        (click)="handleClear()"
        >{{ t()("Table.Filters.Clear.Text") }}</button
      >
    </div>

    @switch (dataType()) {
      @case ("string") {
        <har-flex flexDirection="column" gap="var(--space-8)">
          <!-- Çarpı koşulu varsayılana (İçerir) döndürür; varsayılan seçiliyken gösterilmez -->
          <har-select
            [value]="operator()"
            [options]="operatorOptions()"
            [placeholder]="t()('Table.Filters.Where.Input.Placeholder')"
            [config]="{ clear: operator() !== operatorOptions()[0], locale: config().locale }"
            (valueChange)="handleOperator($event)"
          />
          <har-input
            [value]="text()"
            [placeholder]="t()('Table.Filters.Search.Input.Placeholder')"
            [disabled]="isValueless()"
            (valueChange)="search().search(key(), $event, dataType())"
          />
        </har-flex>
      }
      @case ("number") {
        <har-flex gap="var(--space-8)" alignItems="center" class="number-range">
          <har-input
            type="number"
            inputMode="decimal"
            [value]="numberRange().min"
            [placeholder]="t()('Table.Filters.Number.Min.Placeholder')"
            [aria-label]="t()('Table.Filters.Number.Min.Placeholder')"
            (valueChange)="handleRange('min', $event)"
          />
          <span class="range-separator" aria-hidden="true">–</span>
          <har-input
            type="number"
            inputMode="decimal"
            [value]="numberRange().max"
            [placeholder]="t()('Table.Filters.Number.Max.Placeholder')"
            [aria-label]="t()('Table.Filters.Number.Max.Placeholder')"
            (valueChange)="handleRange('max', $event)"
          />
        </har-flex>
      }
      @case ("date-multiple") {
        <har-date-picker
          multiple
          variant="filled"
          color="white"
          direction="row"
          [value]="dateRange()"
          [config]="dateConfig()"
          (valueChange)="search().search(key(), $event ?? '', dataType())"
        />
      }
      @case ("datetime-local-multiple") {
        <har-date-picker
          multiple
          variant="filled"
          color="white"
          direction="row"
          [value]="dateRange()"
          [config]="dateConfig()"
          (valueChange)="search().search(key(), $event ?? '', dataType())"
        />
      }
      @default {
        @if (dataType() === "object" || dataType() === "boolean") {
          <har-flex flexDirection="column" gap="var(--space-8)">
            <har-search-field
              size="sm"
              [(value)]="optionText"
              [placeholder]="t()('Table.Filters.Search.Input.Placeholder')"
              [aria-label]="t()('Table.Filters.Search.Input.Placeholder')"
              [config]="{ locale: config().locale }"
            />
            <div class="checkboxes-field" role="group" [attr.aria-label]="column().title">
              <har-flex flexDirection="column" gap="var(--space-8)">
                @for (option of options(); track option.value) {
                  <har-checkbox
                    variant="filled"
                    color="primary"
                    size="xs"
                    [label]="option.text"
                    [name]="key()"
                    [value]="toText(option.value)"
                    [checked]="checked().has(toText(option.value))"
                    (checkedChange)="search().toggleOption(key(), toText(option.value), $event)"
                  />
                } @empty {
                  <span class="empty">{{ t()("Table.Filters.Empty.Text") }}</span>
                }
              </har-flex>
            </div>
          </har-flex>
        }
      }
    }
  `,
})
export class HarTableFilterContent<T extends object> {
  readonly column = input.required<TableColumnProps<T>>();
  readonly dataType = input.required<FilterDataType>();
  readonly config = input.required<TableSettings<T>>();
  readonly search = input.required<TableSearch>();
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();

  // states
  // Menü başka bir sütunda açılınca seçenek araması boş başlar
  protected readonly optionText = linkedSignal({ source: this.column, computation: () => "" });

  // variables
  protected readonly key = computed(() => String(ExtractKey<T>(this.column().key) ?? ""));
  protected readonly value = computed(() => this.search().getParam(this.key())?.value);
  protected readonly checked = computed(
    () => new Set(this.search().getOptions(this.key()).map((option) => String(option.value))),
  );
  protected readonly operatorOptions = computed<Option[]>(() =>
    OPERATORS.map(([operator, text]) => ({ value: operator, text: this.t()(text) })),
  );
  protected readonly operator = computed(() => {
    const operator = this.search().getOperator(this.key());
    return this.operatorOptions().find((option) => option.value === operator) ?? this.operatorOptions()[0];
  });
  protected readonly isValueless = computed(() =>
    VALUELESS_OPERATORS.includes(this.search().getOperator(this.key())),
  );
  protected readonly text = computed(() => {
    const value = this.value();
    return typeof value === "object" ? "" : String(value ?? "");
  });
  protected readonly numberRange = computed<NumberRangeValue>(() => {
    const value = this.value();
    return typeof value === "object" && !("start" in value) ? value : {};
  });
  protected readonly dateRange = computed<DateRangeValue>(() => {
    const value = this.value();
    return typeof value === "object" && "start" in value ? value : { start: "", end: "" };
  });
  protected readonly dateConfig = computed(() => ({
    locale: this.config().locale,
    isClock: this.dataType() === "datetime-local-multiple",
    isFooterButton: true,
    step: { minutes: this.column().config?.step?.minutes },
  }));
  protected readonly options = computed(() => {
    const locale = this.config().locale;
    const text = this.optionText().toLocaleLowerCase(locale);
    return (this.column().filters ?? []).filter((option) => option.text.toLocaleLowerCase(locale).includes(text));
  });

  // methods
  protected toText(value: unknown) {
    return String(value);
  }

  protected handleOperator(option: Option | undefined) {
    this.search().setOperator(this.key(), (option ?? this.operatorOptions()[0]).value as FilterOperator);
  }

  protected handleRange(edge: keyof NumberRangeValue, text: string | number) {
    const number = String(text).trim() === "" ? undefined : Number(text);
    const range = { ...this.numberRange(), [edge]: Number.isNaN(number) ? undefined : number };
    this.search().search(this.key(), range, this.dataType());
  }

  protected handleClear() {
    this.optionText.set("");
    this.search().clear(this.key());
  }
}
