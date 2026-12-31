import { InjectionToken } from "@angular/core";
import type IProps from "./IProps";

/**
 * Button.Group, Button.Action ve Button.Split'in içindeki düğmelere ilettiği değerler.
 * React'te bu iş `cloneElement` ile yapılır; Angular'da düğme üstündekini kendisi sorar.
 */
export interface IButtonContext {
  /** Düğmenin kendisi vermediyse kullanılacak prop'lar. */
  defaults: () => Partial<IProps>;
  /** Düğme bir menü öğesiyse tıklanınca, kendi olayından önce çağrılır. */
  onItemClick?: () => void;
}

export const HAR_BUTTON_CONTEXT = new InjectionToken<IButtonContext | null>("har-button-context");
