import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/skeleton/styles.css";
import STYLE from "../../../libs/infrastructure/shared/STYLE";

@Component({
  selector: "har-skeleton",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "aria-hidden": "true",
    "[class]": "'har-skeleton ' + shape()",
    "[style.width]": "ToLength(width())",
    // Circle kare oranını korur.
    "[style.height]": "ToLength(height() ?? (shape() === 'circle' ? width() : undefined))",
  },
  template: ``,
})
export class HarSkeleton {
  readonly shape = input<IProps["shape"]>("line");
  readonly width = input<IProps["width"]>();
  readonly height = input<IProps["height"]>();

  // variables
  protected readonly ToLength = STYLE.ToLength;
}
