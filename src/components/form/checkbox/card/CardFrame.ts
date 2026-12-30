import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/checkbox-card/styles.css";
import { getCardLook } from "./helpers";
import { HarParagraph, HarTitle } from "../../../data-display/typography";
import { HarIcon } from "../../../icons";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";
import Utils from "../../../../libs/infrastructure/shared/Utils";

/** Kutu ve radyo kartlarının ortak yüzeyi; kontrolün kendisi içerik olarak gelir. */
@Component({
  selector: "div[harCardFrame]",
  imports: [HarIcon, HarParagraph, HarTitle, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_cardClassName()",
    "[attr.aria-checked]": "checked()",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.tabindex]": "disabled() ? -1 : 0",
    "(click)": "handleToggle()",
    "(keydown)": "handleKeyDown($event)",
  },
  template: `
    <div class="content" [class]="orientation()">
      @if (icon()) {
        <span class="icon">
          <ng-container [ngTemplateOutlet]="CONTENT.Template(icon())" />
          @if (CONTENT.IconName(icon()); as name) {
            <svg [harIcon]="name"></svg>
          } @else {
            {{ CONTENT.Text(icon()) }}
          }
        </span>
      }
      @if (heading()) {
        <h4 harTitle size="md" fontWeight="600">{{ heading() }}</h4>
      }
      @if (description()) {
        <p harParagraph size="xs">{{ description() }}</p>
      }
    </div>
    <ng-content />
  `,
})
export class HarCardFrame {
  readonly checked = input.required<boolean>();
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly variant = input<IProps["variant"]>();
  readonly color = input<IProps["color"]>();
  readonly border = input<IProps["border"]>();
  readonly heading = input<IProps["title"]>();
  readonly description = input<IProps["description"]>();
  readonly icon = input<IProps["icon"]>();
  readonly orientation = input<IProps["orientation"]>("vertical");
  readonly toggled = output<void>();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly _cardClassName = computed(() => {
    const look = getCardLook({
      variant: this.variant(),
      color: this.color(),
      disabled: this.disabled(),
      invalid: this.invalid(),
    });
    return [
      "har-checkbox-card",
      this.checked() ? "checked" : "unchecked",
      ...Utils.GetClassName(look.variant, undefined, look.color, this.border()),
      this.disabled() ? "disabled" : undefined,
      this.icon() ? "has-icon" : undefined,
    ]
      .filter(Boolean)
      .join(" ");
  });

  // methods
  protected handleToggle() {
    if (!this.disabled()) this.toggled.emit();
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    this.handleToggle();
  }
}
