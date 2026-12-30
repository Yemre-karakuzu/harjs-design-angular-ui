import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import type IProps from "../IProps";
import { customColor, typographyClassName } from "../className";

@Component({
  selector: "p[harParagraph]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_paragraphClassName()",
    "[style.color]": "customColor(color())",
    "[style.text-transform]": "upperCase() ? 'uppercase' : null",
    "[attr.align]": "null",
  },
  template: `<ng-content />`,
})
export class HarParagraph {
  readonly size = input<IProps["size"]>("md");
  readonly align = input<IProps["align"]>("left");
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly fontWeight = input<IProps["fontWeight"]>();
  readonly color = input<IProps["color"]>();

  // variables
  protected readonly customColor = customColor;
  protected readonly _paragraphClassName = computed(() =>
    typographyClassName("har-typography-paragraph", {
      align: this.align(),
      size: this.size(),
      fontWeight: this.fontWeight(),
      color: this.color(),
    }),
  );
}
