import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import { highlightToHtml, registerHighlighter } from "./highlight";

/**
 * Kod metni `code` ile verilir; Angular şablonunda `{` ve `<` düz metin olarak yazılamaz.
 *
 * @example
 * ```html
 * <pre harCode lang="tsx" [code]="source"></pre>
 * ```
 */
@Component({
  selector: "pre[harCode]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  // lang burada kodun dilidir; native nitelik ise metnin dilini belirtir
  host: { class: "har-typography-code", "[attr.lang]": "null" },
  template: `<code [innerHTML]="html()"></code>`,
})
export class HarCode {
  static readonly registerHighlighter = registerHighlighter;

  readonly code = input.required<string>();
  /** Dil anahtarı. Hazır diller: tsx, js, html, json, bash. Yenisi `registerHighlighter` ile eklenir. */
  readonly lang = input("tsx");
  /** Yalnız bu örnekte dilin kayıtlı renklendiricisi yerine kullanılır. Sonucu HTML olarak basılır; metni kaçışlamalıdır. */
  readonly highlight = input<(code: string, lang: string) => string>();

  // hooks
  private readonly _sanitizer = inject(DomSanitizer);

  // variables
  protected readonly html = computed(() => {
    const highlight = this.highlight();
    return this._sanitizer.bypassSecurityTrustHtml(
      highlight ? highlight(this.code(), this.lang()) : highlightToHtml(this.code(), this.lang()),
    );
  });
}
