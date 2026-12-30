import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/badge/styles.css";
import { DEFAULT_OVERFLOW_COUNT, formatBadgeCount, shouldShowBadgeCount } from "./helpers";
import { HarBadgeRibbon } from "./Ribbon";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import Utils from "../../../libs/infrastructure/shared/Utils";

/**
 * İçerik verilirse onun köşesine işaret koyar, verilmezse tek başına durur. Tıklanabilir rozet `<button harBadge>` ile yazılır.
 *
 * @example
 * ```html
 * <har-badge [count]="5"><har-avatar name="Ada" /></har-badge>
 * <button harBadge text="Filtre" (click)="open()"></button>
 * ```
 */
@Component({
  selector: "har-badge, button[harBadge]",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_hostClassName()",
    "[attr.type]": "interactive ? 'button' : null",
    "[attr.disabled]": "interactive && disabled() ? '' : null",
    "[attr.aria-disabled]": "!interactive && kind() !== 'host' && kind() !== 'mark' && disabled() ? true : null",
  },
  template: `
    <ng-template #mark>
      @if (dot() || kind() === "status" && !showCount()) {
        <span class="har-badge-dot"></span>
      } @else {
        <span class="har-badge-count">{{ markLabel() }}</span>
      }
    </ng-template>

    <ng-content><ng-container #empty /></ng-content>

    @switch (kind()) {
      @case ("host") {
        @if (dot() || showCount()) {
          <span [class]="_markClassName()" [style.transform]="transform()" [attr.aria-hidden]="dot() || null">
            <ng-container [ngTemplateOutlet]="mark" />
          </span>
        }
      }
      @case ("mark") {
        <ng-container [ngTemplateOutlet]="mark" />
      }
      @case ("status") {
        <span [class]="_markClassName()" [attr.aria-hidden]="dot() || !showCount() || null">
          <ng-container [ngTemplateOutlet]="mark" />
        </span>
        @if (text()) {
          <span class="label" [style.text-transform]="textTransform()">{{ text() }}</span>
        }
      }
      @default {
        @if (icon()?.element && iconPosition() === "start") {
          <ng-container [ngTemplateOutlet]="graphic" />
        }
        @if (text()) {
          <span class="label" [style.text-transform]="textTransform()">{{ text() }}</span>
        }
        @if (icon()?.element && iconPosition() === "end") {
          <ng-container [ngTemplateOutlet]="graphic" />
        }
      }
    }

    <ng-template #graphic>
      <span class="icon">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(icon()?.element)" />
        @if (CONTENT.IconName(icon()?.element); as name) {
          <svg [harIcon]="name"></svg>
        } @else {
          {{ CONTENT.Text(icon()?.element) }}
        }
      </span>
    </ng-template>
  `,
})
export class HarBadge {
  readonly variant = input<IProps["variant"]>();
  readonly status = input<IProps["status"]>();
  readonly color = input<IProps["color"]>();
  readonly size = input<IProps["size"]>("md");
  readonly border = input<IProps["border"]>({ radius: "full" });
  readonly text = input<IProps["text"]>();
  readonly count = input<IProps["count"]>();
  readonly dot = input(false, { transform: booleanAttribute });
  readonly icon = input<IProps["icon"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();

  // refs
  // Yalnız içerik verilmediğinde çizilir; rozetin tek başına durduğunu gösterir
  private readonly _empty = viewChild("empty");

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly interactive =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName.toUpperCase() === "BUTTON";
  protected readonly iconPosition = computed(() => this.icon()?.position ?? "start");
  protected readonly showCount = computed(() => shouldShowBadgeCount(this.count(), this.config()?.showZero));
  protected readonly markLabel = computed(() =>
    this.showCount()
      ? formatBadgeCount(this.count()!, this.config()?.overflowCount ?? DEFAULT_OVERFLOW_COUNT)
      : undefined,
  );
  protected readonly textTransform = computed(() => (this.upperCase() ? "uppercase" : null));
  protected readonly transform = computed(() => {
    const offset = this.config()?.offset;
    return offset ? `translate(50%, -50%) translate(${offset[0]}px, ${offset[1]}px)` : null;
  });

  /** `host` içeriğin köşesinde, `mark` yalnız sayı, `status` nokta ve etiket, `token` etiket rozeti. */
  protected readonly kind = computed(() => {
    if (!this._empty()) return "host";
    if (this.icon()?.element || !(this.dot() || this.showCount() || this.text() || this.status())) return "token";
    return this.showCount() && !this.text() && !this.dot() ? "mark" : "status";
  });

  // color verilirse palet rengi, yoksa durum tonu sınıf olarak eklenir
  private readonly statusTone = computed(() => (this.color() ? undefined : (this.status() ?? "secondary")));
  private readonly pulse = computed(() => !this.color() && this.status() === "information");

  protected readonly _markClassName = computed(() => {
    const isStatus = this.kind() === "status";
    const tone = isStatus ? this.statusTone() : this.color() ? undefined : (this.status() ?? "danger");
    const _className: string[] = [
      "har-badge",
      ...Utils.GetClassName("filled", tone, this.color(), this.border(), this.size()),
    ];
    if (this.kind() === "host") _className.push("overlay");
    if (this.dot() || (!this.showCount() && !this.icon()?.element)) _className.push("dot");
    if (this.disabled()) _className.push("disabled");
    if (this.pulse()) _className.push("pulse");

    return _className.join(" ");
  });

  protected readonly _hostClassName = computed(() => {
    const disabled = this.disabled() ? ["disabled"] : [];

    switch (this.kind()) {
      case "host":
        return ["har-badge-host", ...disabled].join(" ");
      case "mark":
        return this._markClassName();
      case "status":
        return [
          "har-badge-status",
          ...Utils.GetClassName(undefined, this.statusTone(), undefined, undefined, this.size()),
          ...disabled,
          ...(this.pulse() ? ["pulse"] : []),
        ].join(" ");
      default: {
        const _className: string[] = [
          "har-badge",
          "token",
          ...Utils.GetClassName(
            this.variant() ?? "surface",
            this.statusTone(),
            undefined,
            this.border(),
            this.size(),
          ),
          ...disabled,
        ];
        if (this.icon()?.element) _className.push(`icon-${this.iconPosition()}`);
        if (this.icon()?.element && !this.text()) _className.push("icon-only");
        if (this.interactive) _className.push("interactive");

        return _className.join(" ");
      }
    }
  });
}

/** Rozet ve kurdelesi tek satırda: `imports: [HAR_BADGE]`. */
const HAR_BADGE = [HarBadge, HarBadgeRibbon] as const;

export { HAR_BADGE, HarBadgeRibbon };
