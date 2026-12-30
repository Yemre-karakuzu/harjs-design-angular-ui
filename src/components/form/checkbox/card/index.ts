import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import { HarCardFrame } from "./CardFrame";
import { getControlLook } from "./helpers";
import { HarCheckbox } from "../Checkbox";
import { HAR_CONTROL_GROUP } from "../group/HarControlGroup";
import { HarControl } from "../../../../libs/core/application/hooks/HarControl";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";

@Component({
  selector: "har-checkbox-card",
  imports: [HarCardFrame, HarCheckbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarCheckboxCard), multi: true }],
  // Grubun ayarları kartın içindeki kutuya ikinci kez uygulanmaz
  viewProviders: [{ provide: HAR_CONTROL_GROUP, useValue: null }],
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
      role="checkbox"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-describedby]="ariaDescribedBy()"
      [checked]="checked()"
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
        [variant]="control().variant"
        [color]="control().color"
        [size]="look().size"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [id]="id()"
        [name]="name()"
        [value]="value()"
        [focusable]="false"
      />
    </div>
    @if (validation()?.text) {
      <div class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarCheckboxCard extends HarControl<boolean> {
  readonly checked = model(false);
  readonly title = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly icon = input<IProps["icon"]>();
  readonly orientation = input<IProps["orientation"]>("vertical");
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly border = input<IProps["border"]>();
  readonly size = input<IProps["size"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly value = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // hooks
  protected readonly group = inject(HAR_CONTROL_GROUP, { optional: true, skipSelf: true });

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
  protected override isDisabledByParent() {
    return this.group?.isGroupDisabled() ?? false;
  }

  writeValue(value: boolean | null | undefined) {
    this.checked.set(Boolean(value));
  }

  protected handleToggle() {
    const next = !this.checked();
    this.checked.set(next);
    this.notify(next);
  }
}
