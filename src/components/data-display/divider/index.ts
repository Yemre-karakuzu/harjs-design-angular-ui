import { ChangeDetectionStrategy, Component, computed, input, viewChild } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/divider/styles.css";
import STYLE from "../../../libs/infrastructure/shared/STYLE";

@Component({
  selector: "har-divider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "separator",
    "[attr.aria-orientation]": "orientation()",
    "[class]": "_dividerClassName()",
    "[style.margin]": "margin()",
    "[attr.align]": "null",
  },
  template: `
    <span class="line" aria-hidden="true"></span>
    <span class="label" [style.display]="labeled() ? null : 'none'"><ng-content><ng-container #empty /></ng-content></span>
    @if (labeled()) {
      <span class="line" aria-hidden="true"></span>
    }
  `,
})
export class HarDivider {
  readonly orientation = input<IProps["orientation"]>("horizontal");
  readonly variant = input<IProps["variant"]>("solid");
  readonly align = input<IProps["align"]>("center");
  readonly color = input<IProps["color"]>("gray");
  readonly config = input<IProps["config"]>();

  // refs
  // Yalnız etiket verilmediğinde çizilir
  private readonly _empty = viewChild("empty");

  // variables
  protected readonly labeled = computed(() => !this._empty());
  protected readonly margin = computed(() => STYLE.ToLength(this.config()?.margin));
  protected readonly _dividerClassName = computed(() =>
    [
      "har-divider",
      this.color(),
      `is-${this.orientation()}`,
      `is-${this.variant()}`,
      ...(this.labeled() ? [`align-${this.align()}`, "has-label"] : []),
    ].join(" "),
  );
}
