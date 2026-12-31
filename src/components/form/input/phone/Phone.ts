import { ChangeDetectionStrategy, Component, computed, forwardRef, input, model } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IPhoneProps from "./IProps";
import type IProps from "../IProps";
import { HarInputBase } from "../HarInputBase";
import { HAR_INPUT_CONTEXT } from "../context";
import { INPUT_BODY, INPUT_FRAME, INPUT_IMPORTS } from "../template";
import { HarSelect } from "../../select";
import PHONE from "../../../../libs/infrastructure/shared/PHONE";
import type { Option } from "../../../../libs/infrastructure/types";

const PHONE_TEMPLATE = `${INPUT_FRAME}
  <ng-template #body>
    <div class="addon-before first">
      <har-select
        [options]="options() ?? []"
        [disabled]="isDisabled()"
        [validation]="validation()"
        [value]="selected()"
        [config]="{ validation: { text: 'hidden' } }"
        (valueChange)="handleSelect($event)"
      />
    </div>
    ${INPUT_BODY}
  </ng-template>
`;

/** Ülke kodu seçilen telefon alanı; numara ülkenin maskesine göre yazılır. */
@Component({
  selector: "har-input-phone",
  imports: [INPUT_IMPORTS, HarSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputPhone), multi: true },
    { provide: HAR_INPUT_CONTEXT, useExisting: forwardRef(() => HarInputPhone) },
  ],
  template: PHONE_TEMPLATE,
})
export class HarInputPhone extends HarInputBase {
  override readonly type = input<IProps["type"]>("tel");
  readonly options = input<IPhoneProps["options"]>();
  readonly option = model<string>();

  // refs
  private _forward = false;

  // variables
  protected readonly selected = computed(() => this.options()?.find((option) => option.value === this.option()));

  // methods
  protected override getFormat() {
    return this.selected()?.value;
  }

  protected override getInputMode() {
    return "decimal";
  }

  protected override toText(value: IProps["value"]): string {
    return PHONE.FormatByMask(this.selected()?.value as string, String(value ?? ""));
  }

  // Delete tuşu Backspace'ten yalnız bu olayda ayrılır
  protected override handleInput(event: Event) {
    this._forward = (event as InputEvent).inputType === "deleteContentForward";
    super.handleInput(event);
  }

  protected override handleText(typed: string) {
    const next = PHONE.ReadTyped(this.text(), typed, this._forward);
    this.change(this.toText(next), next);
  }

  protected handleSelect(option: Option | Option[] | undefined) {
    if (Array.isArray(option)) return;
    this.option.set(option === undefined ? undefined : String(option.value));
  }

  // Bir karakter seçili durur; basılan rakam metni kaydırmadan onun yerine geçer
  protected override handleClick() {
    const caret = this.inputElement?.selectionStart ?? 0;
    this.inputElement?.setSelectionRange(caret, caret + 1);
  }
}
