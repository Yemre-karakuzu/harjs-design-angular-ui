import type IInputProps from "../IProps";

interface IProps extends Omit<IInputProps, "value" | "defaultValue" | "label" | "type" | "readOnly" | "required"> {
  /** Kutu sayısı. */
  character: number;
  /** Kod; kutulardaki rakamların birleşimi. `[(value)]` ile bağlanır. */
  value?: string;
}

export default IProps;
