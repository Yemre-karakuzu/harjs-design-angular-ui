import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  viewChild,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/checkbox/styles.css";
import { HAR_CONTROL_GROUP } from "./group/HarControlGroup";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-checkbox",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarCheckbox), multi: true }],
  host: {
    class: "har-checkbox-wrapper",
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
    <label>
      <input
        #input
        [attr.type]="type()"
        [attr.id]="id()"
        [attr.name]="name()"
        [attr.value]="value()"
        [attr.tabindex]="focusable() ? null : -1"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        [attr.aria-describedby]="describedBy()"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [required]="required()"
        (change)="handleChange($event)"
      />
      <span>
        <span [class]="_checkboxClassName()"></span>
        @if (label()) {
          <span class="label">{{ isUpperCase() ? label()?.toLocaleUpperCase() : label() }}</span>
        }
      </span>
    </label>
    @if (description()) {
      <span [id]="uid" class="description">{{ description() }}</span>
    }
    @if (validation()?.text) {
      <div class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarCheckbox extends HarControl<boolean> {
  readonly checked = model(false);
  readonly label = input<IProps["label"]>();
  readonly description = input<IProps["description"]>();
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly border = input<IProps["border"]>();
  readonly size = input<IProps["size"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  /** Seçiliyken formla gönderilen değer. */
  readonly value = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });
  /** har-radio ve kartlar aynı kutuyu kullanır; uygulamada verilmesi gerekmez. */
  readonly type = input<"checkbox" | "radio">("checkbox");
  readonly focusable = input(true);

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _input = viewChild.required<ElementRef<HTMLInputElement>>("input");

  // hooks
  protected readonly uid = UID.Next("har-checkbox");
  protected readonly group = inject(HAR_CONTROL_GROUP, { optional: true });

  // variables
  protected readonly isUpperCase = computed(() => this.upperCase() || this.group?.defaults().upperCase);
  protected readonly describedBy = computed(
    () => [this.ariaDescribedBy(), this.description() ? this.uid : undefined].filter(Boolean).join(" ") || null,
  );
  protected readonly _checkboxClassName = computed(() => {
    const defaults = this.group?.defaults();
    const invalid = this.validation()?.text || this.group?.isInvalid();
    return [
      "har-checkbox",
      ...Utils.GetClassName(
        this.variant() ?? defaults?.variant ?? "filled",
        undefined,
        invalid ? "red" : (this.color() ?? defaults?.color ?? "primary"),
        this.border() ?? defaults?.border ?? { radius: "4" },
        this.size() ?? defaults?.size ?? "sm",
      ),
      this.isDisabled() ? "disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" ");
  });

  constructor() {
    super();
    // effects
    useValidationScroll(
      () => this._host,
      () => this.validation(),
    );

    // indeterminate yalnızca DOM property'si olarak ayarlanabilir; checked ile aynı anda etkin olmaz.
    // Tarayıcı her tıklamada kapattığı için değer aynı kalsa da checked değişince yeniden yazılır
    afterRenderEffect(() => {
      this._input().nativeElement.indeterminate = this.indeterminate() && !this.checked();
    });
  }

  // methods
  protected override isDisabledByParent() {
    return this.group?.isGroupDisabled() ?? false;
  }

  writeValue(value: boolean | null | undefined) {
    this.checked.set(Boolean(value));
  }

  focus() {
    this._input().nativeElement.focus();
  }

  protected handleChange(event: Event) {
    // Native change yukarı çıkarsa üst bileşen aynı değişikliği iki kez duyar
    event.stopPropagation();
    const { checked } = event.target as HTMLInputElement;
    this.checked.set(checked);
    this.notify(checked);
  }
}
