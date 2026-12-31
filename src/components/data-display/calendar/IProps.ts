import type { HarRender, View } from "../../../libs/infrastructure/types";

export type CalendarEvent = {
  start: Date;
  end: Date;
};

export type CalendarConfig = {
  locale?: Intl.LocalesArgument;
  /** Haftanın ilk günü (0: Pazar). Varsayılan: 1 (Pazartesi). */
  weekStartsOn?: number;
};

/** `(eventClick)` olayının verdiği nesne. */
export interface ICalendarEventClick<T> {
  item: T & CalendarEvent;
  index: number;
}

interface IProps<T> {
  /** Etkinliği tanıtan alan; renk ve anahtar bu değerden üretilir. */
  trackedBy: keyof (T & CalendarEvent);
  data: (T & CalendarEvent)[];
  /** Etkinliğin görünümü: `<ng-template let-item let-index="index">` ya da metin dönen fonksiyon. */
  renderItem?: HarRender<T & CalendarEvent, { index: number }>;
  /** Gösterilen tarih (`[(currentDate)]`). Varsayılan: bugün. */
  currentDate?: Date;
  /** Görünüm (`[(view)]`). Varsayılan: `Week`. */
  view?: View;
  height?: string | number;
  config?: CalendarConfig;
}

export default IProps;
