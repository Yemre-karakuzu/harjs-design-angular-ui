import { computed } from "@angular/core";
import type { SearchedParam, Sort } from "../IProps";
import { DeepSearch, SortRows } from "../filter/query";
import type { TableColumnProps } from "../../../../libs/infrastructure/types";

type Options<T extends object> = {
  data: () => T[];
  columns: () => TableColumnProps<T>[];
  search: () => SearchedParam | null;
  sort: () => Sort<T>[];
  isServerSide: () => boolean;
  pagination: () => { totalRecords: number } | undefined;
  currentPage: () => number;
  perPage: () => number;
};

/** Ekrana çizilecek satırlar. Sunucu modunda veri olduğu gibi kalır. */
const useTableQuery = <T extends object>(options: Options<T>) => {
  // variables
  const filtered = computed(() => {
    const search = options.search();
    if (options.isServerSide() || !search || Object.keys(search).length === 0) return options.data();
    return options.data().filter((item) => DeepSearch(item, search, options.columns()));
  });

  const sorted = computed(() =>
    options.isServerSide() ? filtered() : SortRows(filtered(), options.sort(), options.columns()),
  );

  const totalRecords = computed(() =>
    options.isServerSide() ? (options.pagination()?.totalRecords ?? options.data().length) : sorted().length,
  );

  const rows = computed(() => {
    if (!options.pagination() || options.isServerSide()) return sorted();

    // Satır silinince son sayfa boşalabilir; Pagination gibi var olan son sayfa gösterilir
    const perPage = options.perPage();
    const pageCount = Math.max(1, Math.ceil(sorted().length / perPage));
    const start = (Math.min(Math.max(options.currentPage(), 1), pageCount) - 1) * perPage;
    return sorted().slice(start, start + perPage);
  });

  return { rows, totalRecords };
};

export default useTableQuery;
