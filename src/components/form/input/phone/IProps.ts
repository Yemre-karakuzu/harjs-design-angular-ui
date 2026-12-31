import type { Option } from "../../../../libs/infrastructure/types";
import type IInputProps from "../IProps";

interface IProps extends IInputProps {
  /** Ülke kodları; `value` alanı "+90" biçimindedir. */
  options?: Option[];
  /** Seçili ülke kodu; numaranın maskesini belirler. `[(option)]` ile bağlanır. */
  option?: string;
}

export default IProps;
