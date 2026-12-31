import { ChangeDetectionStrategy, Component, booleanAttribute, input } from "@angular/core";
import type { ILayoutSectionProps } from "./IProps";
import { useLayoutPart } from "./context";
import { cssVars } from "./helpers";

@Component({
  selector: "section[harLayoutSection]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "part.getClass('har-section', fullWidth() && 'full-width')",
    "[style]": "part.getStyle(cssVars({ '--har-layout-section-max-width': maxWidth() }))",
  },
  template: `<ng-content />`,
})
export class HarLayoutSection {
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly maxWidth = input<ILayoutSectionProps["maxWidth"]>();

  // hooks
  protected readonly part = useLayoutPart("section");

  // variables
  protected readonly cssVars = cssVars;
}
