import {
  DOCUMENT,
  Directive,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";

/**
 * React'teki `createPortal(..., document.body)` karşılığı: `*harPortal="open()"` içeriği body'nin sonuna taşır.
 * Şablon bileşene ait kaldığı için bağlamalar ve `viewChild` olağan şekilde çalışır.
 */
@Directive({ selector: "[harPortal]" })
export class HarPortal {
  readonly open = input.required<boolean>({ alias: "harPortal" });

  // hooks
  private readonly _document = inject(DOCUMENT);
  private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly _container = inject(ViewContainerRef);

  // states
  /** Sunucuda ve hydration sırasında içerik çizilmez; yoksa sunucudan gelen HTML ile uyuşmaz. */
  private readonly mounted = signal(false);

  constructor() {
    // effects
    afterNextRender(() => this.mounted.set(true));

    effect((onCleanup) => {
      if (!this.mounted() || !this.open()) return;

      const view = untracked(() => this._container.createEmbeddedView(this._template));
      view.rootNodes.forEach((node: Node) => this._document.body.appendChild(node));

      onCleanup(() => {
        // Üst bileşen kaldırılırken Angular yalnız kendi yerindeki elemanları siler; body'dekiler elle kaldırılır
        const nodes = view.rootNodes as ChildNode[];
        if (!view.destroyed) view.destroy();
        nodes.forEach((node) => node.remove());
      });
    });
  }
}
