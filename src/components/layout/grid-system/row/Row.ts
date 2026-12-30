import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
  selector: "har-row",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-row row" },
  template: `<ng-content />`,
})
export class HarRow {}
