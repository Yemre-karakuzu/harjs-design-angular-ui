import { ChangeDetectionStrategy, Component } from "@angular/core";
import { useLayoutPart } from "./context";

@Component({
  selector: "footer[harLayoutFooter]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "part.getClass('har-footer')", "[style]": "part.getStyle()" },
  template: `<ng-content />`,
})
export class HarLayoutFooter {
  // hooks
  protected readonly part = useLayoutPart("footer");
}
