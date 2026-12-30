import type { TooltipDirection } from "./position";

interface IProps {
  /** Metin tek satır, dizi madde işaretli liste olarak gösterilir. */
  text: string | string[];
  /** Tetikleyicinin tercih edilen tarafı; o tarafa sığmazsa karşı tarafa geçer. */
  direction?: TooltipDirection;
  /** Verilirse görünürlüğü yalnız bu değer belirler; hover, odak ve Escape etkisiz kalır. */
  open?: boolean;
}

export default IProps;
