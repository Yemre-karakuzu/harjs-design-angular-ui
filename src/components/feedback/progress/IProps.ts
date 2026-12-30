import type { Color } from "../../../libs/infrastructure/types";
import type { IColorProps, ISizeProps } from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps extends IColorProps, ISizeProps {
  value: number;
  /** Değere göre renk seçimini (`config.autoColor`) ters çevirir; dolum yönü değişmez. `color` varsa yok sayılır. */
  reverse?: boolean;
  isVisibleValue?: boolean;
  /** Palet rengi. Varsayılan `"primary"` (Figma Brand). */
  color?: Color;
  /** `"line"` çubuk, `"circle"` halka. `size` çubuğun yüksekliğini, halkanın çapını belirler. */
  type?: "line" | "circle";
  config?: {
    /** Rengi değer aralığına göre seçer (kırmızı, turuncu, mavi, yeşil). `color` varsa yok sayılır. */
    autoColor?: boolean;
  };
}

export default IProps;
