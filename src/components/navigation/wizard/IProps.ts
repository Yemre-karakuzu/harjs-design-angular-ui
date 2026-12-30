import type {
  DrawerPlacement,
  DrawerSizes,
  HarContent,
  StepProps,
  ValidationProps,
} from "../../../libs/infrastructure/types";

interface IProps {
  /** Açık adım, `currentStep` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır. */
  name: string;
  title?: string;
  description?: string;
  steps: StepProps[];
  /** Controlled (`[(currentStep)]`) açık adımın sırası (0'dan başlar). */
  currentStep?: number;
  /** `content` verilmeyen adımların içeriği. */
  content?: HarContent;
  /**
   * Verilirse ilerlemeden ve tamamlamadan önce açık adımın kuralları denetlenir. Kuralın `step` değeri
   * 1'den başlar. Hatalar içerik şablonuna `errors` olarak geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  config?: {
    locale?: string;
  };
}

/** Sihirbazı bir Drawer içinde açar. `config.freeContent` yalnızca Drawer'a aittir. */
export interface IWizardDrawerProps extends Omit<IProps, "config"> {
  open: boolean;
  placement?: DrawerPlacement;
  size?: DrawerSizes;
  config?: { locale?: string; freeContent?: boolean };
}

export default IProps;
