import { ChangeDetectionStrategy, Component, booleanAttribute, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ILayoutHeaderProps } from "./IProps";
import { useLayoutPart, useLayoutSider, useLayoutTranslation } from "./context";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

@Component({
  selector: "header[harLayoutHeader]",
  imports: [HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "part.getClass('har-header')", "[style]": "part.getStyle()" },
  template: `
    @if (sider?.hasSider() && menuButton()) {
      <button
        type="button"
        class="har-header-menu-toggle"
        [attr.aria-expanded]="sider!.overlayOpen()"
        [attr.aria-controls]="sider!.siderId"
        [attr.aria-label]="t(sider!.overlayOpen() ? 'Layout.Navigation.Close' : 'Layout.Navigation.Open')"
        (click)="sider!.toggleOverlay()"
      >
        <svg harIcon="BulletList" [size]="20" fill="currentColor"></svg>
      </button>
    }
    <ng-content />
    @if (!CONTENT.IsEmpty(actions())) {
      <nav class="har-header-actions" [attr.aria-label]="t('Layout.PageActions')"
        ><ng-container [ngTemplateOutlet]="CONTENT.Template(actions())" />{{ CONTENT.Text(actions()) }}</nav
      >
    }
  `,
})
export class HarLayoutHeader {
  readonly actions = input<ILayoutHeaderProps["actions"]>();
  readonly menuButton = input(true, { transform: booleanAttribute });

  // hooks
  protected readonly sider = useLayoutSider();
  protected readonly part = useLayoutPart("header");
  protected readonly t = useLayoutTranslation();

  // variables
  protected readonly CONTENT = CONTENT;
}
