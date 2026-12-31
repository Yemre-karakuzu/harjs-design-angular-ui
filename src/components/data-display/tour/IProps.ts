import type { TourTarget } from "./helpers";
import type { TourPlacement } from "./position";

export type { TourTarget, TourNavState } from "./helpers";
export type { TourPlacement } from "./position";

export type TourStep = {
  /** CSS seçicisi, eleman (şablon referansı) ya da elemanı dönen fonksiyon. */
  target: TourTarget;
  title?: string;
  description?: string;
  placement?: TourPlacement;
};

interface IProps {
  steps: TourStep[];
  /** Controlled (`[(open)]`). Verilmezse tur sayfa açılınca kendiliğinden başlar. */
  open?: boolean;
  /** Controlled (`[(currentStep)]`) adımın sırası (0'dan başlar). */
  currentStep?: number;
  /** Turun görüldüğü bilgisinin `localStorage` içinde saklandığı ad. */
  name?: string;
  disableCloseOnEsc?: boolean;
  labels?: {
    next?: string;
    previous?: string;
    skip?: string;
    finish?: string;
    step?: string;
  };
  config?: {
    /** `name` verildiğinde tur aynı tarayıcıda yalnızca bir kez kendiliğinden açılır. */
    once?: boolean;
    locale?: string;
    /** Vurgulanan alan ile hedef arasındaki boşluk (px). */
    padding?: number;
  };
}

export default IProps;
