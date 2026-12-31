import { Directive, computed, signal } from "@angular/core";
import type { Signal } from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";

/**
 * Form bileşenlerinin `ngModel` ve `formControl` ile çalışmasını sağlayan ortak temel.
 * Bileşen `NG_VALUE_ACCESSOR` sağlar, `writeValue` yazar ve kullanıcı değeri değiştirince `notify` çağırır.
 */
@Directive({ host: { "(focusout)": "handleFocusOut($event)" } })
export abstract class HarControl<T> implements ControlValueAccessor {
  abstract readonly disabled: Signal<boolean>;

  // refs
  private _onChange: (value: T) => void = () => undefined;
  private _onTouched: () => void = () => undefined;

  // states
  private readonly disabledByForm = signal(false);

  // variables
  /** Kendi `disabled` değeri, formun ya da içinde bulunduğu grubun kapattığı durum. */
  protected readonly isDisabled = computed(
    () => this.disabled() || this.disabledByForm() || this.isDisabledByParent(),
  );

  // methods
  /** Bir grubun içindeki alan, grup kapalıyken de kapalı sayılır. */
  protected isDisabledByParent(): boolean {
    return false;
  }

  abstract writeValue(value: T | null | undefined): void;

  registerOnChange(callback: (value: T) => void) {
    this._onChange = callback;
  }

  registerOnTouched(callback: () => void) {
    this._onTouched = callback;
  }

  setDisabledState(disabled: boolean) {
    this.disabledByForm.set(disabled);
  }

  protected notify(value: T) {
    this._onChange(value);
  }

  /** Odağı sayfanın dışında (iframe) tutan bileşenler alanın dokunulduğunu kendileri bildirir. */
  protected markTouched() {
    this._onTouched();
  }

  /** Odak bileşenin tamamından çıkınca alan dokunulmuş sayılır. */
  protected handleFocusOut(event: FocusEvent) {
    const next = event.relatedTarget;
    if (next instanceof Node && (event.currentTarget as Element).contains(next)) return;
    this._onTouched();
  }
}
