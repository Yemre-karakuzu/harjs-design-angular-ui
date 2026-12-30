type Position = "center" | "start" | "end" | "flex-start" | "flex-end";
type Distribution = "space-between" | "space-around" | "space-evenly" | "stretch";
type Text = string & {};

/** React'teki `CSSProperties` alanlarının karşılığı: bilinen değerler tamamlanır, diğer CSS metinleri de kabul edilir. */
export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse" | Text;
export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse" | Text;
export type JustifyContent = Position | Distribution | "left" | "right" | "normal" | Text;
export type AlignContent = Position | Distribution | "baseline" | "normal" | Text;
export type AlignItems = Position | "stretch" | "baseline" | "normal" | Text;
export type AutoFlow = "row" | "column" | "dense" | "row dense" | "column dense" | Text;

/** Sayılar piksel sayılır. */
export type Length = string | number;
