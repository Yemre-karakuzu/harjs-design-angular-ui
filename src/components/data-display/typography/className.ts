import type IProps from "./IProps";
import { isTokenColor } from "./tokenColor";

/** Tipografi bileşenlerinin ortak sınıfları; palet dışı renkler sınıfa değil `style`'a yazılır. */
export const typographyClassName = (root: string, { align, size, fontWeight, color }: IProps) =>
  [
    root,
    align,
    `size-${size}`,
    fontWeight ? `font-weight-${fontWeight}` : undefined,
    color && isTokenColor(color) ? color : undefined,
  ]
    .filter(Boolean)
    .join(" ");

export const customColor = (color: IProps["color"]) => (color && !isTokenColor(color) ? color : null);
