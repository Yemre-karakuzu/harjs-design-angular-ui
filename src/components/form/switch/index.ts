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
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/switch/styles.css";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-switch",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarSwitch), multi: true }],
  host: {
    class: "har-switch-wrapper",
    // Bu nitelikler kök yerine input'a gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <label>
      <input
        #input
        type="checkbox"
        [class]="checked() ? 'checked' : 'unchecked'"
        [attr.id]="id()"
        [attr.name]="name()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        [attr.aria-describedby]="describedBy()"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [required]="required()"
        (change)="handleChange($event)"
      />
      <span [class]="_switchClassName()">
        @if (icon()?.checked) {
          <span class="icon checked" aria-hidden="true">
            <ng-container [ngTemplateOutlet]="CONTENT.Template(icon()?.checked)" />
            @if (CONTENT.IconName(icon()?.checked); as name) {
              <svg [harIcon]="name"></svg>
            } @else {
              {{ CONTENT.Text(icon()?.checked) }}
            }
          </span>
        }
        <span class="handle" [class]="'radius-' + (border()?.radius ?? 'full')"></span>
        @if (icon()?.unchecked) {
          <span class="icon unchecked" aria-hidden="true">
            <ng-container [ngTemplateOutlet]="CONTENT.Template(icon()?.unchecked)" />
            @if (CONTENT.IconName(icon()?.unchecked); as name) {
              <svg [harIcon]="name"></svg>
            } @else {
              {{ CONTENT.Text(icon()?.unchecked) }}
            }
          </span>
        }
      </span>
      @if (label()) {
        <span class="label" [style.text-transform]="upperCase() ? 'uppercase' : null">{{ label() }}</span>
      }
    </label>
    @if (description()) {
      <span [id]="uid" class="description">{{ description() }}</span>
    }
    @if (validation()?.text) {
      <div class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarSwitch extends HarControl<boolean> {
  readonly checked = model(false);
  readonly label = input<IProps["label"]>();
  readonly description = input<IProps["description"]>();
  readonly variant = input<IProps["variant"]>("filled");
  readonly color = input<IProps["color"]>("primary");
  readonly border = input<IProps["border"]>({ radius: "full" });
  readonly size = input<IProps["size"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly icon = input<IProps["icon"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _input = viewChild.required<ElementRef<HTMLInputElement>>("input");

  // hooks
  protected readonly uid = UID.Next("har-switch");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly describedBy = computed(
    () => [this.ariaDescribedBy(), this.description() ? this.uid : undefined].filter(Boolean).join(" ") || null,
  );
  protected readonly _switchClassName = computed(() =>
    [
      "har-switch",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : this.color(),
        this.border(),
        this.size(),
      ),
      this.isDisabled() ? "disabled" : undefined,
      this.icon()?.checked || this.icon()?.unchecked ? "has-icon" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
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
