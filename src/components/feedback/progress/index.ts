import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/progress/styles.css";
import { getProgressColor, normalizeProgressValue } from "./helpers";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-progress",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "progressbar",
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "[attr.aria-valuenow]": "rounded()",
    "[class]": "_progressClassName()",
    "[style.--har-progress-value]": "normalized()",
  },
  template: `
    @if (type() === "circle") {
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <linearGradient [id]="uid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--color-text-on-dark)" stop-opacity="0" />
            <stop offset="50%" stop-color="var(--color-text-on-dark)" stop-opacity="0.5" />
            <stop offset="100%" stop-color="var(--color-text-on-dark)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <circle class="bar" cx="18" cy="18" r="16" pathLength="100" />
        <circle class="value" cx="18" cy="18" r="16" pathLength="100" />
        <circle class="shine" cx="18" cy="18" r="16" pathLength="100" [attr.stroke]="'url(#' + uid + ')'" />
      </svg>
      <span class="percent">{{ rounded() }}%</span>
    } @else {
      <div class="bar" [class]="_colorClassName()" aria-hidden="true"></div>
      <div class="value" [class]="_colorClassName()" aria-hidden="true">
        <span class="shine"></span>
        <span>{{ rounded() }}%</span>
      </div>
    }
  `,
})
export class HarProgress {
  readonly value = input.required<number, unknown>({ transform: numberAttribute });
  readonly reverse = input(false, { transform: booleanAttribute });
  readonly isVisibleValue = input(false, { transform: booleanAttribute });
  readonly color = input<IProps["color"]>();
  readonly size = input<IProps["size"]>("md");
  readonly type = input<IProps["type"]>("line");
  readonly config = input<IProps["config"]>();

  // hooks
  protected readonly uid = UID.Next("har-progress-shine");

  // variables
  protected readonly normalized = computed(() => normalizeProgressValue(this.value()));
  protected readonly rounded = computed(() => Math.round(this.normalized()));
  protected readonly _colorClassName = computed(() =>
    Utils.GetClassName(
      undefined,
      undefined,
      getProgressColor(this.value(), this.color(), this.reverse(), this.config()?.autoColor),
      { radius: "full" },
      this.size(),
    ).join(" "),
  );
  protected readonly _progressClassName = computed(() =>
    [
      "har-progress",
      `type-${this.type()}`,
      this.isVisibleValue() ? "is-visible-value" : undefined,
      this.normalized() <= 0 ? "is-idle" : undefined,
      this.normalized() >= 100 ? "is-complete" : undefined,
      this._colorClassName(),
    ]
      .filter(Boolean)
      .join(" "),
  );
}
