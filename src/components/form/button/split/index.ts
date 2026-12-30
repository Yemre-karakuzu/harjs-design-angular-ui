import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  viewChild,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-action/styles.css";
import "../../../../assets/css/components/form/button-split/styles.css";
import { HarIcon } from "../../../icons";
import { HarButton } from "../Button";
import { HAR_BUTTON_CONTEXT } from "../context";
import type { IButtonContext } from "../context";
import useMenu from "../action/useMenu";
import { HarPortal } from "../../../../libs/core/application/hooks/HarPortal";

/**
 * İçindeki `<button harButton>` elemanları menüye, geri kalan içerik ana düğmenin etiketine gider.
 * `(click)` yalnızca ana düğmeden gelir; oka tıklamak menüyü açar.
 */
@Component({
  selector: "har-button-split",
  imports: [HarButton, HarIcon, HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_BUTTON_CONTEXT, useExisting: forwardRef(() => HarButtonSplit) }],
  viewProviders: [{ provide: HAR_BUTTON_CONTEXT, useValue: null }],
  host: { class: "har-button-split", "[class.full-width]": "fullWidth()" },
  template: `
    <ng-template #caret><svg harIcon="ChevronDown" [size]="20"></svg></ng-template>

    <button
      harButton
      class="split-main"
      [variant]="variant()"
      [color]="color()"
      [size]="size()"
      [border]="border()"
      [icon]="icon()"
      [upperCase]="upperCase()"
      [loading]="loading()"
      [spinner]="spinner()"
      [disabled]="disabled()"
      [align]="align()"
      [config]="config()"
      (click)="menu.close()"
    ><ng-content /></button>

    <button
      harButton
      class="split-trigger"
      shape="square"
      [variant]="variant()"
      [color]="color()"
      [size]="size()"
      [border]="border()"
      [disabled]="disabled() || loading()"
      [icon]="{ element: caret }"
      aria-haspopup="menu"
      [attr.aria-expanded]="menu.open()"
      [attr.aria-controls]="menu.open() ? menu.menuId : null"
      (click)="handleTriggerClick($event)"
    ></button>

    <div
      *harPortal="menu.open()"
      #list
      class="har-action-buttons"
      role="menu"
      [id]="menu.menuId"
      (keydown)="menu.handleMenuKeyDown($event)"
    ><ng-content select="button[harButton]" /></div>
  `,
})
export class HarButtonSplit implements IButtonContext {
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly size = input<IProps["size"]>();
  readonly border = input<IProps["border"]>();
  readonly icon = input<IProps["icon"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly spinner = input<IProps["spinner"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly align = input<IProps["align"]>();
  readonly config = input<IProps["config"]>();

  // refs
  private readonly _wrapper = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _list = viewChild<ElementRef<HTMLElement>>("list");

  // hooks
  protected readonly menu = useMenu(
    this._list,
    () => this._wrapper,
    () => this._wrapper.querySelector<HTMLButtonElement>(".split-trigger"),
  );

  // variables
  readonly defaults = computed(() => ({
    color: "gray" as const,
    size: this.size(),
    upperCase: this.upperCase(),
  }));

  // methods
  readonly onItemClick = this.menu.handleItemClick;

  protected handleTriggerClick(event: MouseEvent) {
    // Olay köke çıksaydı `(click)` ana işlemi de çalıştırırdı
    event.stopPropagation();
    this.menu.toggle();
  }
}
