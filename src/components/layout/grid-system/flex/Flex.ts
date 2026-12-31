import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import type { AlignContent, AlignItems, FlexDirection, FlexWrap, JustifyContent, Length } from "../types";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";

@Component({
  selector: "har-flex",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_flexClassName()",
    "[style]": "_style()",
  },
  template: `<ng-content />`,
})
export class HarFlex {
  readonly flexDirection = input<FlexDirection>("row");
  readonly flexWrap = input<FlexWrap>("nowrap");
  readonly justifyContent = input<JustifyContent>("flex-start");
  readonly alignItems = input<AlignItems>("stretch");
  readonly alignContent = input<AlignContent>();
  readonly alignSelf = input<AlignItems>();
  readonly flex = input<string | number>();
  readonly flexGrow = input<string | number>();
  readonly flexShrink = input<string | number>();
  readonly flexBasis = input<Length>();
  readonly gap = input<Length>();
  readonly rowGap = input<Length>();
  readonly columnGap = input<Length>();
  readonly width = input<Length>();
  readonly height = input<Length>();
  readonly inline = input(false, { transform: booleanAttribute });

  // variables
  protected readonly _style = computed(() =>
    STYLE.Compact({
      flex: this.flex(),
      "flex-grow": this.flexGrow(),
      "flex-shrink": this.flexShrink(),
      "flex-basis": STYLE.ToLength(this.flexBasis()),
      gap: STYLE.ToGap(this.gap(), this.rowGap(), this.columnGap()),
      width: STYLE.ToLength(this.width()),
      height: STYLE.ToLength(this.height()),
    }),
  );
  protected readonly _flexClassName = computed(() =>
    [
      "har-flex",
      this.inline() ? "inline-flex" : "flex",
      this.flexDirection() ? `flex-direction-${this.flexDirection()}` : undefined,
      this.flexWrap() ? `flex-wrap-${this.flexWrap()}` : undefined,
      this.justifyContent() ? `justify-content-${this.justifyContent()}` : undefined,
      this.alignItems() ? `align-items-${this.alignItems()}` : undefined,
      this.alignContent() ? `align-content-${this.alignContent()}` : undefined,
      this.alignSelf() ? `align-self-${this.alignSelf()}` : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );
}
