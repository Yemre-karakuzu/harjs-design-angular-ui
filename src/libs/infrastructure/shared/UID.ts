class UID {
  // refs
  private _count = 0;

  /** Sayfada benzersiz kimlik üretir; React'teki `useId` karşılığı. */
  public Next = (name: string): string => `${name}-${++this._count}`;
}

export default new UID();
