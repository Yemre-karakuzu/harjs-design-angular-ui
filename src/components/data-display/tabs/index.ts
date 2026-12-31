import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/tabs/styles.css";
import { clampIndex, getOverflow, readStoredIndex, writeStoredIndex } from "./helpers";
import { HarButton } from "../../form/button";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITabsLocale from "../../../libs/core/application/locales/tabs/ITabsLocale";
import TabsEN from "../../../libs/core/application/locales/tabs/en";
import TabsTR from "../../../libs/core/application/locales/tabs/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";

/** Bu mesafeden (px) kısa hareketler sürükleme değil, tıklama sayılır. */
const DRAG_THRESHOLD = 5;

@Component({
  selector: "har-tabs",
  imports: [HarButton, HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "'har-tabs is-' + orientation() + ' ' + variant()", "[attr.name]": "null" },
  template: `
    <ng-template #own><ng-content /></ng-template>
    <ng-template #start><svg [harIcon]="isHorizontal() ? 'CaretLeft' : 'ArrowUp'" [size]="16"></svg></ng-template>
    <ng-template #end><svg [harIcon]="isHorizontal() ? 'CaretRight' : 'ArrowDown'" [size]="16"></svg></ng-template>
    <ng-template #x><svg harIcon="X" [size]="12"></svg></ng-template>

    <div #tabList class="tabs" [class.is-overflow]="overflow().active">
      @if (overflow().active) {
        <button
          harButton
          class="nav start"
          variant="outlined"
          color="gray"
          size="sm"
          shape="circle"
          [border]="{ radius: 'full' }"
          [icon]="{ element: start }"
          [disabled]="!overflow().start"
          [attr.aria-label]="t(isHorizontal() ? 'Tabs.Scroll.Left' : 'Tabs.Scroll.Up')"
          (click)="scrollByPage(-1)"
        ></button>
        <button
          harButton
          class="nav end"
          variant="outlined"
          color="gray"
          size="sm"
          shape="circle"
          [border]="{ radius: 'full' }"
          [icon]="{ element: end }"
          [disabled]="!overflow().end"
          [attr.aria-label]="t(isHorizontal() ? 'Tabs.Scroll.Right' : 'Tabs.Scroll.Down')"
          (click)="scrollByPage(1)"
        ></button>
      }

      <div
        #container
        class="container"
        role="tablist"
        [attr.aria-orientation]="orientation()"
        (scroll)="measureOverflow()"
        (pointerdown)="handlePointerDown($event)"
        (keydown)="handleTabListKeyDown($event)"
      >
        @if (variant() === "underline" || variant() === "segmented") {
          <span #indicator class="indicator" [class.is-instant]="instant()" aria-hidden="true"></span>
        }
        @for (tab of tabs(); track tab.title + "-" + $index; let index = $index) {
          <div
            #item
            [id]="uid + '-tab-' + index"
            class="item"
            [class.is-active]="currentTab() === index"
            [class.is-disabled]="tab.disabled"
            role="tab"
            [attr.tabindex]="currentTab() === index ? 0 : -1"
            [attr.aria-selected]="currentTab() === index"
            [attr.aria-controls]="uid + '-panel'"
            [attr.aria-disabled]="tab.disabled || null"
            (click)="handleTabClick(index)"
            (keydown)="handleTabKeyDown($event, index)"
          >
            @if (tab.icon?.position !== "end") {
              <ng-container [ngTemplateOutlet]="graphic" [ngTemplateOutletContext]="{ $implicit: tab.icon?.element }" />
            }
            <span class="label">{{ tab.title }}</span>
            @if (tab.icon?.position === "end") {
              <ng-container [ngTemplateOutlet]="graphic" [ngTemplateOutletContext]="{ $implicit: tab.icon?.element }" />
            }
            @if (tab.config?.canBeClosed) {
              <button
                harButton
                class="close"
                variant="borderless"
                color="gray"
                size="xs"
                shape="circle"
                [border]="{ radius: 'full' }"
                [icon]="{ element: x }"
                [attr.aria-label]="t('Tabs.Close', tab.title)"
                (click)="$event.stopPropagation(); close.emit(index)"
                (keydown)="$event.stopPropagation()"
              ></button>
            }
          </div>
        }
      </div>
    </div>

    <ng-template #graphic let-element>
      @if (element) {
        <span class="icon">
          <ng-container [ngTemplateOutlet]="CONTENT.Template(element)" />
          @if (CONTENT.IconName(element); as name) {
            <svg [harIcon]="name" [size]="16"></svg>
          } @else {
            {{ CONTENT.Text(element) }}
          }
        </span>
      }
    </ng-template>

    <div class="content" role="tabpanel" [id]="uid + '-panel'" [attr.aria-labelledby]="uid + '-tab-' + currentTab()">
      @if (tabs()[currentTab()]; as active) {
        @let panel = active.content ?? content() ?? own;
        <ng-container
          [ngTemplateOutlet]="CONTENT.Template(panel)"
          [ngTemplateOutletContext]="{ $implicit: active, index: currentTab(), errors: _errors() }"
        />{{ CONTENT.Text(panel) }}
      }
    </div>
  `,
})
export class HarTabs {
  readonly name = input.required<IProps["name"]>();
  readonly tabs = input.required<IProps["tabs"]>();
  readonly activeTab = input<IProps["activeTab"]>();
  readonly defaultActiveTab = input<IProps["defaultActiveTab"]>();
  readonly variant = input<IProps["variant"]>("underline");
  readonly orientation = input<IProps["orientation"]>("horizontal");
  readonly content = input<IProps["content"]>();
  readonly config = input<IProps["config"]>();
  /** har-drawer, doğrulama hatalarını sekme içeriğine buradan geçirir. */
  readonly _errors = input<Record<string, string | undefined>>({});

  readonly activeTabChange = output<number>();
  /** `config.canBeClosed` açık bir sekmenin kapat düğmesine basıldığında. Listeden çıkarmak üst bileşene aittir. */
  readonly close = output<number>();

  // refs
  private readonly _tabs = viewChild.required<ElementRef<HTMLElement>>("tabList");
  private readonly _container = viewChild.required<ElementRef<HTMLElement>>("container");
  private readonly _indicator = viewChild<ElementRef<HTMLElement>>("indicator");
  private readonly _items = viewChildren<ElementRef<HTMLElement>>("item");
  private _hasDragged = false;
  private _stopDrag: (() => void) | undefined;

  // states
  /** Kullanıcının seçtiği ya da saklanan sekme; seçilene kadar `defaultActiveTab` geçerlidir. */
  private readonly selected = signal<number | null>(null);
  protected readonly overflow = signal({ active: false, start: false, end: false });
  protected readonly instant = signal(true);

  // hooks
  protected readonly uid = UID.Next("har-tabs");
  protected readonly t = useTranslation<ITabsLocale>(() => this.config()?.locale, { tr: TabsTR, en: TabsEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly isHorizontal = computed(() => this.orientation() !== "vertical");
  protected readonly currentTab = computed(() =>
    clampIndex(this.activeTab() ?? this.selected() ?? this.defaultActiveTab() ?? 0, this.tabs().length),
  );

  constructor() {
    // hooks
    const destroyRef = inject(DestroyRef);

    // effects
    // İlk yerleşim geçişsiz yapılır; sonraki sekme değişimleri kayarak gelir
    afterNextRender(() => {
      const observer = new ResizeObserver(() => {
        this.measureOverflow();
        this.placeIndicator();
      });
      observer.observe(this._container().nativeElement);
      observer.observe(this._tabs().nativeElement);
      window.addEventListener("resize", this.measureOverflow);
      const frame = window.requestAnimationFrame(() => this.instant.set(false));

      destroyRef.onDestroy(() => {
        observer.disconnect();
        window.removeEventListener("resize", this.measureOverflow);
        window.cancelAnimationFrame(frame);
        this._stopDrag?.();
      });
    });

    // Saklanan sekme sunucuda bilinemez; ilk render'dan sonra ve ad değişince okunur
    afterRenderEffect(() => {
      const name = this.name();
      untracked(() => {
        const stored = this.activeTab() === undefined ? readStoredIndex(name, this.tabs().length) : null;
        if (stored !== null) this.selected.set(stored);
      });
    });

    // Seçili sekme listeden kalkınca son sekmeye geç
    effect(() => {
      const { length } = this.tabs();
      untracked(() => {
        const selected = this.selected();
        if (this.activeTab() !== undefined || length === 0 || selected === null || selected < length) return;
        this.selected.set(length - 1);
        writeStoredIndex(this.name(), length - 1);
      });
    });

    afterRenderEffect(() => {
      const current = this.currentTab();
      this._items();
      this._indicator();
      this.variant();
      this.orientation();
      untracked(() => {
        this.placeIndicator();
        this.scrollToTab(current);
        this.measureOverflow();
      });
    });
  }

  // methods
  private selectTab(index: number) {
    const tab = this.tabs()[index];
    if (!tab || tab.disabled) return;

    if (this.activeTab() === undefined) {
      this.selected.set(index);
      writeStoredIndex(this.name(), index);
    }
    this.activeTabChange.emit(index);
  }

  protected readonly measureOverflow = () => {
    const container = this._container().nativeElement;
    const next = this.isHorizontal()
      ? getOverflow(container.scrollLeft, container.scrollWidth, container.clientWidth)
      : getOverflow(container.scrollTop, container.scrollHeight, container.clientHeight);
    const previous = this.overflow();
    if (next.active === previous.active && next.start === previous.start && next.end === previous.end) return;
    this.overflow.set(next);
  };

  private scrollToTab(index: number) {
    const container = this._container().nativeElement;
    const target = this._items()[index]?.nativeElement;
    if (!target) return;

    if (this.isHorizontal()) {
      const left = target.offsetLeft - container.offsetLeft;
      const right = left + target.offsetWidth;
      if (left < container.scrollLeft) container.scrollTo({ left, behavior: "smooth" });
      else if (right > container.scrollLeft + container.clientWidth)
        container.scrollTo({ left: right - container.clientWidth, behavior: "smooth" });
      return;
    }

    const top = target.offsetTop - container.offsetTop;
    const bottom = top + target.offsetHeight;
    if (top < container.scrollTop) container.scrollTo({ top, behavior: "smooth" });
    else if (bottom > container.scrollTop + container.clientHeight)
      container.scrollTo({ top: bottom - container.clientHeight, behavior: "smooth" });
  }

  // Caner: seçili göstergesi (underline çizgisi, segmented zemini) yeni sekmeye kayar.
  private placeIndicator() {
    const indicator = this._indicator()?.nativeElement;
    if (!indicator) return;

    const target = this._items()[this.currentTab()]?.nativeElement;
    if (!target) {
      indicator.style.opacity = "0";
      return;
    }

    const segmented = this.variant() === "segmented";
    const horizontal = segmented || this.isHorizontal();
    const vertical = segmented || !this.isHorizontal();

    // Yön ya da görünüm değişince önceki eksenden kalan ölçü silinir
    indicator.style.opacity = "1";
    indicator.style.left = horizontal ? `${target.offsetLeft}px` : "";
    indicator.style.width = horizontal ? `${target.offsetWidth}px` : "";
    indicator.style.top = vertical ? `${target.offsetTop}px` : "";
    indicator.style.height = vertical ? `${target.offsetHeight}px` : "";
  }

  // Oklar seçimi değiştirmez; görünür alanı kaydırır.
  protected scrollByPage(direction: -1 | 1) {
    const container = this._container().nativeElement;

    if (this.isHorizontal()) {
      container.scrollBy({ left: direction * Math.max(container.clientWidth * 0.72, 120), behavior: "smooth" });
      return;
    }

    container.scrollBy({ top: direction * Math.max(container.clientHeight * 0.72, 80), behavior: "smooth" });
  }

  protected handlePointerDown(event: PointerEvent) {
    const container = this._container().nativeElement;
    this._hasDragged = false;
    if (event.button !== 0 || !this.overflow().active) return;

    const horizontal = this.isHorizontal();
    const start = horizontal ? event.pageX : event.pageY;
    const scroll = horizontal ? container.scrollLeft : container.scrollTop;

    const handleMove = (moveEvent: PointerEvent) => {
      const walk = (horizontal ? moveEvent.pageX : moveEvent.pageY) - start;
      if (Math.abs(walk) > DRAG_THRESHOLD) this._hasDragged = true;
      if (horizontal) container.scrollLeft = scroll - walk;
      else container.scrollTop = scroll - walk;
    };

    this._stopDrag?.();
    const stop = () => {
      document.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerup", stop);
      this._stopDrag = undefined;
    };
    this._stopDrag = stop;

    document.addEventListener("pointermove", handleMove);
    document.addEventListener("pointerup", stop);
  }

  protected handleTabListKeyDown(event: KeyboardEvent) {
    const enabled = this.tabs().flatMap((tab, index) => (tab.disabled ? [] : [index]));
    if (enabled.length === 0) return;

    const position = Math.max(0, enabled.indexOf(this.currentTab()));
    const targets: Record<string, number> = {
      [this.isHorizontal() ? "ArrowLeft" : "ArrowUp"]: enabled[(position - 1 + enabled.length) % enabled.length],
      [this.isHorizontal() ? "ArrowRight" : "ArrowDown"]: enabled[(position + 1) % enabled.length],
      Home: enabled[0],
      End: enabled[enabled.length - 1],
    };

    const next = targets[event.key];
    if (next === undefined) return;

    event.preventDefault();
    this.selectTab(next);
    this.scrollToTab(next);
    this._items()[next]?.nativeElement.focus();
  }

  protected handleTabClick(index: number) {
    // Listeyi sürükleyip bırakmak altta kalan sekmeyi seçmesin
    if (!this._hasDragged) this.selectTab(index);
  }

  protected handleTabKeyDown(event: KeyboardEvent, index: number) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    this.selectTab(index);
  }
}
