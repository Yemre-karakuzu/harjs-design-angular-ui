import { IsSubrowBranchEnd } from "../Helpers";

/** Tablo gövdesinde alt alta çizilecek tek satır; açık alt satırlar üst satırının hemen ardından gelir. */
export type TableLine<T> = {
  /** `row` ana satır, `subrow` alt satır, `content` açılan satırın tek hücrelik içeriğidir. */
  kind: "row" | "subrow" | "content";
  /** Açık satırların tutulduğu, üst satırları da içeren anahtar. */
  key: string;
  /** Satırın kendi anahtarı. */
  id: string;
  item: T;
  index: number;
  /** Ana satırda 0, alt satırlarda 1'den başlar. */
  level: number;
  paddingLeft?: string;
  isBranchEnd: boolean;
  hasExpandedChildren: boolean;
};

type Options<T> = {
  trackBy?: (item: T) => string;
  selector: string;
  openRows: Record<string, boolean>;
  /** Açılan satırın altında alt satırlar yerine tek hücrelik içerik çizilir. */
  hasContent: boolean;
  isTreeView: boolean;
};

export const GetSubitems = <T extends object>(item: T, selector: string): unknown =>
  (item as Record<string, unknown>)[selector];

/** Açık alt satırları üst satırlarının altına dizer. */
export const BuildTableLines = <T extends object>(rows: readonly T[], options: Options<T>): TableLine<T>[] => {
  const { trackBy, selector, openRows, hasContent, isTreeView } = options;
  const isOpen = (item: T, key: string) => Boolean(openRows[key] && GetSubitems(item, selector));

  const buildSubrows = (parent: T, parentKey: string, level: number, depth: number): TableLine<T>[] => {
    const shared = { level, paddingLeft: isTreeView ? undefined : `${depth * 1.75}rem` };
    if (hasContent) {
      return [
        {
          ...shared,
          kind: "content",
          key: `${parentKey}-content`,
          id: parentKey,
          item: parent,
          index: 0,
          isBranchEnd: false,
          hasExpandedChildren: false,
        },
      ];
    }

    const items = GetSubitems(parent, selector);
    if (!Array.isArray(items)) return [];

    return (items as T[]).flatMap((item, index) => {
      const id = trackBy?.(item) ?? `sub-${index}`;
      const key = `${parentKey}.${id}`;
      const hasExpandedChildren = isOpen(item, key);
      const line: TableLine<T> = {
        ...shared,
        kind: "subrow",
        key,
        id,
        item,
        index,
        isBranchEnd: IsSubrowBranchEnd(index, items.length, hasExpandedChildren),
        hasExpandedChildren,
      };

      return [line, ...(hasExpandedChildren ? buildSubrows(item, key, level + 1, depth + 0.75) : [])];
    });
  };

  return rows.flatMap((item, index) => {
    const id = trackBy?.(item) ?? String(index);
    const line: TableLine<T> = {
      kind: "row",
      key: id,
      id,
      item,
      index,
      level: 0,
      paddingLeft: "1rem",
      isBranchEnd: false,
      hasExpandedChildren: isOpen(item, id),
    };

    return [line, ...(line.hasExpandedChildren ? buildSubrows(item, id, 1, 1.5) : [])];
  });
};
