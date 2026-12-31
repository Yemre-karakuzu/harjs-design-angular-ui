import { ChangeDetectionStrategy, Component, computed, forwardRef, input } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IDecimalProps from "./IProps";
import type IProps from "../IProps";
import { HarInputBase } from "../HarInputBase";
import { HAR_INPUT_CONTEXT } from "../context";
import { INPUT_IMPORTS, INPUT_TEMPLATE } from "../template";
import Utils from "../../../../libs/infrastructure/shared/Utils";

/** Ondalık sayı alanı; ayırıcı dile göre yazılır, dışarıya her zaman nokta ile verilir. */
@Component({
  selector: "har-input-decimal",
  imports: [INPUT_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputDecimal), multi: true },
    { provide: HAR_INPUT_CONTEXT, useExisting: forwardRef(() => HarInputDecimal) },
  ],
  template: INPUT_TEMPLATE,
})
export class HarInputDecimal extends HarInputBase {
  readonly locale = input<IDecimalProps["locale"]>("tr-TR");

  // variables
  private readonly decimalSeparator = computed(
    () => new Intl.NumberFormat(this.locale()).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".",
  );

  // methods
  protected override getFormat() {
    return this.decimalSeparator();
  }

  protected override getInputMode() {
    return "decimal";
  }

  protected override toText(value: IProps["value"], previous: string): string {
    if (Utils.IsNullOrEmpty(value)) return "";

    // Üst bileşen az önce gönderilen değeri (farklı biçimde de olsa) yansıtıyorsa yazılmakta olan metin ezilmez
    const separator = this.decimalSeparator();
    if (previous !== "" && Number(value) === Number(previous.replace(separator, "."))) return previous;
    return String(value).replace(".", separator);
  }

  protected override handleText(typed: string) {
    const separator = this.decimalSeparator();
    let next = typed.replace(new RegExp(`[^0-9\\${separator}-]`, "g"), "");
    if (next.includes("-")) next = (next.startsWith("-") ? "-" : "") + next.replace(/-/g, "");

    const parts = next.split(separator);
    if (parts.length > 2) next = parts[0] + separator + parts.slice(1).join("");

    this.change(next, next.replace(separator, "."));
  }
}
