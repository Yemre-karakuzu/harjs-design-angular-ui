import type { EdgeData, HarRender, NodeData } from "../../../libs/infrastructure/types";

export type Config = {
  /** Bağlantı çizgilerinin rengi. */
  color?: string;
  locale?: Intl.LocalesArgument;
  /** Yalnızca görüntüleme. Kaydırma ve yakınlaştırma açık kalır; aşağıdaki seçenekleri geçersiz kılar. */
  readOnly?: boolean;
  /** Düğümler sürüklenerek taşınır. Varsayılan `true`. */
  draggable?: boolean;
  /** Bir bağlantı noktasından ötekine yeni bağlantı çizilir. Varsayılan `true`. */
  connectable?: boolean;
  /** Bağlantı boş alana bırakılınca bağlı yeni bir düğüm eklenir. Varsayılan `true`. */
  creatable?: boolean;
  /** Var olan bağlantı ucundan tutulup başka bir noktaya taşınır. Varsayılan `true`. */
  reconnectable?: boolean;
  /** Tutulan bağlantı boş alana bırakılınca silinir; `reconnectable` ister. Varsayılan `true`. */
  disconnectable?: boolean;
};

/** `(nodeClick)` olayının verdiği nesne. */
export interface IDiagramNodeClick<N extends NodeData = NodeData> {
  node: N;
  event: PointerEvent;
}

interface IProps<N extends NodeData = NodeData> {
  /** Taşıma ve ekleme sonrası güncellenir (`[(nodes)]`). */
  nodes: N[];
  /** Bağlama, taşıma ve silme sonrası güncellenir (`[(edges)]`). */
  edges: EdgeData[];
  /** Düğümün içeriği: `<ng-template let-node>` ya da metin dönen fonksiyon; verilmezse `node.data` yazılır. */
  renderNode?: HarRender<N>;
  config?: Config;
}

export default IProps;
