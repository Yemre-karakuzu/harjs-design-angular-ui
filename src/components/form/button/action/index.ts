import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  input,
  viewChild,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-action/styles.css";
import { HarIcon } from "../../../icons";
import { HarButton } from "../Button";
import { HAR_BUTTON_CONTEXT } from "../context";
import type { IButtonContext } from "../context";
import useMenu from "./useMenu";
import { HarPortal } from "../../../../libs/core/application/hooks/HarPortal";
import { optionalBoolean } from "../../../../libs/infrastructure/shared/INPUT";

@Component({
  selector: "har-button-action",
  imports: [HarButton, HarIcon, HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_BUTTON_CONTEXT, useExisting: forwardRef(() => HarButtonAction) }],
  // Menü ayarları yalnızca dışarıdan verilen düğmelere geçer, tetikleyiciye değil
  viewProviders: [{ provide: HAR_BUTTON_CONTEXT, useValue: null }],
  // title bir prop'tur; native ipucu olarak görünmesin
  host: { class: "har-button-action", "[attr.title]": "null" },
  template: `
    <ng-template #dots><svg harIcon="DotsThree" [size]="20"></svg></ng-template>

    <div #trigger>
      <button
        harButton
        [variant]="variant()"
        [color]="_color()"
        [icon]="_icon() ?? { element: dots }"
        [shape]="title() ? undefined : 'square'"
        aria-haspopup="menu"
        [attr.aria-expanded]="menu.open()"
        [attr.aria-controls]="menu.open() ? menu.menuId : null"
        (click)="menu.toggle()"
      >{{ title() }}</button>
    </div>

    <div
      *harPortal="menu.open()"
      #list
      class="har-action-buttons"
      role="menu"
      [id]="menu.menuId"
      (keydown)="menu.handleMenuKeyDown($event)"
    ><ng-content /></div>
  `,
})
export class HarButtonAction implements IButtonContext {
  readonly title = input<IProps["title"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly size = input<IProps["size"]>();
  readonly upperCase = input(undefined, { transform: optionalBoolean });
  readonly icon = input<IProps["icon"]>();
  readonly _color = input<IProps["_color"]>("gray");
  readonly _icon = input<IProps["_icon"]>();

  // refs
  private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");
  private readonly _list = viewChild<ElementRef<HTMLElement>>("list");

  // hooks
  protected readonly menu = useMenu(
    this._list,
    () => this._trigger().nativeElement,
    () => this._trigger().nativeElement.querySelector("button"),
  );

  // variables
  readonly defaults = computed(() => ({
    color: this.color(),
    size: this.size(),
    upperCase: this.upperCase(),
    icon: this.icon(),
  }));

  // methods
  readonly onItemClick = this.menu.handleItemClick;
}
