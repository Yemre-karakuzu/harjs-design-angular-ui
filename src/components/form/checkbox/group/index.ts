import { ChangeDetectionStrategy, Component, forwardRef } from "@angular/core";
import { HAR_CONTROL_GROUP, HarControlGroup } from "./HarControlGroup";
import { HarTitle } from "../../../data-display/typography";
import { HarAlert } from "../../../feedback/alert";
import { HarFlex } from "../../../layout/grid-system";

/** Kutuları aynı başlık, ayar ve hata metni altında toplar; değerleri her kutu kendisi tutar. */
@Component({
  selector: "har-checkbox-group",
  imports: [HarAlert, HarFlex, HarTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_CONTROL_GROUP, useExisting: forwardRef(() => HarCheckboxGroup) }],
  // Kök eleman React'teki dikey Flex'tir
  host: {
    class: "har-flex flex flex-direction-column flex-wrap-nowrap justify-content-flex-start align-items-stretch",
    "[style.gap]": "'var(--space-16)'",
    "[attr.title]": "null",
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
export class HarCheckboxGroup extends HarControlGroup<never> {
  protected readonly ALLOWED = ["har-checkbox", "har-checkbox-card"];
  protected readonly ERROR = "har-checkbox-group can only have har-checkbox or har-checkbox-card elements as children.";

  // methods
  writeValue() {
    // Grubun kendi değeri yoktur
  }
}
