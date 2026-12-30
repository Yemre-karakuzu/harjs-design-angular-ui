import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
} from "@angular/core";
import type { ILayoutProps, ILayoutSlots } from "./IProps";
import "../../../assets/css/components/layout/layout/styles.css";
import { HarLayoutSider } from "./Sider";
import { HAR_LAYOUT_CONTEXT, createLayoutSider, translateLayout } from "./context";
import type { ILayoutContext } from "./context";
import { cssVars, pickTheme, toCssSize } from "./helpers";
import { optionalBoolean } from "../../../libs/infrastructure/shared/INPUT";

const buildThemeVars = ({
  siderWidth,
  collapsedWidth,
  headerHeight,
  stickyHeader,
  stickySider,
  theme,
}: ILayoutProps) => {
  const common = theme?.common;

  return cssVars({
    "--har-layout-bg": pickTheme(theme?.layout?.background, common?.background),
    "--har-layout-border": common?.borderColor,
    "--har-layout-text": common?.textColor,
    "--har-layout-font-size": common?.fontSize,
    "--har-layout-sider-bg": pickTheme(theme?.sider?.background, common?.background),
    "--har-layout-sider-border": pickTheme(theme?.sider?.borderColor, common?.borderColor),
    "--har-layout-sider-text": pickTheme(theme?.sider?.textColor, common?.textColor),
    "--har-layout-sider-width": toCssSize(siderWidth),
    "--har-layout-sider-collapsed-width": toCssSize(collapsedWidth),
    "--har-layout-sider-lock-bg": theme?.sider?.lockButton?.background,
    "--har-layout-sider-lock-color": theme?.sider?.lockButton?.color,
    "--har-layout-sider-lock-shadow": theme?.sider?.lockButton?.shadow,
    "--har-layout-sider-logo-divider": theme?.sider?.logoDivider,
    "--har-layout-header-bg": pickTheme(theme?.header?.background, common?.background),
    "--har-layout-header-text": pickTheme(theme?.header?.textColor, common?.textColor),
    "--har-layout-header-height": toCssSize(headerHeight),
    "--har-layout-content-bg": pickTheme(theme?.content?.background, common?.background),
    "--har-layout-section-bg": pickTheme(theme?.section?.background, common?.background),
    "--har-layout-footer-bg": pickTheme(theme?.footer?.background, common?.background),
    "--har-layout-footer-text": pickTheme(theme?.footer?.textColor, common?.textColor),
    "--har-layout-header-position": stickyHeader ? "sticky" : "relative",
    "--har-layout-sider-position": stickySider ? "sticky" : "relative",
    // Sticky Sider içerik kadar uzamaz; uzasaydı sayfa kayınca logosu ve menüsü ekranın dışında kalırdı
    "--har-layout-sider-align-self": stickySider ? "flex-start" : "stretch",
    "--har-layout-sider-top": stickySider ? "var(--har-layout-sider-sticky-inset, 0px)" : "auto",
    "--har-layout-sider-height": stickySider ? "calc(100dvh - var(--har-layout-sider-sticky-inset, 0px))" : "auto",
    "--har-layout-sider-max-height": stickySider ? "100%" : "none",
  });
};

/**
 * @example
 * ```html
 * <har-layout>
 *   <aside harLayoutSider><nav harMenu [data]="menu"></nav></aside>
 *   <har-layout>
 *     <header harLayoutHeader>Siparişler</header>
 *     <main harLayoutContent>...</main>
 *   </har-layout>
 * </har-layout>
 * ```
 */
@Component({
  selector: "har-layout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HAR_LAYOUT_CONTEXT, useExisting: forwardRef(() => HarLayout) }],
  host: {
    class: "har-layout",
    "[class.has-sider]": "isRow()",
    "[style]": "_layoutStyle()",
    "[attr.name]": "null",
  },
  template: `
    <ng-content />
    @if (!_parent && sider.overlayOpen()) {
      <button
        type="button"
        class="har-sider-backdrop"
        [attr.aria-label]="t('Layout.Navigation.Close')"
        (click)="sider.closeOverlay()"
      ></button>
    }
  `,
})
export class HarLayout implements ILayoutContext {
  readonly name = input<ILayoutProps["name"]>();
  readonly hasSider = input(undefined, { transform: optionalBoolean });
  readonly siderWidth = input<ILayoutProps["siderWidth"]>();
  readonly collapsedWidth = input<ILayoutProps["collapsedWidth"]>();
  readonly headerHeight = input<ILayoutProps["headerHeight"]>();
  readonly stickyHeader = input(true, { transform: booleanAttribute });
  readonly stickySider = input(true, { transform: booleanAttribute });
  readonly theme = input<ILayoutProps["theme"]>();
  readonly slots = input<ILayoutProps["slots"]>();
  readonly config = input<ILayoutProps["config"]>();

  // refs
  private readonly _siders = contentChildren(HarLayoutSider);
  protected readonly _layoutStyle = computed(() =>
    buildThemeVars({
      siderWidth: this.siderWidth(),
      collapsedWidth: this.collapsedWidth(),
      headerHeight: this.headerHeight(),
      stickyHeader: this.stickyHeader(),
      stickySider: this.stickySider(),
      theme: this.theme(),
    }),
  );

  // hooks
  protected readonly _parent = inject(HAR_LAYOUT_CONTEXT, { optional: true, skipSelf: true });
  /** İç içe Layout'larda Sider'ın durumunu yalnızca en dıştaki kurar. */
  readonly sider = this._parent?.sider ?? createLayoutSider(this.name);
  protected readonly t = translateLayout(() => this.locale());

  // variables
  protected readonly isRow = computed(() => this.hasSider() ?? this._siders().length > 0);

  // methods
  locale(): string | undefined {
    const own = this.config()?.locale;
    return own === undefined ? this._parent?.locale() : String(own);
  }

  getParts(key: keyof ILayoutSlots) {
    const own = this.slots()?.[key];
    const outer = this._parent?.getParts(key) ?? [];
    return own ? [own, ...outer] : outer;
  }
}
