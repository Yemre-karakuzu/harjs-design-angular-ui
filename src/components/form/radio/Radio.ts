import { ChangeDetectionStrategy, Component, booleanAttribute, computed, forwardRef, input, viewChild } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import { HarRadioControl } from "./HarRadioControl";
import { HarCheckbox } from "../checkbox/Checkbox";

@Component({
  selector: "har-radio",
  imports: [HarCheckbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarRadio), multi: true }],
  host: {
    class: "har-radio-wrapper",
    "[style.flex]": "group?.itemFlex()",
    // Bu nitelikler kök yerine input'a gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.value]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <har-checkbox
      type="radio"
      [border]="{ radius: 'full' }"
      [id]="id()"
      [name]="controlName()"
      [value]="valueText()"
      [checked]="isChecked()"
      [label]="label()"
      [description]="description()"
      [variant]="variant() ?? group?.defaults()?.variant"
      [color]="look()"
      [size]="size() ?? group?.defaults()?.size"
      [upperCase]="upperCase() || !!group?.defaults()?.upperCase"
      [disabled]="isDisabled()"
      [required]="required()"
      [validation]="validation()"
      [aria-label]="ariaLabel()"
      [aria-labelledby]="ariaLabelledBy()"
      [aria-describedby]="ariaDescribedBy()"
      (checkedChange)="select()"
    />
    <div>
      @if (trace()?.color; as color) {
        <span class="trace filled" [class]="color"></span>
      }
      @if (pastTrace()?.color; as color) {
        <span class="past-trace filled" [class]="color"></span>
      }
    </div>
  `,
})
export class HarRadio extends HarRadioControl {
  readonly label = input<IProps["label"]>();
  readonly description = input<IProps["description"]>();
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly size = input<IProps["size"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly trace = input<IProps["trace"]>();
  readonly pastTrace = input<IProps["pastTrace"]>();
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  // refs
  private readonly _checkbox = viewChild.required(HarCheckbox);

  // variables
  // Grup hatalıyken radyonun kendi rengi de kırmızıya döner
  protected readonly look = computed(() =>
    this.group?.isInvalid() ? "red" : (this.color() ?? this.group?.defaults().color),
  );

  // methods
  focus() {
    this._checkbox().focus();
  }
}
