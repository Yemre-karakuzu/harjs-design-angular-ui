import { TemplateRef } from "@angular/core";
import { ICON_PATHS } from "../../../components/icons/paths";
import type { HarContent, Icons } from "../types";

/** React'in tek alanda kabul ettiği metin ya da eleman ayrımını Angular şablonları için yapar. */
class CONTENT {
  /** İçerik bir `<ng-template>` ise onu, değilse `null` döner. */
  public Template = (content: unknown): TemplateRef<unknown> | null => (content instanceof TemplateRef ? content : null);

  /** İçerik metin ya da sayı ise onu, değilse boş metin döner. */
  public Text = (content: HarContent): string =>
    typeof content === "string" || typeof content === "number" ? String(content) : "";

  /** İçerik hazır ikon adlarından biriyse onu döner; emoji gibi diğer metinler `Text` ile yazılır. */
  public IconName = (content: unknown): Icons | null =>
    typeof content === "string" && content in ICON_PATHS ? (content as Icons) : null;

  /** Boş metin de "içerik yok" sayılır. */
  public IsEmpty = (content: HarContent): boolean => content === null || content === undefined || content === "";
}

export default new CONTENT();
