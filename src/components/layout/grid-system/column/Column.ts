import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "./IProps";

const BREAKPOINTS = ["xl", "lg", "md", "sm", "xs"] as const;

@Component({
  selector: "har-column",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_columnClassName()" },
  template: `<ng-content />`,
})
export class HarColumn {
  readonly size = input<IProps["size"]>();
  readonly align = input<IProps["align"]>();

  // variables
  protected readonly _columnClassName = computed(() => {
    const size = this.size();
    const align = this.align();
    const _className: string[] = ["har-col"];

    if (typeof size === "object") {
      Object.entries(size).forEach(([key, value]) => {
        if (value != null) _className.push(`col-${key}-${value}`);
      });
    } else if (typeof size === "number") {
      BREAKPOINTS.forEach((breakpoint) => _className.push(`col-${breakpoint}-${size}`));
    } else {
      _className.push("col");
    }
    if (align) _className.push(align);

    return _className.join(" ");
  });
}
