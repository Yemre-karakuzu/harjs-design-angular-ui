import type IInputProps from "../input/IProps";

export interface DateRangeValue {
  start: string;
  end: string;
}

export interface IDatePickerConfig {
  locale?: string;
  /** Takvimin yanındaki hızlı seçimler. Varsayılan: true. */
  isShortcutButtons?: boolean;
  /** Tarihle birlikte saat de seçilir. */
  isClock?: boolean;
  /** Yalnız saat seçilir. */
  isOnlyClock?: boolean;
  /** Temizle ve Tamam düğmeleri. Varsayılan: true. */
  isFooterButton?: boolean;
  step?: { minutes?: number };
}

interface IProps extends Omit<IInputProps, "value" | "defaultValue" | "type" | "config" | "upperCase"> {
  /**
   * Tek seçimde ISO metni (`isOnlyClock` ile "HH:mm"), `multiple` ile başlangıç ve bitiş; `[(value)]` ile bağlanır.
   * `isClock` ile seçilen yerel saat UTC'ye çevrilir: Türkiye'de 17:00, "...T14:00:00.000Z" olur.
   */
  value?: string | DateRangeValue;
  /** Başlangıç ve bitişten oluşan aralık seçtirir. */
  multiple?: boolean;
  /** Aralık alanlarının dizilişi. */
  direction?: "column" | "row";
  /**
   * Seçilebilecek en erken değer (`value` ile aynı biçimde); öncesi kapatılır.
   * İki tekli DatePicker'ı bağlarken başlangıç değeri, bitiş alanına `min` olarak verilir.
   */
  min?: string;
  config?: IDatePickerConfig;
}

export default IProps;
