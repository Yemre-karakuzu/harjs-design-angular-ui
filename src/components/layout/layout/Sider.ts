import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from "@angular/core";
import type { OnInit } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ILayoutSiderProps } from "./IProps";
import { createLayoutSider, useLayoutPart, useLayoutSider, useLayoutTranslation } from "./context";
import { cssVars, readSiderPinned, toCssSize } from "./helpers";
import { HarParagraph } from "../../data-display/typography";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import { DispatchEvent, SessionStorage } from "../../../libs/infrastructure/shared/Enums";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";

@Component({
  selector: "aside[harLayoutSider]",
  imports: [HarIcon, HarParagraph, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[id]": "sider.siderId",
    "[class]": "_siderClassName()",
    "[style]": "_siderStyle()",
    "[attr.width]": "null",
    "[attr.aria-label]": "t('Layout.Navigation')",
    "[attr.aria-hidden]": "sider.isMobile() && !sider.overlayOpen() ? true : null",
    "(mouseenter)": "handleMouseEnter()",
    "(mouseleave)": "handleMouseLeave()",
  },
  template: `
    @if (collapsible() && trigger() !== null) {
      <button
        type="button"
        class="har-sider-toggle"
        [class.is-custom]="trigger() !== undefined"
        [attr.aria-pressed]="isPinned()"
        [attr.aria-expanded]="sider.expanded()"
        [attr.aria-controls]="sider.siderId"
        [attr.aria-label]="t(isPinned() ? 'Layout.Navigation.Unpin' : 'Layout.Navigation.Pin')"
        (click)="handleToggle()"
      >
        @if (trigger() === undefined) {
          <svg
            [harIcon]="isPinned() === arrowRight() ? 'ChevronBarRight' : 'ChevronBarLeft'"
            [size]="20"
            fill="currentColor"
          ></svg>
        } @else {
          <ng-container [ngTemplateOutlet]="CONTENT.Template(trigger())" />{{ CONTENT.Text(trigger()) }}
        }
      </button>
    }

    <button
      type="button"
      class="har-sider-close"
      [attr.aria-label]="t('Layout.Navigation.Close')"
      (click)="sider.closeOverlay()"
    >
      <svg harIcon="X" [size]="16" fill="currentColor"></svg>
    </button>

    <ng-template #stack>
      @let full = logo()?.default;
      @let mini = logo()?.mini ?? full;
      <span class="logo-stack">
        <span class="logo-face is-full" [class.is-active]="sider.expanded()"
          ><ng-container [ngTemplateOutlet]="CONTENT.Template(full)" />{{ CONTENT.Text(full) }}</span
        >
        <span class="logo-face is-mini" [class.is-active]="!sider.expanded()"
          ><ng-container [ngTemplateOutlet]="CONTENT.Template(mini)" />{{ CONTENT.Text(mini) }}</span
        >
      </span>
    </ng-template>

    @if (hasLogo()) {
      @if (logo()?.onClick) {
        <button type="button" class="har-sider-logo" (click)="handleLogoClick()">
          <ng-container [ngTemplateOutlet]="stack" />
        </button>
      } @else {
        <div class="har-sider-logo"><ng-container [ngTemplateOutlet]="stack" /></div>
      }
    }

    <div class="har-sider-body"><ng-content /></div>

    @if (!CONTENT.IsEmpty(footer())) {
      <footer class="har-sider-footer">
        @if (CONTENT.Text(footer()); as text) {
          <p harParagraph size="sm">{{ text }}</p>
        } @else {
          <ng-container [ngTemplateOutlet]="CONTENT.Template(footer())" />
        }
      </footer>
    }
  `,
})
export class HarLayoutSider implements OnInit {
  readonly logo = input<ILayoutSiderProps["logo"]>();
  readonly footer = input<ILayoutSiderProps["footer"]>();
  readonly defaultCollapsed = input(false, { transform: booleanAttribute });
  readonly collapsed = input(undefined, { transform: optionalBoolean });
  readonly collapsible = input(true, { transform: booleanAttribute });
  readonly trigger = input<ILayoutSiderProps["trigger"]>();
  readonly mode = input<ILayoutSiderProps["mode"]>("push");
  readonly width = input<ILayoutSiderProps["width"]>();
  readonly collapsedWidth = input<ILayoutSiderProps["collapsedWidth"]>();
  readonly position = input<ILayoutSiderProps["position"]>("left");
  readonly reverseArrow = input(false, { transform: booleanAttribute });
  readonly collapsedChange = output<boolean>();

  // refs
  protected readonly _siderClassName = computed(() =>
    this.part.getClass(
      "har-sider",
      this.position(),
      this.sider.expanded() ? "is-expanded" : "collapsed",
      this.sider.overlayOpen() && "is-overlay-open",
      this.mode() === "overlay" && "is-mode-overlay",
      this.hasLogo() && "has-logo",
    ),
  );
  protected readonly _siderStyle = computed(() =>
    this.part.getStyle(
      cssVars({
        "--har-layout-sider-width": toCssSize(this.width()),
        "--har-layout-sider-collapsed-width": toCssSize(this.collapsedWidth()),
      }),
    ),
  );

  // hooks
  /** Layout dışında kullanılan Sider kendi durumunu tutar. */
  protected readonly sider = useLayoutSider() ?? createLayoutSider(() => undefined);
  protected readonly part = useLayoutPart("sider");
  protected readonly t = useLayoutTranslation();

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly hasLogo = computed(() => !CONTENT.IsEmpty(this.logo()?.default));
  protected readonly arrowRight = computed(() => (this.position() === "right") !== this.reverseArrow());
  protected readonly isPinned = computed(() => {
    const collapsed = this.collapsed();
    return collapsed === undefined ? this.sider.pinned() : !collapsed;
  });

  constructor() {
    // effects
    this.sider.count.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => this.sider.count.update((count) => count - 1));

    // Saklanan durum sunucuda bilinemez; ilk render'dan sonra okunur
    afterNextRender(() => {
      if (this.collapsed() !== undefined) return;
      this.sider.pinned.set(readSiderPinned(this.sider.name()) ?? this.sider.pinned());
    });

    // Controlled değer ilk görünümde de saklanır ki Menu aynı durumu okusun
    effect(() => {
      const collapsed = this.collapsed();
      if (collapsed !== undefined) untracked(() => this.sider.setPinned(!collapsed));
    });

    let _defaultCollapsed: boolean | undefined;
    effect(() => {
      const next = this.defaultCollapsed();
      const isChanged = _defaultCollapsed !== undefined && _defaultCollapsed !== next;
      _defaultCollapsed = next;
      if (isChanged && untracked(this.collapsed) === undefined) untracked(() => this.sider.setPinned(!next));
    });
  }

  // Başlangıç durumu burada verilir ki sunucudaki ilk görünüm de doğru olsun
  ngOnInit() {
    this.sider.pinned.set(!(this.collapsed() ?? this.defaultCollapsed()));
  }

  // methods
  protected handleToggle() {
    const next = !this.isPinned();
    // Controlled iken durumu üst bileşen değiştirir; kabul etmezse Sider olduğu gibi kalır
    if (this.collapsed() === undefined) this.sider.setPinned(next);
    this.collapsedChange.emit(!next);
  }

  protected handleMouseEnter() {
    // Dokunmatik cihazda hover ile açılmasına izin verme...
    if (this.isPinned() || this.sider.overlayOpen()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    this.sider.peeking.set(true);
  }

  protected handleMouseLeave() {
    if (!this.isPinned()) this.sider.peeking.set(false);
  }

  protected handleLogoClick() {
    this.logo()?.onClick?.();
    // Logo tıklanınca menü seçimini sıfırla...
    window.sessionStorage.setItem(SessionStorage.SelectedMenuItem, "null");
    window.dispatchEvent(new Event(DispatchEvent.SelectedMenuItem));
  }
}
