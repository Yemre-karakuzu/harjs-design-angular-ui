import type { HarContent } from "../../../libs/infrastructure/types";

export const PAPER_ELEVATIONS = [0, 1, 2, 3, 4, 6, 8, 12, 16, 24] as const;

export type PaperElevation = (typeof PAPER_ELEVATIONS)[number];

interface IProps {
  title?: string;
  /** Başlığın yanındaki eylem. */
  action?: HarContent;
  elevation?: PaperElevation;
}

export default IProps;
