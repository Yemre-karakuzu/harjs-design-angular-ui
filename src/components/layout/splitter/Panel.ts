import {
  ChangeDetectionStrategy,
  Component,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from "@angular/core";
import type { ISplitterPanelConfig } from "./IProps";
import { HAR_SPLITTER_LAYOUT } from "./context";

@Component({
  selector: "har-splitter-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "panel",
    "[id]": "view()?.id",
    "[class.is-collapsed]": "view()?.isCollapsed",
    "[class.is-hidden]": "view()?.isHidden",
    "[style.flex]": "view()?.flex",
  },
  template: `<ng-content />`,
})
export class HarSplitterPanel {
  /** Verilirse panel `@if` ile gizlenip gösterildiğinde ölçüsünü korur. */
  readonly id = input<string>();
  readonly config = input<ISplitterPanelConfig>();
  readonly collapse = output<boolean>();

  // hooks
  private readonly _container = inject(ViewContainerRef);
  private readonly _splitter = inject(HAR_SPLITTER_LAYOUT, { optional: true });

  // variables
  protected readonly view = computed(() => this._splitter?.getPanelView(this));
  private readonly hasHandle = computed(() => this.view()?.hasHandle ?? false);

  constructor() {
    // effects
    // Tutamak panelin kardeşi olmalıdır (CSS `>` kullanır); bu yüzden Splitter'ın şablonu panelin arkasına çizilir
    effect((onCleanup) => {
      const template = this._splitter?.handleTemplate();
      if (!template || !this.hasHandle()) return;

      const view = untracked(() => this._container.createEmbeddedView(template, { $implicit: this }));
      onCleanup(() => {
        if (!view.destroyed) view.destroy();
      });
    });
  }
}
