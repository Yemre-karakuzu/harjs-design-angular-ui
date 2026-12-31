import type { Color, HarContent, Sizes } from "../../../libs/infrastructure/types";
import type { IBorderProps, IColorProps, IVariantProps } from "../../../libs/infrastructure/types/IGlobalProps";

export type TimelineSize = Exclude<Sizes, "xs" | "2xl">;

/** İçeriğin çizgiye göre tarafı. */
export type TimelineSide = "start" | "end";

export type TimelineConnectorType = "solid" | "dashed" | "dotted";

export interface ITimelineConfig {
  /** `alternate` içerikleri sırayla çizginin iki yanına dizer. */
  side?: TimelineSide | "alternate";
  connector?: {
    type?: TimelineConnectorType;
    /** Son öğeden sonra da çizgi gösterir; liste devam ediyorsa kullanılır. */
    last?: boolean;
  };
}

interface IProps extends IVariantProps<{ component: "timeline" }>, IColorProps, IBorderProps {
  size?: TimelineSize;
  config?: ITimelineConfig;
}

export interface ITimelineItemConfig {
  /** Yalnız Timeline'ın `config.side` değeri `alternate` iken öğenin tarafını sabitler. */
  side?: TimelineSide;
  /** Bu öğeden sonrakine inen çizgi. */
  connector?: { type?: TimelineConnectorType };
}

export interface ITimelineItemProps {
  title?: HarContent;
  description?: HarContent;
  /** Çizginin öbür yanındaki içerik, ör. tarih. */
  opposite?: HarContent;
  /** İşaretin içi: ikon adı, sayı ya da `<ng-template>`. Verilmezse nokta gösterilir. */
  indicator?: HarContent;
  /** Verilmezse Timeline'ın rengi kullanılır. */
  color?: Color;
  config?: ITimelineItemConfig;
}

export default IProps;
