interface IProps {
  /** Gösterilen sayfa; 1'den başlar, `[(currentPage)]` ile bağlanır. */
  currentPage: number;
  /** Sayfa boyutu; `[(perPage)]` ile bağlanır. Verilmezse `HarConfigService` değeri kullanılır. */
  perPage?: number;
  totalRecords: number;
  locale?: string;
  showTotal?: boolean;
  showQuickJumper?: boolean;
  /** İlk ve son sayfa düğmelerini gösterir. */
  showFirstLast?: boolean;
  loading?: boolean;
}

/** `(pageChange)` olayının verdiği yeni sayfa ve sayfa boyutu. */
export interface IPageChange {
  page: number;
  perPage: number;
}

export default IProps;
