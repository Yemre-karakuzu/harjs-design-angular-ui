class STYLE {
  /** Sayıyı piksele çevirir; React'in sayısal style değerlerine kendiliğinden eklediği `px`. Verilmeyen değer `null` olur. */
  public ToLength = (value?: string | number | null): string | null =>
    typeof value === "number" ? `${value}px` : (value ?? null);
}

export default new STYLE();
