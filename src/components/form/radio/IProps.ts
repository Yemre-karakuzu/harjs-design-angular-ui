import type { Color } from "../../../libs/infrastructure/types";
import type CheckboxProps from "../checkbox/IProps";

export type RadioValue = string | number | boolean;

interface IProps extends Omit<CheckboxProps, "border" | "indeterminate" | "checked"> {
  /** Radyonun kendi değeri. Verilmezse `true` sayılır. */
  value?: RadioValue;
  /** Seçili değer; `value` ile eşitse radyo işaretlidir. Grup içinde grubun değeri kullanılır. */
  selected?: RadioValue | null;
  trace?: { color: Color };
  pastTrace?: { color: Color };
}

export default IProps;
