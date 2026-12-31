type Length = string | number;

class STYLE {
  /** Sayıyı piksele çevirir; React'in sayısal style değerlerine kendiliğinden eklediği `px`. */
  public ToLength = (value?: Length | null): string | undefined =>
    typeof value === "number" ? `${value}px` : (value ?? undefined);

  /**
   * `gap`, `rowGap` ve `columnGap` değerlerini tek `gap` değerinde birleştirir.
   * Angular boş `row-gap` bağlamasını silerken `gap` değerini de bozduğu için üçü ayrı ayrı bağlanmaz.
   */
  public ToGap = (gap?: Length, rowGap?: Length, columnGap?: Length): string | undefined => {
    const base = this.ToLength(gap);
    if (rowGap == null && columnGap == null) return base;

    // Boşlukla ayrılmış iki değer; parantez içindeki boşluklar ayırıcı sayılmaz
    const [row = "normal", column = row] = base?.trim().split(/\s+(?![^(]*\))/) ?? [];
    return `${this.ToLength(rowGap) ?? row} ${this.ToLength(columnGap) ?? column}`;
  };

  /** Değeri olmayan alanları atar; `[style]` bağlamasında boş alan kısa yazımın (`flex`, `gap`) değerini siler. */
  public Compact = (styles: Record<string, string | number | null | undefined>): Record<string, string | number> =>
    Object.fromEntries(
      Object.entries(styles).filter((entry): entry is [string, string | number] => entry[1] != null),
    );
}

export default new STYLE();
