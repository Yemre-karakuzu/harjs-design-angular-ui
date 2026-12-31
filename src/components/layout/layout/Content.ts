import { ChangeDetectionStrategy, Component } from "@angular/core";
import { useLayoutPart } from "./context";

@Component({
  selector: "main[harLayoutContent]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "part.getClass('har-content')", "[style]": "part.getStyle()" },
  template: `<ng-content />`,
})
export class HarLayoutContent {
  // hooks
  protected readonly part = useLayoutPart("content");
}
