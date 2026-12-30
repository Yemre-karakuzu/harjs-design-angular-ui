import type { HarIconContent } from "../../../../libs/infrastructure/types";
import type CheckboxProps from "../IProps";

export interface ICardContentProps {
  title?: string;
  description?: string;
  /** Başlığın yanındaki ikon. */
  icon?: HarIconContent;
  orientation?: "horizontal" | "vertical";
}

type OmittedProps = "label" | "description" | "upperCase" | "indeterminate";

interface IProps extends Omit<CheckboxProps, OmittedProps>, ICardContentProps {}

export default IProps;
