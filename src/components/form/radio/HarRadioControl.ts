import { Directive, InjectionToken, booleanAttribute, computed, inject, input, model } from "@angular/core";
import type { Signal } from "@angular/core";
import type { RadioValue } from "./IProps";
import type { IControlGroup } from "../checkbox/group/HarControlGroup";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";

export interface IRadioGroup extends IControlGroup {
  controlName: Signal<string>;
  value: Signal<RadioValue | null | undefined>;
  select: (value: RadioValue) => void;
}

export const HAR_RADIO_GROUP = new InjectionToken<IRadioGroup>("HAR_RADIO_GROUP");

/** har-radio ve har-radio-card'ın seçimi: grup varsa grubun değeri, yoksa kendi `selected` değeri geçerlidir. */
@Directive()
export abstract class HarRadioControl extends HarControl<RadioValue | null> {
  /** Radyonun kendi değeri. Verilmezse `true` sayılır. */
  readonly value = input<RadioValue>();
  /** Seçili değer; `value` ile eşitse radyo işaretlidir. */
  readonly selected = model<RadioValue | null>();
  readonly name = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });

  // hooks
  protected readonly group = inject(HAR_RADIO_GROUP, { optional: true, skipSelf: true });

  // variables
  private readonly own = computed<RadioValue>(() => this.value() ?? true);
  protected readonly isChecked = computed(
    () => (this.group ? this.group.value() : this.selected()) === this.own(),
  );
  protected readonly controlName = computed(() => this.name() ?? this.group?.controlName());
  /** Native radyonun formla gönderdiği metin. */
  protected readonly valueText = computed(() => (this.value() === undefined ? undefined : String(this.value())));

  // methods
  protected override isDisabledByParent() {
    return this.group?.isGroupDisabled() ?? false;
  }

  writeValue(value: RadioValue | null | undefined) {
    this.selected.set(value ?? null);
  }

  protected select() {
    if (this.isChecked()) return;
    this.selected.set(this.own());
    this.notify(this.own());
    this.group?.select(this.own());
  }
}
