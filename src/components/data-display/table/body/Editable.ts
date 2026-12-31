import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from "@angular/core";
import type { ITableRowEdit, TableSettings } from "../IProps";
import { HarCheckbox } from "../../../form/checkbox/Checkbox";
import { HarDatePicker } from "../../../form/date-picker";
import { HarInputDecimal } from "../../../form/input/decimal/Decimal";
import { HarInputFormattedDecimal } from "../../../form/input/formatted-decimal/FormattedDecimal";
import { HarInput } from "../../../form/input/Input";
import { HarSelect } from "../../../form/select";
import { ExtractKey, GetColumnValue, PatchColumnValue } from "../Helpers";
import type { Option, TableColumnProps } from "../../../../libs/infrastructure/types";

type CellValue = string | number | boolean | undefined;

/** Düzenlenebilir hücrenin içi. Hücrenin kendi kutusuna yazılır; ağaç çizgileri içerik olarak verilir. */
@Component({
  selector: "div[harTableEditable]",
  imports: [HarCheckbox, HarDatePicker, HarInput, HarInputDecimal, HarInputFormattedDecimal, HarSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    @if (editor(); as editor) {
      @switch (editor.type) {
        @case ("string") {
          <har-input
            variant="borderless"
            [validation]="validation()"
            [disabled]="editor.where"
            [value]="text()"
            (valueChange)="handleChange($event)"
          />
        }
        @case ("number") {
          <har-input
            variant="borderless"
            [validation]="validation()"
            [disabled]="editor.where"
            [value]="text()"
            (valueChange)="handleChange(toNumber($event))"
          />
        }
        @case ("boolean") {
          <har-checkbox
            variant="outlined"
            color="blue"
            [validation]="validation()"
            [disabled]="editor.where"
            [checked]="!!cellValue()"
            (checkedChange)="handleChange($event)"
          />
        }
        @case ("decimal") {
          <har-input-decimal
            variant="borderless"
            [name]="name()"
            [locale]="config().locale"
            [validation]="validation()"
            [disabled]="editor.where"
            [value]="text()"
            (valueChange)="handleChange($event, toNumber($event))"
          />
        }
        @case ("input-formatted-decimal") {
          <har-input-formatted-decimal
            variant="borderless"
            [name]="name()"
            [locale]="config().locale"
            [validation]="validation()"
            [disabled]="editor.where"
            [value]="text()"
            (valueChange)="handleChange($event, toNumber($event))"
          />
        }
        @case ("date-picker") {
          <har-date-picker
            variant="borderless"
            [config]="{ locale: config().locale }"
            [validation]="validation()"
            [disabled]="editor.where"
            [value]="text()"
            (valueChange)="handleChange($event)"
          />
        }
        @case ("single-select") {
          <har-select
            variant="borderless"
            [config]="{ clear: true, locale: config().locale }"
            [validation]="validation()"
            [disabled]="editor.where"
            [options]="editor.options ?? []"
            [value]="selectedOption()"
            (click)="editor.method?.()"
            (valueChange)="commit($event?.value)"
          />
        }
        @case ("multiple-select") {
          <har-select
            multiple
            variant="borderless"
            [config]="{ clear: true, locale: config().locale }"
            [validation]="validation()"
            [disabled]="editor.where"
            [options]="editor.options ?? []"
            [value]="selectedOptions()"
            (click)="editor.method?.()"
            (valueChange)="commit(toValues($event))"
          />
        }
      }
    }
  `,
})
export class HarTableEditable<T extends object> {
  readonly column = input.required<TableColumnProps<T>>();
  readonly item = input.required<T>();
  readonly trackByValue = input.required<string>();
  readonly config = input.required<TableSettings<T>>();
  readonly edited = output<ITableRowEdit<T>>();

  // variables
  private readonly itemValue = computed(() => GetColumnValue(this.item(), this.column().key));
  protected readonly editor = computed(() => this.column().editable?.(this.item()));
  protected readonly name = computed(() => String(ExtractKey<T>(this.column().key) ?? ""));
  protected readonly validation = computed(() => ({
    text: (this.config().validation?.errors as Record<string, string> | undefined)?.[
      `${this.name()}_${this.trackByValue()}`
    ],
  }));
  protected readonly selectedOption = computed(() =>
    this.editor()?.options?.find((option) => option.value === this.itemValue()),
  );
  protected readonly selectedOptions = computed(() => {
    const value = this.itemValue();
    return Array.isArray(value) ? (this.editor()?.options ?? []).filter((option) => value.includes(option.value)) : [];
  });

  // states
  // Yazılan değer, üst bileşen satırı güncelleyene kadar hücrede kalır
  protected readonly cellValue = linkedSignal(() => this.itemValue() as CellValue);

  // variables
  protected readonly text = computed(() => String(this.cellValue() ?? ""));

  // methods
  protected toNumber(value: string) {
    return Number(value);
  }

  protected toValues(options: Option[] = []) {
    return options.map((option) => option.value);
  }

  protected handleChange(value: CellValue, patch: unknown = value) {
    this.cellValue.set(value);
    this.commit(patch);
  }

  protected commit(value: unknown) {
    const { key } = this.column();
    this.edited.emit({
      item: PatchColumnValue(this.item(), key, value),
      trackByValue: this.trackByValue(),
      key: ExtractKey<T>(key),
    });
  }
}
