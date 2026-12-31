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
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/segmented-control/styles.css";
import { indicatorPosition, nextEnabledIndex } from "./helpers";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";

const NAVIGATION_KEYS = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"];

@Component({
  selector: "har-segmented-control",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarSegmentedControl), multi: true }],
  host: {
    role: "radiogroup",
    "[class]": "_controlClassName()",
    "[attr.name]": "null",
  },
  template: `
    @if (indicator(); as position) {
      <span class="indicator" aria-hidden="true" [style.left]="position.left" [style.width]="position.width"></span>
    }
    @for (option of options(); track option.value; let index = $index) {
      <label
        class="option"
        [class.is-selected]="index === selectedIndex()"
        [class.is-disabled]="disabledList()[index]"
      >
        <input
          type="radio"
          [name]="name() ?? uid"
          [value]="option.value"
          [checked]="index === selectedIndex()"
          [disabled]="disabledList()[index]"
          [attr.aria-label]="option['aria-label']"
          [tabindex]="index === focusableIndex() ? 0 : -1"
          (change)="select(index)"
          (keydown)="handleKeyDown($event, index)"
        />
        <span class="content">
          @if (option.icon) {
            <span class="icon" aria-hidden="true">
              <ng-container [ngTemplateOutlet]="CONTENT.Template(option.icon)" />
              @if (CONTENT.IconName(option.icon); as name) {
                <svg [harIcon]="name"></svg>
              } @else {
                {{ CONTENT.Text(option.icon) }}
              }
            </span>
          }
          @if (option.label !== undefined) {
            <span class="text"><ng-container [ngTemplateOutlet]="CONTENT.Template(option.label)" />{{ CONTENT.Text(option.label) }}</span>
          }
        </span>
      </label>
    }
  `,
})
export class HarSegmentedControl extends HarControl<string> {
  readonly options = input.required<IProps["options"]>();
  readonly value = model<IProps["value"]>();
  readonly size = input<IProps["size"]>("md");
  readonly name = input<IProps["name"]>();
  readonly disabled = input(false, { transform: booleanAttribute });

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // hooks
  protected readonly uid = UID.Next("har-segmented-control");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly disabledList = computed(() =>
    this.options().map((option) => this.isDisabled() || Boolean(option.disabled)),
  );
  protected readonly selectedIndex = computed(() => {
    const value = this.value();
    // Değer verilmediyse ilk etkin seçenek seçili görünür
    return this.options().findIndex((option) => (value === undefined ? !option.disabled : option.value === value));
  });
  protected readonly focusableIndex = computed(() =>
    this.selectedIndex() >= 0 ? this.selectedIndex() : this.disabledList().indexOf(false),
  );
  protected readonly indicator = computed(() =>
    this.selectedIndex() >= 0 ? indicatorPosition(this.selectedIndex(), this.options().length) : null,
  );
  protected readonly _controlClassName = computed(
    () => `har-segmented-control size-${this.size()}${this.isDisabled() ? " is-disabled" : ""}`,
  );

  // methods
  writeValue(value: string | null | undefined) {
    this.value.set(value ?? undefined);
  }

  protected select(index: number) {
    const option = this.options()[index];
    if (!option || this.disabledList()[index]) return;
    this.value.set(option.value);
    this.notify(option.value);
  }

  // Native radio okları her tarayıcıda aynı davranmıyor; sırayı bileşen yönetir.
  protected handleKeyDown(event: KeyboardEvent, index: number) {
    if (!NAVIGATION_KEYS.includes(event.key)) return;
    event.preventDefault();

    const next = nextEnabledIndex(index, this.disabledList(), event.key);
    if (next < 0 || next === index) return;
    this.select(next);
    this._host.querySelectorAll("input")[next]?.focus();
  }
}
