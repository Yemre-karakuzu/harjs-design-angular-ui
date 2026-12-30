import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import type { IKanbanBoardMove, IKanbanBoardRequest, KanbanBoardQuery } from "./IProps";
import "../../../assets/css/components/data-display/kanban-board/styles.css";
import { HarKanbanFilter } from "./filter";
import type { DateFiltersState, SelectFiltersState, SelectedFiltersState } from "./filter/types";
import {
  collectFilterMeta,
  columnsSignature,
  findMovedItem,
  mergeSelectFilters,
  normalizeHex,
  parseDragItem,
} from "./helpers";
import { HarDnD } from "../dnd";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IKanbanBoardLocale from "../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";
import KanbanBoardEN from "../../../libs/core/application/locales/kanban-board/en";
import KanbanBoardTR from "../../../libs/core/application/locales/kanban-board/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import UID from "../../../libs/infrastructure/shared/UID";
import type { KanbanBoardColumnProps } from "../../../libs/infrastructure/types";

type Board<T, C> = KanbanBoardColumnProps<T, C>;

const DROP_TARGET = "is-drop-target";
const DEFAULT_PER_PAGE = 10;
/** Sürüklerken panonun kenarına bu kadar yaklaşılınca yatay kaydırma başlar. */
const EDGE_THRESHOLD = 100;

/**
 * @example
 * ```html
 * <har-kanban-board [trackBy]="trackBy" [columns]="columns" [renderItem]="card" (itemMove)="save($event)" />
 * <ng-template #card let-task>{{ task.title }}</ng-template>
 * ```
 */
@Component({
  selector: "har-kanban-board",
  imports: [HarDnD, HarIcon, HarKanbanFilter, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Filtre satırı ve pano iki ayrı kök elemandır; ikisi de üst elemanın yerleşimine katılır
  host: { style: "display: contents" },
  template: `
    @if (config()?.filter) {
      <div
        harKanbanFilter
        [dateFilters]="dateFilters()"
        [selectFilters]="selectFilters()"
        [selectedFilters]="selectedFilters()"
        [t]="t"
        [locale]="locale()"
        (searched)="search.set($event)"
        (dateFiltersChange)="dateFilters.set($event)"
        (selectedFiltersChange)="selectedFilters.set($event)"
      ></div>
    }

    <div class="har-kanban-shell" [style.height]="height()">
      <div class="nav">
        @for (direction of DIRECTIONS; track direction) {
          <button
            type="button"
            [class]="direction"
            [class.is-visible]="scrollNav()[direction]"
            [attr.aria-label]="t(direction === 'left' ? 'KanbanBoard.Scroll.Previous' : 'KanbanBoard.Scroll.Next')"
            [disabled]="!scrollNav()[direction]"
            (mousedown)="startNavScroll(direction)"
            (mouseup)="stopNavScroll()"
            (mouseleave)="stopNavScroll()"
          >
            <svg
              [harIcon]="direction === 'left' ? 'ArrowLeft' : 'ArrowRight'"
              fill="currentColor"
              stroke="currentColor"
            ></svg>
          </button>
        }
      </div>

      <div
        #board
        class="har-kanban-board"
        role="region"
        [attr.aria-label]="t('KanbanBoard.Board.Label')"
        [attr.aria-describedby]="uid + '-hint'"
        [attr.aria-busy]="loading() || null"
        (scroll)="updateScrollNav()"
        (dragover)="handleBoardDragOver($event)"
        (dragleave)="handleBoardDragLeave($event)"
        (dragend)="handleDragEnd()"
        (drop)="handleDragEnd()"
      >
        <div [id]="uid + '-hint'" class="live">{{ t("KanbanBoard.Board.Hint") }}</div>
        <div class="live" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>

        <div class="columns">
          @for (column of boards(); track column.key) {
            <section
              class="column"
              [attr.aria-labelledby]="uid + '-' + column.key"
              [style.color]="normalizeHex(column.titleColor)"
              (dragover)="handleColumnDragOver($event, column)"
              (drop)="handleDrop($event, column.key)"
            >
              <header class="header">
                <span class="accent" aria-hidden="true"></span>
                <h4 [id]="uid + '-' + column.key">{{ column.title }}</h4>
                <span class="count">{{ column.items.length }}</span>
                @if (column.description) {
                  <p class="description">{{ column.description }}</p>
                }
              </header>

              <div
                class="items"
                (scroll)="handleColumnScroll($event, column.key)"
                (dragover)="handleItemsDragOver($event)"
                (dragleave)="handleItemsDragLeave($event)"
              >
                @if (column.items.length === 0 && !loading()) {
                  <div class="empty">{{ t("KanbanBoard.Column.Empty") }}</div>
                }

                @if (column.items.length === 0 && loading()) {
                  <div class="skeletons" aria-hidden="true">
                    <div class="skeleton"></div>
                    <div class="skeleton"></div>
                    <div class="skeleton"></div>
                  </div>
                } @else {
                  <ng-template #card let-item let-index="index">
                    <div class="item" (dragover)="handleItemDragOver($event, column, index)">
                      @let info = { index, column };
                      @let content = renderCard(item, index, column);
                      <ng-container
                        [ngTemplateOutlet]="CONTENT.Template(content)"
                        [ngTemplateOutletContext]="CONTENT.Scope(item, info)"
                      />{{ CONTENT.Text(content) }}
                    </div>
                  </ng-template>
                  <har-dnd
                    [data]="column.items"
                    [itemKey]="trackBy()"
                    [columnKey]="column.key"
                    [config]="{ handle: false }"
                    [renderItem]="card"
                    (dataChange)="handleColumnReorder(column, $event)"
                  />
                }

                @if (column.items.length > 0 && loading()) {
                  <div class="loading-more" [attr.aria-label]="t('KanbanBoard.Column.Loading')">
                    <span class="spinner"></span>
                  </div>
                }
              </div>
            </section>
          }
        </div>
      </div>
    </div>
  `,
})
export class HarKanbanBoard<T extends object, C = unknown> {
  readonly trackBy = input.required<IProps<T, C>["trackBy"]>();
  readonly columns = input.required<IProps<T, C>["columns"]>();
  readonly renderItem = input<IProps<T, C>["renderItem"]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly config = input<IProps<T, C>["config"]>();
  /** Kart başka sütuna ya da aynı sütunda başka sıraya bırakılınca çalışır. */
  readonly itemMove = output<IKanbanBoardMove<T, C>>();
  /** İlk çizimde, sütunun sonuna inilince ve filtre değişince çalışır. */
  readonly lazyLoad = output<IKanbanBoardRequest>();

  // refs
  private readonly _board = viewChild<ElementRef<HTMLElement>>("board");
  private _hover: { columnKey: string; index: number } | null = null;
  private _scrollInterval: ReturnType<typeof setInterval> | undefined;
  private _scrollFrame: number | null = null;
  private _scrollSpeed = 0;
  private _lastScrollTop: Record<string, number> = {};
  private _lastRequest = "";
  private _lastFilter: string | null = null;
  private _filterKeyMap: Record<string, PropertyKey> = {};

  // states
  // Sütunlar değişince pano yenilenir. Kartların yeri dışarıda değişmediyse kullanıcının verdiği sıra korunur
  protected readonly boards = linkedSignal<Board<T, C>[], Board<T, C>[]>({
    source: this.columns,
    computation: (columns, previous) => {
      const trackBy = untracked(this.trackBy);
      if (!previous || columnsSignature(columns, trackBy) !== columnsSignature(previous.source, trackBy)) {
        return columns;
      }

      const items = new Map(columns.flatMap((column) => column.items.map((item) => [trackBy(item), item])));
      return columns.map((column) => {
        const current = previous.value.find((board) => board.key === column.key);
        return {
          ...column,
          items: current?.items.map((item) => items.get(trackBy(item)) ?? item) ?? column.items,
        };
      });
    },
  });
  private readonly boardOffsetTop = signal(0);
  protected readonly scrollNav = signal({ left: false, right: false });
  protected readonly announcement = signal("");
  // states -> Filters
  protected readonly search = signal("");
  protected readonly selectFilters = signal<SelectFiltersState>({});
  protected readonly selectedFilters = signal<SelectedFiltersState>({});
  protected readonly dateFilters = signal<DateFiltersState>({});

  // hooks
  protected readonly uid = UID.Next("har-kanban-board");
  protected readonly locale = computed(() => String(this.config()?.locale ?? "tr"));
  protected readonly t = useTranslation<IKanbanBoardLocale>(this.locale, { tr: KanbanBoardTR, en: KanbanBoardEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly DIRECTIONS = ["left", "right"] as const;
  protected readonly normalizeHex = normalizeHex;
  protected readonly height = computed(() => {
    const safeArea = this.config()?.safeAreaOffset;
    return safeArea ? `calc(100dvh - (${this.boardOffsetTop()}px + ${safeArea.bottom ?? 0}px))` : null;
  });
  private readonly filterSignature = computed(() =>
    JSON.stringify({
      search: this.search(),
      selected: Object.entries(this.selectedFilters()).map(([name, values]) => [name, [...values].sort()]),
      dates: this.dateFilters(),
    }),
  );
  // Filtre değişince ilk sayfaya dönülür
  private readonly currentPage = linkedSignal({ source: this.filterSignature, computation: () => 1 });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    // Filtre seçenekleri gelen kartlardan toplanır; sayfa değişince eskiler listede kalır
    effect(() => {
      const meta = collectFilterMeta(this.columns(), this.config()?.filter?.keys);

      untracked(() => {
        this._filterKeyMap = { ...this._filterKeyMap, ...meta.keyMap };
        this.selectFilters.update((filters) => mergeSelectFilters(filters, meta.selectFilters));

        const names = meta.dateNames.filter((name) => !this.dateFilters()[name]);
        if (names.length === 0) return;
        this.dateFilters.update((filters) => ({
          ...filters,
          ...Object.fromEntries(names.map((name) => [name, { from: null, to: null }])),
        }));
      });
    });

    // Filtre ya da sayfa değişince kayıtlar istenir; filtre değiştiyse listelerin başına dönülür
    afterRenderEffect(() => {
      const signature = this.filterSignature();
      this.currentPage();
      this.config();

      untracked(() => {
        if (this._lastFilter !== null && this._lastFilter !== signature) {
          this._lastScrollTop = {};
          this.board?.scrollTo({ left: 0, behavior: "smooth" });
          this.board?.querySelectorAll(".column > .items").forEach((items) => (items.scrollTop = 0));
        }
        this._lastFilter = signature;
        this.requestPage();
      });
    });

    // Kartlar değişince panonun genişliği de değişebilir
    afterRenderEffect(() => {
      this.boards();
      untracked(() => this.updateScrollNav());
    });

    afterNextRender(() => {
      this.measureBoard();
      window.addEventListener("resize", this.measureBoard);
      window.addEventListener("scroll", this.measureBoard, true);

      destroyRef.onDestroy(() => {
        window.removeEventListener("resize", this.measureBoard);
        window.removeEventListener("scroll", this.measureBoard, true);
        this.stopEdgeScroll();
        this.stopNavScroll();
      });
    });
  }

  // methods
  private get board() {
    return this._board()?.nativeElement;
  }

  protected renderCard(item: T, index: number, column: Board<T, C>) {
    const renderItem = this.renderItem();
    return renderItem ? CONTENT.Render(renderItem, item, { index, column }) : column.renderItem?.(item, index);
  }

  private readonly getQuery = (): KanbanBoardQuery | null => {
    const filters: KanbanBoardQuery = {};

    Object.entries(this.dateFilters()).forEach(([name, range]) => {
      if (range.from || range.to)
        filters[String(this._filterKeyMap[name] ?? name)] = { from: range.from, to: range.to };
    });
    Object.entries(this.selectedFilters()).forEach(([name, values]) => {
      if (values.size > 0) filters[String(this._filterKeyMap[name] ?? name)] = [...values];
    });

    if (!this.search() && Object.keys(filters).length === 0) return null;

    return { keyword: this.search(), ...filters };
  };

  protected readonly updateScrollNav = () => {
    const element = this.board;
    if (!element) return;

    const left = element.scrollLeft > 8;
    const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 8;
    if (this.scrollNav().left !== left || this.scrollNav().right !== right) this.scrollNav.set({ left, right });
  };

  private readonly measureBoard = () => {
    if (!this.board) return;

    this.boardOffsetTop.set(this.board.getBoundingClientRect().top);
    this.updateScrollNav();
  };

  protected readonly stopNavScroll = () => {
    clearInterval(this._scrollInterval);
    this._scrollInterval = undefined;
  };

  protected readonly startNavScroll = (direction: "left" | "right") => {
    this.stopNavScroll();

    this._scrollInterval = setInterval(() => {
      if (!this.board) return;
      this.board.scrollLeft += direction === "left" ? -10 : 10;
      this.updateScrollNav();
    }, 16);
  };

  private readonly stopEdgeScroll = () => {
    if (this._scrollFrame !== null) cancelAnimationFrame(this._scrollFrame);
    this._scrollFrame = null;
    this._scrollSpeed = 0;
  };

  private readonly scrollLoop = () => {
    if (!this.board || this._scrollSpeed === 0) {
      this._scrollFrame = null;
      return;
    }

    this.board.scrollLeft += this._scrollSpeed;
    this._scrollFrame = requestAnimationFrame(this.scrollLoop);
  };

  private readonly clearDropTargets = () => {
    this.board?.querySelectorAll(`.${DROP_TARGET}`).forEach((node) => node.classList.remove(DROP_TARGET));
  };

  protected readonly handleBoardDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (!this.board) return;

    const rect = this.board.getBoundingClientRect();
    const fromLeft = event.clientX - rect.left;
    const fromRight = rect.right - event.clientX;

    if (fromLeft < EDGE_THRESHOLD) this._scrollSpeed = -Math.max(1, (EDGE_THRESHOLD - fromLeft) / 2);
    else if (fromRight < EDGE_THRESHOLD) this._scrollSpeed = Math.max(1, (EDGE_THRESHOLD - fromRight) / 2);
    else {
      this.stopEdgeScroll();
      return;
    }

    this._scrollFrame ??= requestAnimationFrame(this.scrollLoop);
  };

  protected readonly handleBoardDragLeave = (event: DragEvent) => {
    if (event.relatedTarget instanceof Node && this.board?.contains(event.relatedTarget)) return;

    this.stopEdgeScroll();
    this.clearDropTargets();
  };

  protected readonly handleDragEnd = () => {
    this.stopEdgeScroll();
    this.clearDropTargets();
  };

  protected readonly handleColumnDragOver = (event: DragEvent, column: Board<T, C>) => {
    event.preventDefault();
    if (this._hover?.columnKey === column.key) return;

    this._hover = { columnKey: column.key, index: column.items.length };
  };

  protected readonly handleItemDragOver = (event: DragEvent, column: Board<T, C>, index: number) => {
    event.preventDefault();

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const isBelow = event.clientY > rect.top + rect.height / 2;
    this._hover = { columnKey: column.key, index: isBelow ? index + 1 : index };
  };

  protected readonly handleItemsDragOver = (event: DragEvent) => {
    event.preventDefault();

    const items = event.currentTarget as HTMLElement;
    items.classList.add(DROP_TARGET);
    items.parentElement?.classList.add(DROP_TARGET);
  };

  protected readonly handleItemsDragLeave = (event: DragEvent) => {
    event.preventDefault();

    const items = event.currentTarget as HTMLElement;
    const rect = items.getBoundingClientRect();
    const { clientX, clientY } = event;
    if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) return;

    items.classList.remove(DROP_TARGET);
    items.parentElement?.classList.remove(DROP_TARGET);
  };

  protected readonly handleDrop = (event: DragEvent, toColumn: string) => {
    event.preventDefault();
    this.clearDropTargets();

    const hover = this._hover;
    this._hover = null;
    if (!event.dataTransfer) return;

    const { item: draggedItem, fromColumn } = parseDragItem<T>(event.dataTransfer);
    document.querySelectorAll("[data-id='placeholder']").forEach((node) => node.remove());

    const fromBoard = this.boards().find((board) => board.key === fromColumn);
    const toBoard = this.boards().find((board) => board.key === toColumn);
    if (!draggedItem || !fromBoard || !toBoard || fromBoard === toBoard) return;

    const trackBy = this.trackBy();
    const id = trackBy(draggedItem);
    const item = fromBoard.items.find((entry) => trackBy(entry) === id) ?? draggedItem;
    const index = hover?.columnKey === toColumn ? Math.min(hover.index, toBoard.items.length) : toBoard.items.length;

    this.boards.set(
      this.boards().map((board) => {
        if (board === fromBoard) return { ...board, items: board.items.filter((entry) => trackBy(entry) !== id) };
        if (board === toBoard) return { ...board, items: board.items.toSpliced(index, 0, item) };
        return board;
      }),
    );
    this.itemMove.emit({ item, columnKey: toBoard.key, columnProperties: toBoard.columnProperties, index });
    this.announcement.set(this.t("KanbanBoard.Announce.MovedTo").replace("{column}", toBoard.title));
  };

  protected readonly handleColumnReorder = (column: Board<T, C>, items: T[]) => {
    const moved = findMovedItem(column.items, items, this.trackBy());
    if (!moved) return;

    this.boards.set(this.boards().map((board) => (board.key === column.key ? { ...board, items } : board)));
    this.itemMove.emit({
      item: moved.item,
      columnKey: column.key,
      columnProperties: column.columnProperties,
      index: moved.index,
    });
    this.announcement.set(this.t("KanbanBoard.Announce.Reordered").replace("{column}", column.title));
  };

  protected readonly handleColumnScroll = (event: Event, columnKey: string) => {
    if (this.loading()) return;

    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget as HTMLElement;
    const isScrollingDown = scrollTop > (this._lastScrollTop[columnKey] ?? 0);
    this._lastScrollTop[columnKey] = scrollTop;

    if (isScrollingDown && scrollHeight - scrollTop <= clientHeight + 16) this.currentPage.update((page) => page + 1);
  };

  private readonly requestPage = () => {
    const query = this.getQuery();
    const perPage = this.config()?.perPage ?? DEFAULT_PER_PAGE;
    const request = JSON.stringify({ query, page: this.currentPage(), perPage });
    if (this._lastRequest === request) return;

    this._lastRequest = request;
    this.lazyLoad.emit({ query, perPage, currentPage: this.currentPage() });
  };
}
