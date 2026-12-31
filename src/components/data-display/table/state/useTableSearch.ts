import { DestroyRef, afterNextRender, inject, signal } from "@angular/core";
import type { FilterValue, NumberRangeValue, SearchedParam } from "../IProps";
import type { DateRangeValue } from "../../../form/date-picker/IProps";
import { FilterOperator } from "../../../../libs/infrastructure/shared/Enums";
import type { FilterDataType } from "../../../../libs/infrastructure/types";

const SEARCH_DELAY = 750;
const DATE_TYPES: (FilterDataType | undefined)[] = [
  "date",
  "datetime-local",
  "date-multiple",
  "datetime-local-multiple",
];
/** Aranacak metin istemeyen koşullar. */
export const VALUELESS_OPERATORS: readonly FilterOperator[] = [FilterOperator.Blank, FilterOperator.NotBlank];

type SearchValue = string | DateRangeValue | NumberRangeValue;

type Options = {
  isServerSide: () => boolean;
  /** Sunucu modunda arama uygulanınca, istemcide seçenek değişince çalışır. */
  onFirstPage: () => void;
  onResetPage: () => void;
  onServerSearch: (params: SearchedParam | null, operator?: FilterOperator) => void;
};

const isEmptyValue = (value: SearchValue) =>
  typeof value === "object" ? Object.values(value).every((edge) => edge === undefined || edge === "") : value === "";

/**
 * Sütun aramaları ve filtreleri. Değer alanlarda hemen görünür; sunucu modunda isteğe çevrilmesi yazma
 * bitene kadar bekletilir.
 */
const useTableSearch = ({ isServerSide, onFirstPage, onResetPage, onServerSearch }: Options) => {
  // refs
  let _timer: ReturnType<typeof setTimeout> | undefined;
  let _lastOperator: FilterOperator | undefined;

  // states
  const params = signal<SearchedParam | null>(null);
  // Filtre menüsünde seçilen koşul; arama metni henüz yazılmamış olabilir
  const operators = signal<Record<string, FilterOperator>>({});

  // methods
  const getParam = (key: string): FilterValue | undefined => {
    const param = params()?.[key];
    return Array.isArray(param) ? undefined : param;
  };

  const getOptions = (key: string): FilterValue[] => {
    const param = params()?.[key];
    return Array.isArray(param) ? param : [];
  };

  const getOperator = (key: string) => operators()[key] ?? FilterOperator.Contains;

  const setParam = (key: string, param: FilterValue | FilterValue[] | undefined) => {
    const next = { ...params() };
    if (param === undefined || (Array.isArray(param) && param.length === 0)) delete next[key];
    else next[key] = param;

    params.set(next);
    onResetPage();
  };

  const sendToServer = (delay: number) => {
    clearTimeout(_timer);

    const send = () => {
      onServerSearch(params(), _lastOperator);
      onFirstPage();
    };
    if (delay === 0) send();
    else _timer = setTimeout(send, delay);
  };

  const search = (key: string, value: SearchValue, dataType?: FilterDataType) => {
    const isNumberRange = typeof value === "object" && !("start" in value);
    const operator = isNumberRange ? FilterOperator.Between : getOperator(key);
    const isActive = !isEmptyValue(value) || VALUELESS_OPERATORS.includes(operator);

    setParam(key, isActive ? { value, operator } : undefined);
    if (isServerSide()) sendToServer(DATE_TYPES.includes(dataType) ? 0 : SEARCH_DELAY);
  };

  const setOperator = (key: string, operator: FilterOperator) => {
    operators.set({ ...operators(), [key]: operator });
    _lastOperator = operator;

    // Yazılı bir arama varsa ya da koşul metin istemiyorsa hemen uygulanır
    const current = getParam(key);
    if (current || VALUELESS_OPERATORS.includes(operator)) search(key, String(current?.value ?? ""));
  };

  const setOptions = (key: string, values: string[]) => {
    setParam(
      key,
      values.map((value) => ({ value, operator: FilterOperator.Equals })),
    );
    if (isServerSide()) sendToServer(0);
    else onFirstPage();
  };

  const toggleOption = (key: string, value: string, checked: boolean) => {
    const values = new Set(getOptions(key).map((option) => String(option.value)));
    if (checked) values.add(value);
    else values.delete(value);

    setOptions(key, [...values]);
  };

  /** Yalnız verilen sütunun filtresini sıfırlar. */
  const clear = (key: string) => {
    const next = { ...operators() };
    delete next[key];
    operators.set(next);

    setParam(key, undefined);
    if (isServerSide()) sendToServer(0);
  };

  const clearAll = () => {
    clearTimeout(_timer);
    params.set(null);
    operators.set({});
    _lastOperator = undefined;
    if (isServerSide()) onServerSearch(null);
  };

  // effects
  // Sunucu modunda ilk veriyi üst bileşen bu olayla ister
  afterNextRender(() => {
    if (isServerSide()) onServerSearch(null);
  });
  inject(DestroyRef).onDestroy(() => clearTimeout(_timer));

  return { params, getParam, getOptions, getOperator, search, setOperator, setOptions, toggleOption, clear, clearAll };
};

export type TableSearch = ReturnType<typeof useTableSearch>;
export default useTableSearch;
