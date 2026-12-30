import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/card/styles.css";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-card",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_cardClassName()",
    "[style.min-height]": "imagePosition() === 'overlay' ? ToLength(image()?.height) : null",
    "[attr.title]": "null",
  },
  template: `
    @if (image(); as image) {
      <div
        class="image"
        [style.height]="imagePosition() !== 'overlay' ? ToLength(image.height) : null"
        [style.width]="isSide() ? ToLength(image.width) : null"
      >
        <img [src]="image.src" [alt]="image.alt ?? ''" [style.object-fit]="image.fit ?? 'cover'" loading="lazy" />
      </div>
    }
    @if (title()) {
      <div class="title">
        <h4>{{ title() }}</h4>
        @if (!CONTENT.IsEmpty(actions())) {
          <div class="actions"><ng-container [ngTemplateOutlet]="CONTENT.Template(actions())" />{{ CONTENT.Text(actions()) }}</div>
        }
      </div>
    }
    <div class="content"><ng-content /></div>
  `,
})
export class HarCard {
  readonly title = input<IProps["title"]>();
  readonly actions = input<IProps["actions"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly status = input<IProps["status"]>();
  readonly border = input<IProps["border"]>({ radius: "12" });
  readonly image = input<IProps["image"]>();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly ToLength = STYLE.ToLength;
  protected readonly imagePosition = computed(() => this.image()?.position ?? "top");
  protected readonly isSide = computed(() => this.imagePosition() === "start" || this.imagePosition() === "end");
  protected readonly _cardClassName = computed(() => {
    const color = this.color();
    const status = this.status();
    const _className: string[] = [
      "har-card",
      ...Utils.GetClassName(this.variant(), undefined, undefined, this.border()),
    ];
    if (color) _className.push(color);
    // Durum sınıfı, aynı adı taşıyan renk sınıfıyla (primary) çakışmasın diye önekle eklenir
    if (status) _className.push(`status-${status}`);
    if (this.image()) _className.push(`image-${this.imagePosition()}`);

    return _className.join(" ");
  });
}
