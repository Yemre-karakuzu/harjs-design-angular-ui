import { TemplateRef } from "@angular/core";
import type { HarContent, Icons } from "../types";

/** React'in tek alanda kabul ettiği metin ya da eleman ayrımını Angular şablonları için yapar. */
class CONTENT {
  /** İçerik bir `<ng-template>` ise onu, değilse `null` döner. */
  public Template = (content: unknown): TemplateRef<unknown> | null => (content instanceof TemplateRef ? content : null);

  /** İçerik metin ya da sayı ise onu, değilse boş metin döner. */
  public Text = (content: HarContent): string =>
    typeof content === "string" || typeof content === "number" ? String(content) : "";

  /** İkon alanına hazır ikon adı verildiyse onu döner. */
  public IconName = (content: unknown): Icons | null => (typeof content === "string" ? (content as Icons) : null);

  /** Boş metin de "içerik yok" sayılır. */
  public IsEmpty = (content: HarContent): boolean => content === null || content === undefined || content === "";
}

export default new CONTENT();
