import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { BreadcrumbItem } from "./IProps";
import "../../../assets/css/components/navigation/breadcrumb/styles.css";
import { getTrail, toEntry } from "./helpers";
import { HarBreadcrumbMenu } from "./Menu";
import { HarButton } from "../../form/button";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IBreadcrumbLocale from "../../../libs/core/application/locales/breadcrumb/IBreadcrumbLocale";
import BreadcrumbEN from "../../../libs/core/application/locales/breadcrumb/en";
import BreadcrumbTR from "../../../libs/core/application/locales/breadcrumb/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

/**
 * @example
 * ```html
 * <nav harBreadcrumb [items]="[{ label: 'Ana sayfa', href: '/' }, { label: 'Siparişler' }]"></nav>
 * ```
 */
@Component({
  selector: "nav[harBreadcrumb]",
  imports: [HarBreadcrumbMenu, HarButton, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Öğe yoksa React'teki gibi hiçbir şey görünmez
  host: {
    class: "har-breadcrumb",
    "[attr.aria-label]": "t('Breadcrumb.Label')",
    "[attr.hidden]": "items().length === 0 ? '' : null",
  },
  template: `
    <ng-template #text let-label
      ><ng-container [ngTemplateOutlet]="CONTENT.Template(label)" />{{ CONTENT.Text(label) }}</ng-template
    >

    <ng-template #crumb let-item let-current="current" let-role="role" let-activate="activate">
      @if (current) {
        <span class="current"
          ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item.label }"
        /></span>
      } @else if (!item.disabled && item.href) {
        <a class="link" [href]="item.href" [attr.role]="role" (click)="handleClick($event, item, activate)"
          ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item.label }"
        /></a>
      } @else if (!item.disabled && item.onClick) {
        @if (role) {
          <button
            harButton
            variant="borderless"
            color="gray"
            size="xs"
            fullWidth
            role="menuitem"
            (click)="handleClick($event, item, activate)"
            ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item.label }"
          /></button>
        } @else {
          <button harButton variant="borderless" color="gray" size="xs" (click)="handleClick($event, item, activate)"
            ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item.label }"
          /></button>
        }
      } @else {
        <span class="label" [attr.role]="role" [attr.aria-disabled]="item.disabled || null"
          ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: item.label }"
        /></span>
      }
    </ng-template>

    <ng-template #divider>
      <span class="separator" aria-hidden="true"
        ><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: separator() }"
      /></span>
    </ng-template>

    <ng-template #step let-entry let-isFirst="isFirst">
      @let item = entry.item;
      <li
        class="item"
        [class.is-current]="item === current()"
        [class.is-disabled]="item.disabled"
        [class.has-menu]="item !== current() && !!item.menu?.length"
        [attr.aria-current]="item === current() ? 'page' : null"
      >
        @if (!isFirst) {
          <ng-container [ngTemplateOutlet]="divider" />
        }
        <span class="crumb">
          <ng-container
            [ngTemplateOutlet]="crumb"
            [ngTemplateOutletContext]="{ $implicit: item, current: item === current() }"
          />
          @if (item !== current() && item.menu?.length) {
            <span
              harBreadcrumbMenu
              caretOnly
              [label]="t('Breadcrumb.RelatedPages')"
              [items]="toEntries(item.menu)"
              [crumb]="crumb"
            ></span>
          }
        </span>
      </li>
    </ng-template>

    <ol>
      @for (entry of trail().head; track entry.key; let isFirst = $first) {
        <ng-container [ngTemplateOutlet]="step" [ngTemplateOutletContext]="{ $implicit: entry, isFirst }" />
      }
      @if (trail().hidden.length > 0) {
        <li class="item is-overflow">
          <ng-container [ngTemplateOutlet]="divider" />
          <span harBreadcrumbMenu [label]="t('Breadcrumb.HiddenPages')" [items]="trail().hidden" [crumb]="crumb"></span>
        </li>
      }
      @for (entry of trail().tail; track entry.key) {
        <ng-container [ngTemplateOutlet]="step" [ngTemplateOutletContext]="{ $implicit: entry, isFirst: false }" />
      }
    </ol>
  `,
})
export class HarBreadcrumb {
  readonly items = input.required<IProps["items"]>();
  readonly separator = input<IProps["separator"]>("/");
  readonly maxItems = input<IProps["maxItems"]>();
  readonly config = input<IProps["config"]>();

  // hooks
  protected readonly t = useTranslation<IBreadcrumbLocale>(() => this.config()?.locale, {
    tr: BreadcrumbTR,
    en: BreadcrumbEN,
  }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly current = computed(() => this.items().at(-1));
  protected readonly trail = computed(() => getTrail(this.items(), this.maxItems()));

  // methods
  protected toEntries(items: BreadcrumbItem[]) {
    return items.map(toEntry);
  }

  protected handleClick(event: MouseEvent, item: BreadcrumbItem, activate?: () => void) {
    item.onClick?.(event);
    activate?.();
  }
}
