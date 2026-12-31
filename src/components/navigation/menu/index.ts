import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/navigation/menu/styles.css";
import { findMenuPath, menuKey } from "./helpers";
import { readMenuLocked, readSelectedMenuKey, writeSessionItem } from "./storage";
import { HarIcon } from "../../icons";
import { useLayoutSider } from "../../layout/layout/context";
import type { NavigationMenuProps } from "../../../libs/infrastructure/types";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { DispatchEvent, SessionStorage } from "../../../libs/infrastructure/shared/Enums";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import UID from "../../../libs/infrastructure/shared/UID";

const getVisibleButtons = (nav: HTMLElement) =>
  [...nav.querySelectorAll<HTMLButtonElement>("button.item-render")].filter((button) => button.tabIndex !== -1);

/**
 * @example
 * ```html
 * <nav harMenu [data]="[{ key: 'home', render: 'Ana sayfa', icon: 'Check' }]"></nav>
 * ```
 */
@Component({
  selector: "nav[harMenu]",
  imports: [HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "'har-menu ' + variant()", "[style]": "_menuStyle()" },
  template: `
    <ng-template #symbol let-item>
      <span class="icon"
        >@if (CONTENT.IconName(item.icon); as name) {<svg [harIcon]="name" [size]="16" fill="currentColor"></svg>} @else if (
          CONTENT.IsEmpty(item.icon)
        ) {<span class="no-icon"></span>} @else {<ng-container [ngTemplateOutlet]="CONTENT.Template(item.icon)" />{{
          CONTENT.Text(item.icon)
        }}}</span
      >
    </ng-template>

    <ng-template #node let-item let-focusable="focusable">
      @let key = menuKey(item.key);
      @let isOpen = openMenus().includes(key);
      @let isDivider = item.type === "divider";
      @let isSelected = selectedKey() === key && item.type !== "group" && !isDivider;
      @let hasSubmenu = !!item.submenu?.length;
      @let controlsSubmenu = item.type === "group" && hasSubmenu && isMenuLocked();
      <li
        [attr.data-menu-id]="'har-menu-' + key"
        [class.divider]="isDivider"
        [class.selected]="isSelected"
        [class.has-submenu]="hasSubmenu"
      >
        @if (isDivider) {
          <div
            class="item-render"
            [class]="isMenuLocked() ? 'align-left' : 'align-center'"
            [class.with-submenu]="hasSubmenu"
            [class.opened]="isOpen"
          >
            @if (isMenuLocked()) {
              <hr />
            } @else {
              <ng-container [ngTemplateOutlet]="symbol" [ngTemplateOutletContext]="{ $implicit: item }" />
            }
          </div>
        } @else {
          <button
            type="button"
            class="item-render"
            [class]="isMenuLocked() ? 'align-left' : 'align-center'"
            [class.with-submenu]="hasSubmenu"
            [class.opened]="isOpen"
            [attr.tabindex]="focusable ? 0 : -1"
            [attr.aria-current]="isSelected ? 'page' : null"
            [attr.aria-expanded]="controlsSubmenu ? isOpen : null"
            [attr.aria-controls]="controlsSubmenu ? uid + '-' + key + '-submenu' : null"
            [attr.aria-label]="isMenuLocked() ? null : CONTENT.Text(item.render) || null"
            (click)="activate(item)"
            (keydown)="handleKeyDown($event, item)"
          >
            <ng-container [ngTemplateOutlet]="symbol" [ngTemplateOutletContext]="{ $implicit: item }" />
            @if (isMenuLocked()) {
              <span class="item"
                ><ng-container [ngTemplateOutlet]="CONTENT.Template(item.render)" />{{ CONTENT.Text(item.render) }}</span
              >
              @if (hasSubmenu) {
                <span class="submenu-arrow" [class.opened]="isOpen"></span>
              }
            }
          </button>
        }

        @if (item.submenu && isMenuLocked()) {
          <ul [id]="uid + '-' + key + '-submenu'" class="submenu" [class.opened]="isOpen" [attr.aria-hidden]="!isOpen">
            @for (child of item.submenu; track child.key ?? $index) {
              <ng-container
                [ngTemplateOutlet]="node"
                [ngTemplateOutletContext]="{ $implicit: child, focusable: focusable && isOpen }"
              />
            }
          </ul>
        }
      </li>
    </ng-template>

    <ul>
      @for (item of data(); track item.key ?? $index) {
        <ng-container [ngTemplateOutlet]="node" [ngTemplateOutletContext]="{ $implicit: item, focusable: true }" />
      }
    </ul>
  `,
})
export class HarMenu {
  readonly data = input<IProps["data"]>([]);
  readonly variant = input<IProps["variant"]>("vertical");
  readonly theme = input<IProps["theme"]>();

  // refs
  protected readonly _menuStyle = computed(() => {
    const theme = this.theme();

    return STYLE.Compact({
      "--menu-color": theme?.textColor,
      "--menu-icon-color": theme?.iconColor,
      "--menu-hover-bg": theme?.hover?.backgroundColor,
      "--menu-hover-color": theme?.hover?.textColor,
      "--selected-icon-color": theme?.selected?.color,
      "--selected-icon-bg-color": theme?.selected?.backgroundColor,
      "--selected-icon-ring-color": theme?.selected?.ringColor,
      "--selected-icon-bg-color-rgb": theme?.selected?.ringColor,
    });
  });

  // states
  protected readonly openMenus = signal<string[]>([]);
  protected readonly selectedKey = signal<string | null>(null);
  private readonly storedLocked = signal(true);

  // hooks
  protected readonly uid = UID.Next("har-menu");
  private readonly sider = useLayoutSider();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly menuKey = menuKey;
  /** Metinler görünür ve gruplar açılabilir; daraltılmış Sider içinde yalnızca ikonlar kalır. */
  protected readonly isMenuLocked = computed(() => {
    if (this.variant() === "horizontal") return true;
    return this.sider?.hasSider() ? this.sider.expanded() : this.storedLocked();
  });

  constructor() {
    // hooks
    const destroyRef = inject(DestroyRef);

    // states
    const mounted = signal(false);

    // effects
    // Seçim ve kilit durumu sessionStorage'da durur; sunucuda bilinemediği için ilk render'dan sonra okunur
    afterNextRender(() => {
      const handleSelection = () => this.syncSelection(false);
      const handleLock = () => this.storedLocked.set(readMenuLocked());

      mounted.set(true);
      handleLock();
      window.addEventListener(DispatchEvent.SelectedMenuItem, handleSelection);
      window.addEventListener(DispatchEvent.MenuLock, handleLock);

      destroyRef.onDestroy(() => {
        window.removeEventListener(DispatchEvent.SelectedMenuItem, handleSelection);
        window.removeEventListener(DispatchEvent.MenuLock, handleLock);
      });
    });

    // İlk render'dan sonra ve menü verisi değişince seçimi, üst gruplarını açarak yeniden bul
    effect(() => {
      this.data();
      if (mounted()) untracked(() => this.syncSelection(true));
    });
  }

  // methods
  private syncSelection(openPath: boolean) {
    const stored = readSelectedMenuKey();
    const path = stored ? findMenuPath(stored, this.data()) : null;
    this.selectedKey.set(path ? stored : null);
    if (path && openPath) this.openMenus.set(path);
  }

  protected activate(item: NavigationMenuProps) {
    const key = menuKey(item.key);

    if (item.type !== "group") {
      this.selectedKey.set(key);
      writeSessionItem(SessionStorage.SelectedMenuItem, key);
      return;
    }

    // Kilitli değilken grup öğesinin açılmasına izin verme...
    if (!this.isMenuLocked()) return;

    this.openMenus.update((open) =>
      open.includes(key) ? open.filter((entry) => entry !== key) : [...(findMenuPath(key, this.data()) ?? []), key],
    );
  }

  protected handleKeyDown(event: KeyboardEvent, item: NavigationMenuProps) {
    const button = event.currentTarget as HTMLButtonElement;
    const nav = button.closest<HTMLElement>("nav.har-menu");
    if (!nav) return;

    if (event.key === "Escape") {
      // Escape ile açık grubu kapat ve tetikleyiciye odaklan...
      const group = button
        .closest("ul.submenu.opened")
        ?.parentElement?.querySelector<HTMLButtonElement>(":scope > .item-render");
      if (!group) return;
      event.preventDefault();
      group.click();
      group.focus();
      return;
    }

    const isOpen = this.openMenus().includes(menuKey(item.key));
    if (event.key === (isOpen ? "ArrowLeft" : "ArrowRight") && item.type === "group" && this.isMenuLocked()) {
      event.preventDefault();
      this.activate(item);
      return;
    }

    const buttons = getVisibleButtons(nav);
    const index = buttons.indexOf(button);
    const targets: Record<string, number> = {
      ArrowDown: (index + 1) % buttons.length,
      ArrowUp: (index - 1 + buttons.length) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    };
    if (index < 0 || !(event.key in targets)) return;

    event.preventDefault();
    buttons[targets[event.key]]?.focus();
  }
}
