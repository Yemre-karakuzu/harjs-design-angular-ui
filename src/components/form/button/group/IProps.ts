import type IButtonProps from "../IProps";

/** Verilen prop'lar gruptaki her Button'a varsayılan olarak geçer. */
interface IProps extends Omit<IButtonProps, "position" | "spinner" | "config"> {}

export default IProps;
