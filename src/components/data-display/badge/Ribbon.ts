import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import type { IRibbonProps } from "./IProps";
import "../../../assets/css/components/data-display/badge/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-badge-ribbon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_ribbonClassName()" },
  template: `
    <ng-content />
    <span class="har-badge-ribbon">{{ text() }}</span>
  `,
})
export class HarBadgeRibbon {
  readonly text = input.required<IRibbonProps["text"]>();
  readonly status = input<IRibbonProps["status"]>("danger");
  readonly color = input<IRibbonProps["color"]>();
  readonly placement = input<IRibbonProps["placement"]>("end");
  readonly disabled = input(false, { transform: booleanAttribute });

  // variables
  protected readonly _ribbonClassName = computed(() => {
    const _className: string[] = [
      "har-badge-ribbon-host",
      `placement-${this.placement()}`,
      ...Utils.GetClassName(undefined, this.color() ? undefined : this.status(), this.color()),
    ];
    if (this.disabled()) _className.push("disabled");

    return _className.join(" ");
  });
}
