import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "../IProps";
import { customColor, typographyClassName } from "../className";

@Component({
  selector: "kbd[harKbd]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_kbdClassName()",
    "[style.border-color]": "customColor(color())",
  },
  template: `<ng-content />`,
})
export class HarKbd {
  readonly color = input<IProps["color"]>("gray");
  readonly size = input<IProps["size"]>("md");
  readonly fontWeight = input<IProps["fontWeight"]>();

  // variables
  protected readonly customColor = customColor;
  protected readonly _kbdClassName = computed(() =>
    typographyClassName("har-typography-kbd", {
      size: this.size(),
      fontWeight: this.fontWeight(),
      color: this.color(),
    }),
  );
}
