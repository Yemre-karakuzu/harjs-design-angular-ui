import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input } from "@angular/core";
import type IProps from "../IProps";
import { customColor, typographyClassName } from "../className";
import type { Sizes } from "../../../../libs/infrastructure/types";

const TAG_SIZE: Record<string, Sizes> = { h1: "2xl", h2: "xl", h3: "lg", h4: "md", h5: "sm", h6: "xs" };

/**
 * Başlık seviyesini etiket belirler, `size` verilmezse etiketin ölçüsü kullanılır.
 *
 * @example
 * ```html
 * <h2 harTitle>Siparişler</h2>
 * ```
 */
@Component({
  selector: "h1[harTitle], h2[harTitle], h3[harTitle], h4[harTitle], h5[harTitle], h6[harTitle]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_titleClassName()",
    "[style.color]": "customColor(color())",
    "[style.text-transform]": "upperCase() ? 'uppercase' : null",
    "[attr.align]": "null",
  },
  template: `<ng-content />`,
})
export class HarTitle {
  readonly size = input<IProps["size"]>();
  readonly align = input<IProps["align"]>("left");
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly fontWeight = input<IProps["fontWeight"]>();
  readonly color = input<IProps["color"]>();

  // refs
  private readonly _tag = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName.toLowerCase();

  // variables
  protected readonly customColor = customColor;
  protected readonly _titleClassName = computed(() =>
    typographyClassName("har-typography-title", {
      align: this.align(),
      size: this.size() ?? TAG_SIZE[this._tag],
      fontWeight: this.fontWeight(),
      color: this.color(),
    }),
  );
}
