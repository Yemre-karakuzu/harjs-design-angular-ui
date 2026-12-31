import { Directive, ElementRef, Renderer2, effect, inject, input } from "@angular/core";

/** Boş değer niteliği kaldırır; `false` metin olarak yazılır ki `aria-expanded="false"` çalışsın. */
export type AttributeMap = Record<string, string | number | boolean | null | undefined>;

/** React'teki `{...attributes}` karşılığı: bileşenin içindeki elemana dışarıdan verilen nitelikleri yazar. */
@Directive({ selector: "[harAttributes]" })
export class HarAttributes {
  readonly attributes = input.required<AttributeMap | undefined>({ alias: "harAttributes" });

  // refs
  private _written: Record<string, string> = {};

  // hooks
  private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _renderer = inject(Renderer2);

  constructor() {
    // effects
    // Yalnız değişen nitelik yazılır; `style` gibi nitelikler her çizimde baştan yazılıp bağlamaları ezmez
    effect(() => {
      const next: Record<string, string> = {};
      Object.entries(this.attributes() ?? {}).forEach(([name, value]) => {
        if (value !== null && value !== undefined) next[name] = String(value);
      });

      Object.keys(this._written)
        .filter((name) => !(name in next))
        .forEach((name) => this._renderer.removeAttribute(this._element, name));
      Object.entries(next)
        .filter(([name, value]) => this._written[name] !== value)
        .forEach(([name, value]) => this._renderer.setAttribute(this._element, name, value));
      this._written = next;
    });
  }
}
