import { ChangeDetectionStrategy, Component, computed, forwardRef, input, model } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type { RadioValue } from "../IProps";
import { HAR_RADIO_GROUP } from "../HarRadioControl";
import type { IRadioGroup } from "../HarRadioControl";
import { HarControlGroup } from "../../checkbox/group/HarControlGroup";
import { HarTitle } from "../../../data-display/typography";
import { HarAlert } from "../../../feedback/alert";
import { HarFlex } from "../../../layout/grid-system";
import UID from "../../../../libs/infrastructure/shared/UID";

@Component({
  selector: "har-radio-group",
  imports: [HarAlert, HarFlex, HarTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: HAR_RADIO_GROUP, useExisting: forwardRef(() => HarRadioGroup) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarRadioGroup), multi: true },
  ],
  // Kök eleman React'teki dikey Flex'tir
  host: {
    class: "har-flex flex flex-direction-column flex-wrap-nowrap justify-content-flex-start align-items-stretch",
    "[style.gap]": "'var(--space-16)'",
    "[attr.title]": "null",
    "[attr.name]": "null",
  },
  template: `
    @if (title()) {
      <h4 harTitle size="md">{{ title() }}</h4>
    }
    <har-flex
      #items
      [flexWrap]="columns() ? 'wrap' : 'nowrap'"
      [flexDirection]="orientation() === 'horizontal' ? 'row' : 'column'"
      gap="var(--space-12)"
    >
      @if (hasWrongChild()) {
        <har-alert status="danger" [message]="ERROR" />
      } @else {
        <ng-content />
      }
    </har-flex>
    @if (validation()?.text) {
      <div #error class="har-validation-text">{{ validation()?.text }}</div>
    }
  `,
})
export class HarRadioGroup extends HarControlGroup<RadioValue | null> implements IRadioGroup {
  /** Seçili radyonun değeri. */
  readonly value = model<RadioValue | null>();
  readonly name = input<string>();

  protected readonly ALLOWED = ["har-radio", "har-radio-card"];
  protected readonly ERROR = "har-radio-group can only have har-radio or har-radio-card elements as children.";

  // hooks
  private readonly uid = UID.Next("har-radio-group");

  // variables
  /** Ad verilmezse de radyolar tek grup olur; ok tuşları ada göre gezer. */
  readonly controlName = computed(() => this.name() ?? this.uid);

  // methods
  select(value: RadioValue) {
    this.value.set(value);
    this.notify(value);
  }

  writeValue(value: RadioValue | null | undefined) {
    this.value.set(value ?? null);
  }
}
