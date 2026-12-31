import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/spinner/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-spinner",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_spinnerClassName()",
    "[attr.role]": "decorative() ? null : 'status'",
    "[attr.aria-live]": "decorative() ? null : 'polite'",
    "[attr.aria-busy]": "decorative() ? null : true",
    "[attr.aria-hidden]": "decorative() || null",
  },
  template: `
    @if (!decorative()) {
      <span class="label">{{ label() }}</span>
    }
    <span class="track" aria-hidden="true"></span>
  `,
})
export class HarSpinner {
  readonly size = input<IProps["size"]>("md");
  readonly status = input<IProps["status"]>("primary");
  readonly label = input<IProps["label"]>("Loading");

  // variables
  protected readonly decorative = computed(() => this.label() === "");
  protected readonly _spinnerClassName = computed(() =>
    ["har-spinner", ...Utils.GetClassName(undefined, this.status(), undefined, undefined, this.size())].join(" "),
  );
}
