import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { ISplitterPanelConfig } from "./IProps";
import "../../../assets/css/components/layout/splitter/styles.css";
import { HarSplitterPanel } from "./Panel";
import { HAR_SPLITTER_CONTEXT, HAR_SPLITTER_LAYOUT } from "./context";
import type { ISplitterContext, ISplitterLayout, ISplitterPanelView } from "./context";
import {
  getHandleRange,
  isAbsolute,
  isCollapsedAt,
  isSameSize,
  moveHandle,
  resolvePanels,
  setPanelSize,
  toPercent,
  toSize,
} from "./helpers";
import type { SplitterMetrics, SplitterPanelState, SplitterSize } from "./helpers";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISplitterLocale from "../../../libs/core/application/locales/splitter/ISplitterLocale";
import SplitterEN from "../../../libs/core/application/locales/splitter/en";
import SplitterTR from "../../../libs/core/application/locales/splitter/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import type { HarContent } from "../../../libs/infrastructure/types";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

/** Etkileşim anında ölçülen durum; sürükleme boyunca başlangıçtaki hali kullanılır. */
interface ISnapshot {
  panels: SplitterPanelState[];
  /** Pikselle ölçülen, yani alan değişince ölçüsünü koruyan paneller. */
  absolute: boolean[];
  metrics?: SplitterMetrics;
}

interface IDrag extends ISnapshot {
  handle: number;
  pointerId: number;
  start: number;
  direction: 1 | -1;
  sizes: number[];
  moved: boolean;
}

/** Ölçünün saklandığı anahtar: panelin `id` değeri, verilmediyse kendisi. */
type PanelKey = string | HarSplitterPanel;

interface IView {
  elements: readonly HarSplitterPanel[];
  keys: PanelKey[];
  configs: ISplitterPanelConfig[];
  defaults: (SplitterSize | undefined)[];
  values: (SplitterSize | undefined)[];
  panels: SplitterPanelState[];
  needsMetrics: boolean;
}

const SHIFT_MULTIPLIER = 10;

const isSameList = <T>(a: T[], b: T[]) => a.length === b.length && a.every((value, index) => value === b[index]);

/**
 * @example
 * ```html
 * <har-splitter>
 *   <har-splitter-panel [config]="{ defaultSize: '240px' }">Liste</har-splitter-panel>
 *   <har-splitter-panel>Ayrıntı</har-splitter-panel>
 * </har-splitter>
 * ```
 */
@Component({
  selector: "har-splitter",
  imports: [HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: HAR_SPLITTER_LAYOUT, useExisting: forwardRef(() => HarSplitter) },
    { provide: HAR_SPLITTER_CONTEXT, useFactory: () => inject(HarSplitter).context },
  ],
  host: { "[class]": "_splitterClassName()" },
  template: `
    <ng-content />

    <ng-template #handle let-panel>
      @let index = view().elements.indexOf(panel);
      @if (getHandle(index); as state) {
        <div
          class="handle"
          [class.has-line]="config()?.handle?.line ?? true"
          [class.is-active]="activeHandle() === index"
          [class.is-disabled]="state.isDisabled"
          role="separator"
          [attr.tabindex]="state.isDisabled ? null : 0"
          [attr.aria-disabled]="state.isDisabled || null"
          [attr.aria-label]="state.label"
          [attr.aria-controls]="state.controls"
          [attr.aria-orientation]="isHorizontal() ? 'vertical' : 'horizontal'"
          [attr.aria-valuenow]="state.now"
          [attr.aria-valuemin]="state.min"
          [attr.aria-valuemax]="state.max"
          (pointerdown)="handlePointerDown($event, index)"
          (pointermove)="handlePointerMove($event)"
          (lostpointercapture)="handlePointerEnd($event)"
          (keydown)="handleKeyDown($event, index)"
          (dblclick)="handleDoubleClick(index)"
        >
          @if (grip() !== false && !state.isDisabled) {
            <span class="grip"
              >@if (grip() === true) {<svg harIcon="GripVertical" [size]="12"></svg>} @else {<ng-container
                [ngTemplateOutlet]="CONTENT.Template(grip())"
              />{{ gripText() }}}</span
            >
          }
        </div>
      }
    </ng-template>
  `,
})
export class HarSplitter implements ISplitterLayout {
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("primary");
  readonly border = input<IProps["border"]>({ radius: "8" });
  readonly orientation = input<IProps["orientation"]>("horizontal");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly sizes = input<IProps["sizes"]>();
  readonly config = input<IProps["config"]>();
  readonly sizesChange = output<SplitterSize[]>();
  readonly resizeStart = output<SplitterSize[]>();
  readonly resizeEnd = output<SplitterSize[]>();

  // refs
  private readonly _root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly handleTemplate = viewChild("handle", { read: TemplateRef });
  private readonly _panels = contentChildren(HarSplitterPanel);
  /** Daraltılan panelin açılınca döneceği ölçü. */
  private readonly _expanded = new Map<PanelKey, SplitterSize>();
  private _drag: IDrag | null = null;
  protected readonly _splitterClassName = computed(() =>
    [
      "har-splitter",
      ...Utils.GetClassName(this.variant(), undefined, this.color(), this.border()),
      `is-${this.orientation()}`,
      this.activeHandle() !== null ? "is-dragging" : undefined,
      this.disabled() ? "is-disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  // states
  private readonly uncontrolled = signal<ReadonlyMap<PanelKey, SplitterSize>>(new Map());
  private readonly metrics = signal<SplitterMetrics | undefined>(undefined);
  protected readonly activeHandle = signal<number | null>(null);

  // hooks
  private readonly uid = UID.Next("har-splitter");
  private readonly t = useTranslation<ISplitterLocale>(() => String(this.config()?.locale ?? "tr"), {
    tr: SplitterTR,
    en: SplitterEN,
  }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly isHorizontal = computed(() => this.orientation() !== "vertical");
  protected readonly grip = computed(() => this.config()?.handle?.grip ?? true);
  protected readonly gripText = computed(() => CONTENT.Text(this.grip() as HarContent));

  protected readonly view = computed<IView>(() => {
    const elements = this._panels();
    const controlled = this.sizes();
    const uncontrolled = this.uncontrolled();
    const keys = elements.map((panel) => panel.id() ?? panel);
    const configs = elements.map((panel) => panel.config() ?? {});
    const defaults = configs.map((config) => config.defaultSize);
    const values = keys.map(
      (key, index) => (controlled ? controlled[index] : uncontrolled.get(key)) ?? defaults[index],
    );

    return {
      elements,
      keys,
      configs,
      defaults,
      values,
      panels: resolvePanels(configs, values, this.metrics()),
      // Yalnız yüzde kullanılıyorsa ölçüm gerekmez
      needsMetrics: [
        ...values,
        ...configs.flatMap((config) => [config.minSize, config.maxSize, config.collapsedSize]),
      ].some(isAbsolute),
    };
  });

  /** `useSplitter` ile okunan değerler. */
  readonly context: ISplitterContext = {
    // Değer değişmediyse okuyan bileşenler yeniden çizilmez
    sizes: computed(
      () => {
        const view = this.view();
        const absolute = this.getAbsolute(view, view.panels);
        return view.panels.map((panel, index) =>
          panel.collapsed ? (view.configs[index].collapsedSize ?? 0) : toSize(panel.size, absolute[index], this.metrics()),
        );
      },
      { equal: isSameList },
    ),
    collapsed: computed(() => this.view().panels.map((panel) => panel.collapsed), { equal: isSameList }),
    collapse: (index) => this.collapse(index),
    expand: (index) => this.expand(index),
    toggle: (index) => this.toggle(index),
    reset: () => this.reset(),
  };

  constructor() {
    // hooks
    const destroyRef = inject(DestroyRef);

    // variables
    const count = computed(() => this.view().elements.length);
    const needsMetrics = computed(() => this.view().needsMetrics);

    // effects
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.updateMetrics());
      observer.observe(this._root);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    // Yalnız yön ya da panel sayısı değişince yeniden ölçülür, kapsayıcının değişimini ResizeObserver bildirir
    afterRenderEffect(() => {
      count();
      needsMetrics();
      this.isHorizontal();
      untracked(() => this.updateMetrics());
    });

    // Sürüklenen tutamak DOM'dan kalkarsa bırakma olayı gelmez; sürükleme burada sonlanır
    afterRenderEffect(() => {
      count();
      this._drag = null;
      this.activeHandle.set(null);
    });
  }

  // methods -> Panel
  getPanelView(panel: object): ISplitterPanelView | undefined {
    const view = this.view();
    const index = view.elements.indexOf(panel as HarSplitterPanel);
    if (index < 0) return undefined;

    return {
      id: this.getPanelId(index),
      flex: this.getPanelFlex(view, index),
      isCollapsed: view.panels[index].collapsed,
      isHidden: view.panels[index].size <= 0,
      hasHandle: index < view.elements.length - 1,
    };
  }

  collapse(index: number) {
    const snapshot = this.takeSnapshot();
    const panel = snapshot.panels[index];
    if (!panel?.collapsible || panel.collapsed) return;

    this.applyOnce(snapshot, setPanelSize(snapshot.panels, index, panel.collapsedSize));
  }

  expand(index: number) {
    const { keys, defaults } = this.view();
    const snapshot = this.takeSnapshot();
    const panel = snapshot.panels[index];
    if (!panel?.collapsed) return;

    const previous = toPercent(this._expanded.get(keys[index]) ?? defaults[index], snapshot.metrics);
    const target = previous !== undefined && !isCollapsedAt(panel, previous) ? previous : 100 / snapshot.panels.length;
    this.applyOnce(snapshot, setPanelSize(snapshot.panels, index, Math.min(panel.max, Math.max(panel.min, target))));
  }

  toggle(index: number) {
    if (this.view().panels[index]?.collapsed) this.expand(index);
    else this.collapse(index);
  }

  /** Bütün panelleri `defaultSize` ölçüsüne döndürür. */
  reset() {
    const { configs, defaults } = this.view();
    const snapshot = this.takeSnapshot();
    const target = resolvePanels(configs, defaults, snapshot.metrics);

    this._expanded.clear();
    this.applyOnce(
      { ...snapshot, absolute: defaults.map(isAbsolute) },
      target.map((panel) => panel.size),
    );
  }

  // methods
  private getPanelId(index: number) {
    return this.view().elements[index].id() ?? `${this.uid}-panel-${index}`;
  }

  private getPanelFlex({ values, panels, needsMetrics }: IView, index: number) {
    const value = values[index];
    // Ölçümden önce (SSR) sabit birimler doğrudan CSS'e yazılır ki ilk görünüm kaymasın
    if (needsMetrics && !this.metrics()) {
      if (value === undefined) return "1 1 0%";
      if (isAbsolute(value)) return `0 1 ${value}`;
      if (values.some((entry) => entry === undefined)) return `0 1 ${toPercent(value)}%`;
    }
    return `${panels[index].size} 1 0%`;
  }

  protected getHandle(index: number) {
    const { panels } = this.view();
    if (index < 0 || index >= panels.length - 1) return null;

    const range = getHandleRange(panels, index);
    const label = this.config()?.texts?.handle;

    return {
      isDisabled: this.isHandleDisabled(index),
      label: typeof label === "function" ? label(index) : (label ?? this.t("Splitter.Handle", index + 1)),
      controls: this.getPanelId(index),
      now: Math.round(panels[index].size),
      min: Math.round(range.min),
      max: Math.round(range.max),
    };
  }

  // Daraltılmış panelin birimi `collapsedSize` değerinden değil, açık halinden okunur
  private getAbsolute({ keys, defaults, values }: IView, panels: SplitterPanelState[]) {
    return panels.map((panel, index) =>
      isAbsolute(panel.collapsed ? (this._expanded.get(keys[index]) ?? defaults[index]) : values[index]),
    );
  }

  private measure(): SplitterMetrics | undefined {
    const available = Array.from(this._root.children)
      .filter((element) => element.classList.contains("panel"))
      .reduce((total, element) => {
        const rect = element.getBoundingClientRect();
        return total + (this.isHorizontal() ? rect.width : rect.height);
      }, 0);
    // Gizli bir kapsayıcıda (ör. kapalı sekme) ölçü yoktur
    if (available <= 0) return undefined;

    return {
      available: Math.round(available * 100) / 100,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
      vw: window.innerWidth,
      vh: window.innerHeight,
    };
  }

  private updateMetrics() {
    if (!this.view().needsMetrics) return;

    const next = this.measure();
    const previous = this.metrics();
    if (!next) return;
    if (
      previous?.available === next.available &&
      previous.rem === next.rem &&
      previous.vw === next.vw &&
      previous.vh === next.vh
    ) {
      return;
    }
    this.metrics.set(next);
  }

  private takeSnapshot(): ISnapshot {
    const view = this.view();
    const metrics = this.measure();
    const panels = resolvePanels(view.configs, view.values, metrics);
    return { panels, absolute: this.getAbsolute(view, panels), metrics };
  }

  private toValues(next: number[], snapshot: ISnapshot): SplitterSize[] {
    const { configs } = this.view();
    return next.map((size, index) =>
      isCollapsedAt(snapshot.panels[index], size)
        ? (configs[index].collapsedSize ?? 0)
        : toSize(size, snapshot.absolute[index], snapshot.metrics),
    );
  }

  private commit(previous: number[], next: number[], snapshot: ISnapshot) {
    const { keys, elements } = this.view();
    const nextValues = this.toValues(next, snapshot);
    const changes = snapshot.panels.flatMap((panel, index) => {
      const before = isCollapsedAt(panel, previous[index]);
      const after = isCollapsedAt(panel, next[index]);
      if (after && !panel.collapsed) {
        this._expanded.set(keys[index], toSize(panel.size, snapshot.absolute[index], snapshot.metrics));
      }
      return before === after ? [] : [{ index, collapsed: after }];
    });

    if (!this.sizes()) {
      const merged = new Map(this.uncontrolled());
      nextValues.forEach((value, index) => merged.set(keys[index], value));
      this.uncontrolled.set(merged);
    }
    this.sizesChange.emit(nextValues);
    changes.forEach(({ index, collapsed }) => elements[index].collapse.emit(collapsed));
  }

  /** Sürükleme dışındaki değişiklikler tek adımda başlar ve biter. */
  private applyOnce(snapshot: ISnapshot, next: number[]) {
    const current = snapshot.panels.map((panel) => panel.size);
    if (next.every((size, index) => isSameSize(size, current[index]))) return;

    this.resizeStart.emit(this.toValues(current, snapshot));
    this.commit(current, next, snapshot);
    this.resizeEnd.emit(this.toValues(next, snapshot));
  }

  private isHandleDisabled(handle: number) {
    const { panels } = this.view();
    return this.disabled() || panels[handle].locked || panels[handle + 1].locked;
  }

  private getDirection(): 1 | -1 {
    return this.isHorizontal() && getComputedStyle(this._root).direction === "rtl" ? -1 : 1;
  }

  protected handlePointerDown(event: PointerEvent, handle: number) {
    if (event.button !== 0 || this._drag || this.isHandleDisabled(handle)) return;

    const snapshot = this.takeSnapshot();
    if (!snapshot.metrics) return;

    // İşaretçi tutamağın ya da bir iframe'in üstüne geçse de olaylar buraya gelmeye devam eder
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this._drag = {
      ...snapshot,
      handle,
      pointerId: event.pointerId,
      start: this.isHorizontal() ? event.clientX : event.clientY,
      direction: this.getDirection(),
      sizes: snapshot.panels.map((panel) => panel.size),
      moved: false,
    };
    this.activeHandle.set(handle);
  }

  protected handlePointerMove(event: PointerEvent) {
    const drag = this._drag;
    // Sürüklerken panel eklenir ya da kaldırılırsa başlangıç ölçüleri geçersiz kalır
    if (!drag?.metrics || drag.pointerId !== event.pointerId || drag.panels.length !== this.view().panels.length) {
      return;
    }

    const distance = ((this.isHorizontal() ? event.clientX : event.clientY) - drag.start) * drag.direction;
    const next = moveHandle(drag.panels, drag.handle, (distance / drag.metrics.available) * 100, true);
    if (next.every((size, index) => isSameSize(size, drag.sizes[index]))) return;

    if (!drag.moved) this.resizeStart.emit(this.toValues(drag.sizes, drag));
    this.commit(drag.sizes, next, drag);
    drag.sizes = next;
    drag.moved = true;
  }

  protected handlePointerEnd(event: PointerEvent) {
    const drag = this._drag;
    if (!drag || drag.pointerId !== event.pointerId) return;

    this._drag = null;
    this.activeHandle.set(null);
    if (drag.moved && drag.panels.length === this.view().panels.length) {
      this.resizeEnd.emit(this.toValues(drag.sizes, drag));
    }
  }

  protected handleKeyDown(event: KeyboardEvent, handle: number) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    if (this._drag || this.isHandleDisabled(handle)) return;

    const horizontal = this.isHorizontal();
    const snapshot = this.takeSnapshot();
    const { panels } = snapshot;
    const range = getHandleRange(panels, handle);
    const { size } = panels[handle];
    const step =
      (toPercent(this.config()?.keyboardStep ?? 1, snapshot.metrics) ?? 1) * (event.shiftKey ? SHIFT_MULTIPLIER : 1);

    switch (event.key) {
      case horizontal ? "ArrowLeft" : "ArrowUp":
        this.applyOnce(snapshot, moveHandle(panels, handle, -step * this.getDirection(), false));
        break;
      case horizontal ? "ArrowRight" : "ArrowDown":
        this.applyOnce(snapshot, moveHandle(panels, handle, step * this.getDirection(), false));
        break;
      case "Home":
        this.applyOnce(snapshot, moveHandle(panels, handle, range.min - size, true));
        break;
      case "End":
        this.applyOnce(snapshot, moveHandle(panels, handle, range.max - size, false));
        break;
      case "Enter":
        if (panels[handle].collapsible) this.toggle(handle);
        else if (panels[handle + 1].collapsible) this.toggle(handle + 1);
        else return;
        break;
      default:
        return;
    }

    event.preventDefault();
  }

  protected handleDoubleClick(handle: number) {
    if (this.config()?.resetOnDoubleClick && !this.isHandleDisabled(handle)) this.reset();
  }
}
