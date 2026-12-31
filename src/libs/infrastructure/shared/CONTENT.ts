import { TemplateRef } from "@angular/core";
import { ICON_PATHS } from "../../../components/icons/paths";
import type { HarContent, HarRender, Icons } from "../types";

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

  /** Öğenin görünümünü verir: fonksiyonsa sonucu, `<ng-template>` ise kendisi. */
  public Render = <T, I extends object>(render: HarRender<T, I> | undefined, item: T, info: I): HarContent =>
    typeof render === "function" ? render(item, info) : render;

  /** Öğe şablonunun değişkenleri: öğe `let-item`, diğerleri adıyla alınır. */
  public Scope = <T, I extends object>(item: T, info: I): { $implicit: T } & I => ({ $implicit: item, ...info });

  /** Boş metin de "içerik yok" sayılır. */
  public IsEmpty = (content: HarContent): boolean => content === null || content === undefined || content === "";
}

export default new CONTENT();
