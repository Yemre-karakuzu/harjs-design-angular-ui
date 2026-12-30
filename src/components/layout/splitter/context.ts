import { InjectionToken, inject } from "@angular/core";
import type { Signal, TemplateRef } from "@angular/core";
import type { SplitterSize } from "./helpers";

/** Paneller ekrandaki sıralarıyla (0'dan başlar) seçilir. */
export interface ISplitterContext {
  sizes: Signal<SplitterSize[]>;
  collapsed: Signal<boolean[]>;
  collapse: (index: number) => void;
  expand: (index: number) => void;
  toggle: (index: number) => void;
  reset: () => void;
}

export const HAR_SPLITTER_CONTEXT = new InjectionToken<ISplitterContext>("HAR_SPLITTER_CONTEXT");

/** Panelin ekrandaki hali; Splitter hesaplar, panel kendi elemanına uygular. */
export interface ISplitterPanelView {
  id: string;
  flex: string;
  isCollapsed: boolean;
  isHidden: boolean;
  hasHandle: boolean;
}

export interface ISplitterLayout {
  handleTemplate: Signal<TemplateRef<unknown> | undefined>;
  getPanelView: (panel: object) => ISplitterPanelView | undefined;
}

export const HAR_SPLITTER_LAYOUT = new InjectionToken<ISplitterLayout>("HAR_SPLITTER_LAYOUT");

/** Splitter'ın içindeki bir bileşenden panelleri okur ve yönetir. */
export const useSplitter = () => {
  const context = inject(HAR_SPLITTER_CONTEXT, { optional: true });

  if (!context) throw new Error("useSplitter must be used within a Splitter");

  return context;
};
