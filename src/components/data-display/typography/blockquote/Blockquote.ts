import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type IProps from "../IProps";
import { customColor, typographyClassName } from "../className";

@Component({
  selector: "blockquote[harBlockquote]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_blockquoteClassName()",
    "[style.border-left-color]": "customColor(color())",
    // cite burada görünen kaynak metnidir; native nitelik ise adres bekler
    "[attr.cite]": "null",
  },
  template: `
    <ng-content />
    @if (cite()) {
      <footer class="cite">{{ cite() }}</footer>
    }
  `,
})
export class HarBlockquote {
  readonly color = input<IProps["color"]>("gray");
  readonly align = input<IProps["align"]>("left");
  readonly size = input<IProps["size"]>("md");
  readonly fontWeight = input<IProps["fontWeight"]>();
  readonly cite = input<string>();

  // variables
  protected readonly customColor = customColor;
  protected readonly _blockquoteClassName = computed(() =>
    typographyClassName("har-typography-blockquote", {
      align: this.align(),
      size: this.size(),
      fontWeight: this.fontWeight(),
      color: this.color(),
    }),
  );
}
