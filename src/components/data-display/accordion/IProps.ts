import type { HarContent } from "../../../libs/infrastructure/types";

export type AccordionIndicator = "chevron" | "plus" | "plus-minus" | "chevron-close";

export interface IAccordionItem {
  key: string;
  title: HarContent;
  content: HarContent;
  disabled?: boolean;
}

interface IProps {
  items: IAccordionItem[];
  /** Aynı anda birden fazla öğenin açık kalmasına izin verir. */
  multiple?: boolean;
  /** Açık öğelerin anahtarları. */
  value?: string[];
  config?: {
    /** Figma Accordion Header Indicator: Chevron, Plus / close, Plus / minus, Chevron / close. */
    indicator?: AccordionIndicator;
  };
}

export default IProps;
