import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import { HarRadioControl } from "../HarRadioControl";
import type IProps from "../../checkbox/card/IProps";
import { HarCardFrame } from "../../checkbox/card/CardFrame";
import { getControlLook } from "../../checkbox/card/helpers";
import { HarCheckbox } from "../../checkbox/Checkbox";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";

@Component({
  selector: "har-radio-card",
  imports: [HarCardFrame, HarCheckbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarRadioCard), multi: true }],
  host: {
    class: "har-checkbox-card-wrapper",
    "[style.flex]": "group?.itemFlex()",
    // Bu nitelikler kök yerine karta ve input'a gider
    "[attr.title]": "null",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.value]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <div
      harCardFrame
      role="radio"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-describedby]="ariaDescribedBy()"
      [checked]="isChecked()"
      [disabled]="isDisabled()"
      [invalid]="isInvalid()"
      [variant]="look().variant"
      [color]="look().color"
      [border]="look().border"
      [heading]="title()"
      [description]="description()"
      [icon]="icon()"
      [orientation]="orientation()"
      (toggled)="handleToggle()"
    >
      <har-checkbox
        type="radio"
        [border]="{ radius: 'full' }"
        [variant]="control().variant"
        [color]="control().color"
        [size]="look().size"
        [checked]="isChecked()"
        [disabled]="isDisabled()"
        [id]="id()"
        [name]="controlName()"
        [value]="valueText()"
        [focusable]="false"
      />
    </div>
    @if (validation()?.text) {
      <div class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarRadioCard extends HarRadioControl {
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly icon = input<IProps["icon"]>();
  readonly orientation = input<IProps["orientation"]>("vertical");
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly border = input<IProps["border"]>();
  readonly size = input<IProps["size"]>();
  readonly validation = input<IProps["validation"]>();
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // variables
  protected readonly isInvalid = computed(() => Boolean(this.validation()?.text) || Boolean(this.group?.isInvalid()));
  protected readonly look = computed(() => {
    const defaults = this.group?.defaults();
    return {
      variant: this.variant() ?? defaults?.variant ?? "outlined",
      color: this.color() ?? defaults?.color ?? "white",
      border: this.border() ?? defaults?.border ?? { radius: "6" as const },
      size: this.size() ?? defaults?.size ?? "sm",
    };
  });
  protected readonly control = computed(() =>
    getControlLook({ ...this.look(), disabled: this.isDisabled(), invalid: this.isInvalid() }),
  );

  constructor() {
    super();
    // effects
    useValidationScroll(
      () => this._host,
      () => this.validation(),
    );
  }

  // methods
  protected handleToggle() {
    this.select();
  }
}
