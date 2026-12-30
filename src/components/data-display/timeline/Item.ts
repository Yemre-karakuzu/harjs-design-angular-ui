import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ITimelineItemProps } from "./IProps";
import { HarTimeline } from "./Timeline";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "li[harTimelineItem]",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_itemClassName()", "[attr.title]": "null" },
  template: `
    @if (!CONTENT.IsEmpty(opposite())) {
      <div class="opposite"><ng-container [ngTemplateOutlet]="CONTENT.Template(opposite())" />{{ CONTENT.Text(opposite()) }}</div>
    }
    <div class="axis">
      <div class="indicator" [class.is-dot]="isDot()" [attr.aria-hidden]="isDot() || null">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(indicator())" />
        @if (CONTENT.IconName(indicator()); as name) {
          <svg [harIcon]="name"></svg>
        } @else {
          {{ CONTENT.Text(indicator()) }}
        }
      </div>
      <span class="connector" [class]="connectorType()" aria-hidden="true"></span>
    </div>
    <div class="content">
      @if (!CONTENT.IsEmpty(title())) {
        <div class="title"><ng-container [ngTemplateOutlet]="CONTENT.Template(title())" />{{ CONTENT.Text(title()) }}</div>
      }
      @if (!CONTENT.IsEmpty(description())) {
        <div class="description"><ng-container [ngTemplateOutlet]="CONTENT.Template(description())" />{{ CONTENT.Text(description()) }}</div>
      }
      <ng-content />
    </div>
  `,
})
export class HarTimelineItem {
  readonly title = input<ITimelineItemProps["title"]>();
  readonly description = input<ITimelineItemProps["description"]>();
  readonly opposite = input<ITimelineItemProps["opposite"]>();
  readonly indicator = input<ITimelineItemProps["indicator"]>();
  readonly color = input<ITimelineItemProps["color"]>();
  readonly config = input<ITimelineItemProps["config"]>();

  // hooks
  private readonly timeline = inject(HarTimeline, { optional: true });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly isDot = computed(() => CONTENT.IsEmpty(this.indicator()));
  protected readonly connectorType = computed(
    () => this.config()?.connector?.type ?? this.timeline?.config()?.connector?.type ?? "solid",
  );
  protected readonly _itemClassName = computed(() => {
    const side = this.config()?.side;
    return [
      "item",
      ...(side ? [`side-${side}`] : []),
      ...Utils.GetClassName(undefined, undefined, this.color() ?? this.timeline?.color() ?? "primary"),
    ].join(" ");
  });
}
