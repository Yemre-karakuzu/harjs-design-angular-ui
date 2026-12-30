import type { Color, Errors, HarContent, StepProps, ValidationProps } from "../../../libs/infrastructure/types";

export type StepsOrientation = "horizontal" | "vertical";

export type StepsTheme = {
  current?: Color | string;
  completed?: Color | string;
  pending?: Color | string;
};

/** Adım içeriği `ng-template` ise bu değerleri alır: `let-step`, `let-index="index"`, `let-errors="errors"`. */
export interface IStepContext {
  $implicit: StepProps;
  index: number;
  errors: Errors<Record<string, string>>;
}

interface IProps {
  /** Açık adım, `currentStep` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır. */
  name: string;
  steps: StepProps[];
  /** Controlled (`[(currentStep)]`) açık adımın sırası (0'dan başlar). */
  currentStep?: number;
  /** `content` verilmeyen adımların içeriği. */
  content?: HarContent;
  /**
   * Verilirse ileri gitmeden önce açık adımın kuralları denetlenir. Kuralın `step` değeri 1'den başlar.
   * Hatalar içerik şablonuna `errors` olarak geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  variant?: StepsOrientation;
  /** `variant` ile aynıdır; ikisi de verilirse `variant` kullanılır. */
  direction?: StepsOrientation;
  config?: {
    /** Düğmeler gizlenir ve adıma tıklanamaz; adımı yalnızca `currentStep` değiştirir. */
    isAutomatic?: boolean;
    locale?: string;
    theme?: StepsTheme;
    header?: boolean;
  };
  labels?: {
    back?: string;
    next?: string;
    step?: string;
  };
}

export default IProps;
