import { ChangeDetectionStrategy, Component, computed, forwardRef, input } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IFormattedDecimalProps from "./IProps";
import type IProps from "../IProps";
import { HarInputBase } from "../HarInputBase";
import { HAR_INPUT_CONTEXT } from "../context";
import { formatDecimalText } from "../helpers";
import type { IDecimalFormat } from "../helpers";
import { INPUT_IMPORTS, INPUT_TEMPLATE } from "../template";
import NUMBER from "../../../../libs/infrastructure/shared/NUMBER";
import Utils from "../../../../libs/infrastructure/shared/Utils";

/** Yazarken binlik gruplarına ayrılan ondalık sayı alanı; dışarıya yalın sayıyı metin olarak verir. */
@Component({
  selector: "har-input-formatted-decimal",
  imports: [INPUT_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputFormattedDecimal), multi: true },
    { provide: HAR_INPUT_CONTEXT, useExisting: forwardRef(() => HarInputFormattedDecimal) },
  ],
  template: INPUT_TEMPLATE,
})
export class HarInputFormattedDecimal extends HarInputBase {
  readonly locale = input<IFormattedDecimalProps["locale"]>("tr-TR");
  readonly digits = input<IFormattedDecimalProps["digits"]>();

  // refs
  /** Son yazılan değer; üst bileşen aynısını geri verirse yazılmakta olan metin bozulmaz. */
  private _typed: string | undefined;

  // variables
  // Şablonda yazılan `[digits]="{ ... }"` her çizimde yeni nesne olabilir; biçim yalnız basamaklar değişince kurulur
  private readonly minimum = computed(() => this.digits()?.minimum);
  private readonly maximum = computed(() => this.digits()?.maximum);
  private readonly formatter = computed(() =>
    NUMBER.Decimal(this.locale(), { minimum: this.minimum(), maximum: this.maximum() }),
  );
  private readonly decimalFormat = computed<IDecimalFormat>(() => {
    const integerFormatter = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 0 });
    const parts = new Intl.NumberFormat(this.locale()).formatToParts(1000.1);
    const { minimumFractionDigits, maximumFractionDigits } = this.formatter().resolvedOptions();

    return {
      group: parts.find((part) => part.type === "group")?.value ?? ",",
      decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
      digits: { minimum: minimumFractionDigits ?? 0, maximum: maximumFractionDigits ?? 2 },
      formatInteger: (integer) => integerFormatter.format(BigInt(integer)),
    };
  });

  // methods
  protected override getFormat() {
    return this.formatter();
  }

  protected override getInputMode() {
    return "decimal";
  }

  protected override toText(value: IProps["value"], previous: string): string {
    if (Utils.IsNullOrEmpty(value)) return "";
    if (previous !== "" && this._typed && Number(value) === Number(this._typed)) return previous;
    return this.formatter().format(Number(value));
  }

  protected override handleText(raw: string) {
    const caret = this.inputElement?.selectionStart ?? raw.length;
    const next = formatDecimalText(raw, caret, this.decimalFormat(), this.text());

    this._typed = next.value;
    // Metin yeniden yazılınca tarayıcı imleci sona atar; imleç aynı rakamın yanına geri konur
    this.change(next.text, next.value, next.caret);
  }

  // Bir karakter seçili durur; basılan rakam metni kaydırmadan onun yerine geçer
  private selectCharacter(start: number) {
    this.inputElement?.setSelectionRange(start, start + 1);
  }

  protected override handleClick() {
    this.selectCharacter(this.inputElement?.selectionStart ?? 0);
  }

  protected override handleKeyUp(event: KeyboardEvent) {
    const caret = this.inputElement?.selectionStart ?? 0;

    if (event.code === "ArrowLeft" && caret > 0) this.selectCharacter(caret - 1);
    else if (["ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) this.selectCharacter(caret);
  }

  // Alandan çıkınca yarım kalan metin ("12,") düzgün biçimini alır
  protected override handleBlur() {
    const typed = this._typed;
    this._typed = undefined;
    if (typed !== undefined) this.text.set(this.toText(this.value() ?? typed, ""));
  }
}
