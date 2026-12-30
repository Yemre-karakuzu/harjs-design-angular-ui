import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  booleanAttribute,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  viewChildren,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import { HarInput } from "../Input";
import { HarControl } from "../../../../libs/core/application/hooks/HarControl";

@Component({
  selector: "har-input-pin",
  imports: [HarInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputPin), multi: true }],
  host: {
    // React'teki kök Flex ile aynı sınıflar
    class: "har-flex flex flex-direction-row flex-wrap-nowrap justify-content-center align-items-center",
    "[style.gap]": "'var(--space-10)'",
    // Bu nitelikler kök yerine kutulara gider
    "[attr.id]": "null",
    "[attr.placeholder]": "null",
    "[attr.autofocus]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @for (digit of digits(); track $index; let index = $index) {
      <har-input
        class="pin-input"
        [id]="index === 0 ? id() : undefined"
        [autofocus]="index === 0 && autofocus()"
        [variant]="variant()"
        [color]="color()"
        [border]="border()"
        [size]="size()"
        [width]="width()"
        [validation]="validation()"
        [disabled]="isDisabled()"
        [placeholder]="digit === '' ? placeholder() : undefined"
        [value]="digit"
        [attributes]="attributes()"
        [aria-label]="ariaLabel()"
        [aria-labelledby]="ariaLabelledBy()"
        [aria-describedby]="ariaDescribedBy()"
        autocomplete="off"
        inputMode="numeric"
        (valueChange)="handleInput(index, $event)"
        (keydown)="handleKeyDown(index, $event)"
        (paste)="handlePaste(index, $event)"
        (focusin)="inputs()[index]?.select()"
        (click)="inputs()[index]?.select()"
      />
    }
    @if (name() && !isDisabled()) {
      <input type="hidden" [name]="name()" [value]="digits().join('')" />
    }
  `,
})
export class HarInputPin extends HarControl<string> {
  readonly character = input.required({ transform: numberAttribute });
  readonly value = input<IProps["value"]>();
  readonly placeholder = input<IProps["placeholder"]>("○");
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly size = input<IProps["size"]>("md");
  readonly width = input<IProps["width"]>();
  readonly validation = input<IProps["validation"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly attributes = input<IProps["attributes"]>();
  readonly id = input<string>();
  /** Verilirse kodun tamamı bu adla formla birlikte gönderilir. */
  readonly name = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  readonly valueChange = output<string>();

  // refs
  protected readonly inputs = viewChildren(HarInput);

  // states
  protected readonly digits = linkedSignal<{ value?: string; character: number }, string[]>({
    source: () => ({ value: this.value(), character: this.character() }),
    computation: ({ value, character }) => this.toDigits(value, character),
  });

  // hooks
  private readonly _injector = inject(Injector);

  // methods
  writeValue(value: string | null | undefined) {
    this.digits.set(this.toDigits(value));
  }

  /** İlk boş kutuya, hepsi doluysa sonuncuya odaklanır. */
  focus() {
    const empty = this.digits().indexOf("");
    this.focusInput(empty === -1 ? this.character() - 1 : empty);
  }

  private toDigits(value?: string | null, character = this.character()) {
    return Array.from({ length: character }, (_, index) => String(value ?? "")[index] ?? "");
  }

  // Kutu seçili kalır ki basılan rakam eskisinin yerine geçsin; seçim, değer yazıldıktan sonra yapılır
  private focusInput(index: number) {
    const target = this.inputs()[index];
    target?.focus();
    setTimeout(() => target?.select(), 0);
  }

  private changeDigits(next: string[]) {
    const value = next.join("");
    this.digits.set(next);
    this.valueChange.emit(value);
    this.notify(value);

    // Üst bileşen yeni değeri kabul etmezse kutular geri alınır
    afterNextRender(
      () => {
        const current = this.value();
        if (current !== undefined && current !== this.digits().join("")) this.digits.set(this.toDigits(current));
      },
      { injector: this._injector },
    );
  }

  private changeDigit(index: number, digit: string) {
    this.changeDigits(this.digits().map((item, order) => (order === index ? digit : item)));
  }

  protected handleKeyDown(index: number, event: KeyboardEvent) {
    if (this.isDisabled()) return;
    const { key } = event;
    const last = this.character() - 1;

    if (key === "ArrowDown" || key === "ArrowLeft") {
      event.preventDefault();
      if (index > 0) this.focusInput(index - 1);
    } else if (key === "ArrowUp" || key === "ArrowRight") {
      event.preventDefault();
      if (index < last) this.focusInput(index + 1);
    } else if (key === "Backspace") {
      event.preventDefault();
      // Dolu kutu temizlenir; boş kutuda bir önceki temizlenip ona geçilir
      const target = this.digits()[index] !== "" ? index : index - 1;
      if (target < 0) return;
      this.changeDigit(target, "");
      if (target !== index) this.focusInput(target);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (!/[0-9]/.test(key)) return;
      this.changeDigit(index, key);
      this.focusInput(Math.min(index + 1, last));
    }
  }

  // Mobil klavyeler tuş bildirmez; rakam alanın kendisinden okunur
  protected handleInput(index: number, value: string) {
    const typed = value.replace(/\D/g, "").slice(-1);
    if (!typed && value) return;
    this.changeDigit(index, typed);
    if (typed) this.focusInput(Math.min(index + 1, this.character() - 1));
  }

  protected handlePaste(index: number, event: ClipboardEvent) {
    event.preventDefault();
    if (this.isDisabled()) return;

    const pasted = event.clipboardData?.getData("text").trim() ?? "";
    if (!/^\d+$/.test(pasted)) return;

    const next = [...this.digits()];
    const added = pasted.slice(0, this.character() - index).split("");
    added.forEach((digit, order) => {
      next[index + order] = digit;
    });

    this.changeDigits(next);
    this.focusInput(Math.min(index + added.length, this.character() - 1));
  }
}
