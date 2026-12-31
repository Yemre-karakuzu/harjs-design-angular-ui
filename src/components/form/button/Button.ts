import {
  ChangeDetectionStrategy,
  Component,
  HostAttributeToken,
  Renderer2,
  computed,
  inject,
  input,
  viewChild,
  ElementRef,
} from "@angular/core";
import type { AfterViewChecked } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/form/button/styles.css";
import { HAR_BUTTON_CONTEXT } from "./context";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";
import Utils from "../../../libs/infrastructure/shared/Utils";

/**
 * @example
 * ```html
 * <button harButton variant="outlined" (click)="save()">Kaydet</button>
 * ```
 */
@Component({
  selector: "button[harButton]",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "[class]": "_buttonClassName()",
    "[disabled]": "own().disabled || own().loading",
    "[attr.role]": "role",
    "(click)": "handleClick()",
  },
  template: `
    <ng-template #graphic>
      @if (own().loading) {
        <span class="har-button-spinner">
          @if (CONTENT.IsEmpty(own().spinner)) {
            <span class="har-button-spinner-track"></span>
          } @else {
            <ng-container [ngTemplateOutlet]="CONTENT.Template(own().spinner)" />{{ CONTENT.Text(own().spinner) }}
          }
        </span>
      } @else if (own().icon?.element; as element) {
        <ng-container [ngTemplateOutlet]="CONTENT.Template(element)" />
        @if (CONTENT.IconName(element); as name) {
          <svg [harIcon]="name"></svg>
        }
      }
    </ng-template>

    <span class="text">
      @if (!iconAtEnd()) {
        <ng-container [ngTemplateOutlet]="graphic" />
      }
      @if (!own().shape) {
        <span #label [style.text-transform]="own().upperCase ? 'uppercase' : null"><ng-content /></span>
      }
      @if (iconAtEnd()) {
        <ng-container [ngTemplateOutlet]="graphic" />
      } @else if (!own().loading && own().config?.endIcon; as endIcon) {
        <ng-container [ngTemplateOutlet]="CONTENT.Template(endIcon)" />
        @if (CONTENT.IconName(endIcon); as name) {
          <svg [harIcon]="name"></svg>
        }
      }
    </span>
  `,
})
export class HarButton implements AfterViewChecked {
  /** @default "filled" */
  readonly variant = input<IProps["variant"]>();
  readonly shape = input<IProps["shape"]>();
  /** @default "primary" */
  readonly color = input<IProps["color"]>();
  /** @default { radius: "4" } */
  readonly border = input<IProps["border"]>();
  /** @default "md" */
  readonly size = input<IProps["size"]>();
  readonly position = input<IProps["position"]>();
  readonly align = input<IProps["align"]>();
  readonly fullWidth = input(undefined, { transform: optionalBoolean });
  readonly icon = input<IProps["icon"]>();
  readonly upperCase = input(undefined, { transform: optionalBoolean });
  readonly loading = input(undefined, { transform: optionalBoolean });
  readonly disabled = input(undefined, { transform: optionalBoolean });
  readonly spinner = input<IProps["spinner"]>();
  readonly config = input<IProps["config"]>();

  // refs
  private readonly _button = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly _label = viewChild<ElementRef<HTMLSpanElement>>("label");

  // hooks
  private readonly _renderer = inject(Renderer2);
  private readonly _context = inject(HAR_BUTTON_CONTEXT, { optional: true });
  private readonly _role = inject(new HostAttributeToken("role"), { optional: true });

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly role = this._context?.onItemClick ? "menuitem" : this._role;

  /** Düğmenin kendi değeri, yoksa üstündeki grubun verdiği, o da yoksa varsayılan. */
  protected readonly own = computed(() => {
    const shared = this._context?.defaults() ?? {};

    return {
      // Menü öğesi her zaman sade görünür
      variant: this._context?.onItemClick ? ("borderless" as const) : (this.variant() ?? shared.variant ?? "filled"),
      color: this.color() ?? shared.color ?? "primary",
      border: this.border() ?? shared.border ?? { radius: "4" as const },
      size: this.size() ?? shared.size ?? "md",
      shape: this.shape() ?? shared.shape,
      position: this.position() ?? shared.position,
      align: this.align() ?? shared.align,
      icon: this.icon() ?? shared.icon,
      spinner: this.spinner() ?? shared.spinner,
      config: this.config() ?? shared.config,
      fullWidth: this.fullWidth() ?? shared.fullWidth ?? false,
      upperCase: this.upperCase() ?? shared.upperCase ?? false,
      loading: this.loading() ?? shared.loading ?? false,
      disabled: this.disabled() ?? shared.disabled ?? false,
    };
  });

  protected readonly iconAtEnd = computed(() => !this.own().loading && this.own().icon?.position === "end");

  protected readonly _buttonClassName = computed(() => {
    const { variant, color, border, size, icon, align, shape, position, config, fullWidth, disabled, loading } =
      this.own();
    const _className: string[] = [
      "har-button",
      ...Utils.GetClassName(variant, undefined, color, border, size, loading ? undefined : icon),
    ];

    if (fullWidth) _className.push("full-width");
    if (align) _className.push(`align-${align}`);
    if (shape) _className.push("shape", shape);
    if (position) _className.push(position.type, ...position.inset);
    if (disabled) _className.push("disabled");
    if (loading) _className.push("loading", "icon", "icon-start");
    if (!loading && config?.endIcon) _className.push("has-end-icon");

    return _className.join(" ");
  });

  // methods
  protected handleClick() {
    const addClass = "active";

    this._context?.onItemClick?.();

    // Disabled veya loading durumunda düğme native olarak disabled'dır, click hiç gelmez.
    if (this._button.classList.contains(addClass)) return;

    this._button.classList.add(addClass);
    setTimeout(() => this._button.classList.remove(addClass), 750);
  }

  // effects
  // Etiketin boş olup olmadığı ancak içerik yerleştikten sonra bilinir; boşsa düğme kare ölçü alır
  ngAfterViewChecked() {
    const label = this._label()?.nativeElement;
    const isEmpty = !label || (label.childElementCount === 0 && !label.textContent?.trim());

    if (isEmpty === this._button.classList.contains("no-content")) return;
    if (isEmpty) this._renderer.addClass(this._button, "no-content");
    else this._renderer.removeClass(this._button, "no-content");
  }
}
