import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { AlertMessage } from "./IProps";
import "../../../assets/css/components/feedback/alert/styles.css";
import { splitEmphasis } from "./helpers";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { Icons } from "../../../libs/infrastructure/types";

const STATUS_ICON: Record<string, Icons> = {
  information: "Info",
  success: "CheckCircle",
  warning: "ExclamationCircle",
  danger: "XCircle",
};

@Component({
  selector: "har-alert",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_alertClassName()",
    "[attr.role]": "status() === 'danger' || status() === 'warning' ? 'alert' : 'status'",
  },
  template: `
    <ng-template #mark>
      <span class="icon" aria-hidden="true">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(icon()?.element)" />
        @if (iconName(); as name) {
          <svg [harIcon]="name" [size]="20"></svg>
        }
      </span>
    </ng-template>

    <ng-template #text let-value>
      @for (part of split(value); track $index) {
        @if (part.emphasized) {<span class="har-alert-tag">{{ part.text }}</span>} @else {{{ part.text }}}
      }
    </ng-template>

    <ng-template #list let-items let-nested="nested">
      <ul>
        @for (item of items; track $index) {
          @if (isList(item)) {
            <li class="group">
              <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: item, nested: true }" />
            </li>
          } @else {
            <li class="message" [class.nested]="nested">
              <ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item }" />
            </li>
          }
        }
      </ul>
    </ng-template>

    @if (iconPosition() === "start") {
      <ng-container [ngTemplateOutlet]="mark" />
    }
    <div class="body">
      @if (heading()) {
        <span class="heading">{{ heading() }}</span>
      }
      @if (isList(message())) {
        <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: message(), nested: false }" />
      } @else if (message()) {
        <p><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: message() }" /></p>
      } @else {
        <ng-content />
      }
    </div>
    @if (iconPosition() === "end") {
      <ng-container [ngTemplateOutlet]="mark" />
    }
  `,
})
export class HarAlert {
  readonly heading = input<IProps["heading"]>();
  readonly message = input<IProps["message"]>();
  readonly variant = input<IProps["variant"]>("surface");
  readonly status = input<IProps["status"]>("information");
  readonly border = input<IProps["border"]>({ radius: "8" });
  readonly emphasize = input<IProps["emphasize"]>();
  readonly icon = input<IProps["icon"]>();
  readonly config = input<IProps["config"]>();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly iconPosition = computed(() => this.icon()?.position ?? "start");
  protected readonly iconName = computed(() =>
    this.icon() ? CONTENT.IconName(this.icon()?.element) : (STATUS_ICON[this.status() ?? "information"] ?? "Info"),
  );
  private readonly bar = computed(() => {
    const bar = this.config()?.bar;
    if (!bar) return null;
    return bar === true ? { side: "start", size: "3" } : { side: bar.side ?? "start", size: bar.size ?? "3" };
  });

  protected readonly _alertClassName = computed(() => {
    const bar = this.bar();
    const _className: string[] = [
      "har-alert",
      `icon-${this.iconPosition()}`,
      ...Utils.GetClassName(this.variant(), this.status(), undefined, this.border()),
    ];
    if (bar) _className.push("has-bar", `has-bar-${bar.side}`, `bar-size-${bar.size}`);

    return _className.join(" ");
  });

  // methods
  protected isList = (value: AlertMessage | undefined): value is AlertMessage[] => Array.isArray(value);
  protected split = (value: string) => splitEmphasis(value, this.emphasize());
}
