export type DateRange = { from: Date | null; to: Date | null };
export type DateFiltersState = Record<string, DateRange>;
export type SelectFiltersState = Record<string, (string | null)[]>;
export type SelectedFiltersState = Record<string, Set<string | null>>;
