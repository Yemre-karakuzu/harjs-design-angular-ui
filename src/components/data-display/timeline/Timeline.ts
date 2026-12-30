import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/timeline/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "ol[harTimeline]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // list-style: none, Safari'de liste rolünü kaldırdığı için rol açıkça verilir
    role: "list",
    "[class]": "_timelineClassName()",
  },
  template: `<ng-content />`,
})
export class HarTimeline {
  readonly variant = input<IProps["variant"]>("filled");
  readonly color = input<IProps["color"]>("primary");
  readonly size = input<IProps["size"]>("md");
  readonly border = input<IProps["border"]>({ radius: "full" });
  readonly config = input<IProps["config"]>();

  // variables
  protected readonly _timelineClassName = computed(() => {
    const _className: string[] = [
      "har-timeline",
      `side-${this.config()?.side ?? "end"}`,
      ...Utils.GetClassName(this.variant(), undefined, undefined, this.border(), this.size()),
    ];
    if (this.config()?.connector?.last) _className.push("has-last-connector");

    return _className.join(" ");
  });
}
