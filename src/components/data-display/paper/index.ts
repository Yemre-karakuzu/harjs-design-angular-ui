import { ChangeDetectionStrategy, Component, computed, input, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { PAPER_ELEVATIONS } from "./IProps";
import type IProps from "./IProps";
import type { PaperElevation } from "./IProps";
import "../../../assets/css/components/data-display/paper/styles.css";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";

const isElevation = (value: unknown): value is PaperElevation =>
  (PAPER_ELEVATIONS as readonly unknown[]).includes(value);

@Component({
  selector: "section[harPaper]",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "'har-paper elevation-' + level()",
    "[attr.aria-labelledby]": "title() ? uid : null",
    "[attr.title]": "null",
  },
  template: `
    @if (title() || !CONTENT.IsEmpty(action())) {
      <header class="header">
        @if (title()) {
          <h3 [id]="uid">{{ title() }}</h3>
        }
        @if (!CONTENT.IsEmpty(action())) {
          <div class="actions"><ng-container [ngTemplateOutlet]="CONTENT.Template(action())" />{{ CONTENT.Text(action()) }}</div>
        }
      </header>
    }
    <div class="content" [style.display]="_empty() ? 'none' : null">
      <ng-content><ng-container #empty /></ng-content>
    </div>
  `,
})
export class HarPaper {
  readonly title = input<IProps["title"]>();
  readonly action = input<IProps["action"]>();
  readonly elevation = input<IProps["elevation"]>(1);

  // refs
  // Yalnız içerik verilmediğinde çizilir
  protected readonly _empty = viewChild("empty");

  // hooks
  protected readonly uid = UID.Next("har-paper");

  // variables
  protected readonly CONTENT = CONTENT;
  // Desteklenmeyen elevation gelirse 1'e düş.
  protected readonly level = computed(() => {
    const elevation = this.elevation();
    return isElevation(elevation) ? elevation : 1;
  });
}
