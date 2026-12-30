import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/dnd/styles.css";
import { HarIcon } from "../../icons";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";

// Sürükleme aynı anda tek yerde olur; listeler hangi sütundan çıkıldığını buradan öğrenir.
let _fromColumn: string | undefined;
let _hoverColumn: string | undefined;

const clearAllPlaceholders = () => {
  document.querySelectorAll("[data-id='placeholder']").forEach((node) => node.remove());
};

/**
 * @example
 * ```html
 * <har-dnd [(data)]="items" [itemKey]="itemKey" [renderItem]="item" />
 * <ng-template #item let-item>{{ item.title }}</ng-template>
 * ```
 */
@Component({
  selector: "har-dnd",
  imports: [HarIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_dndClassName()",
    role: "list",
    "[attr.aria-disabled]": "disabled() || null",
  },
  template: `
    @for (item of data(); track itemKey()?.(item, $index) ?? $index) {
      <div class="item" [attr.draggable]="!disabled() && !handleOnly()" role="listitem">
        @if (showHandle()) {
          <div class="move" [attr.draggable]="!disabled() && handleOnly()" aria-hidden="true">
            <svg harIcon="GripVertical" [size]="20"></svg>
          </div>
        }
        <div class="content">
          @let info = { index: $index };
          @let content = CONTENT.Render(renderItem(), item, info);
          <ng-container
            [ngTemplateOutlet]="CONTENT.Template(content)"
            [ngTemplateOutletContext]="CONTENT.Scope(item, info)"
          />{{ CONTENT.Text(content) }}
        </div>
      </div>
    }
  `,
})
export class HarDnD<T> {
  readonly data = model.required<IProps<T>["data"]>();
  readonly renderItem = input<IProps<T>["renderItem"]>();
  readonly itemKey = input<IProps<T>["itemKey"]>();
  readonly columnKey = input<IProps<T>["columnKey"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly config = input<IProps<T>["config"]>();

  // refs
  private readonly _dnd = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private _dragItem: HTMLElement | null = null;
  private _placeholder: HTMLDivElement | null = null;
  private _order: T[] = [];
  private _initialNodes: Element[] = [];
  private _end: Node | null = null;
  private _escaped = false;
  private _scrollFrame: number | null = null;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly showHandle = computed(() => this.config()?.handle ?? true);
  protected readonly handleOnly = computed(() => this.showHandle() && (this.config()?.handleOnly ?? true));
  protected readonly _dndClassName = computed(() =>
    [
      "har-dnd",
      this.config()?.color ?? "blue",
      this.showHandle() ? "has-handle" : undefined,
      this.handleOnly() ? "is-handle-only" : undefined,
      this.disabled() ? "is-disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    // Sürüklerken saniyede onlarca olay gelir; elle eklenen dinleyici şablonu her birinde yeniden denetletmez
    afterNextRender(() => {
      this._dnd.addEventListener("dragstart", this.handleDragStart);
      this._dnd.addEventListener("dragover", this.handleDragOver);
      this._dnd.addEventListener("drop", this.handleDrop);
      this._dnd.addEventListener("dragend", this.handleDragEnd);
      window.addEventListener("keydown", this.handleKeyDown);

      destroyRef.onDestroy(() => {
        window.removeEventListener("keydown", this.handleKeyDown);
        this.cancelScroll();
        if (this._dragItem || this._placeholder) clearAllPlaceholders();
      });
    });
  }

  // methods
  private readonly getItemElement = (target: EventTarget | null): HTMLElement | null => {
    let element = target instanceof Element ? target : target instanceof Text ? target.parentElement : null;
    while (element && !(element.classList.contains("item") && element.parentElement === this._dnd)) {
      element = element.parentElement;
    }

    return element as HTMLElement | null;
  };

  private readonly ensurePlaceholder = () => {
    if (this._placeholder?.isConnected) return this._placeholder;

    this._placeholder = document.createElement("div");
    this._placeholder.setAttribute("data-id", "placeholder");
    this._placeholder.classList.add("placeholder");

    return this._placeholder;
  };

  private readonly cancelScroll = () => {
    if (this._scrollFrame !== null) cancelAnimationFrame(this._scrollFrame);
    this._scrollFrame = null;
  };

  private readonly scrollPage = (clientY: number) => {
    if (this._scrollFrame !== null) return;

    this._scrollFrame = requestAnimationFrame(() => {
      this._scrollFrame = null;
      if (clientY < 250) window.scrollBy(0, -20);
      else if (clientY > window.innerHeight - 150) window.scrollBy(0, 20);
    });
  };

  private readonly setDragImage = (event: DragEvent, container: HTMLElement, item: HTMLElement, fromHandle: boolean) => {
    const rect = item.getBoundingClientRect();
    const ghost = document.createElement("div");
    ghost.className = "har-dnd-ghost";
    if (container.closest(".har-kanban-board")) ghost.classList.add("is-kanban");
    ghost.style.color = getComputedStyle(container).color;

    const clone = item.cloneNode(true) as HTMLElement;
    clone.classList.remove("drag-item", "end-item");
    ghost.appendChild(clone);
    Object.assign(ghost.style, { width: `${rect.width}px`, position: "fixed", top: "-1000px", left: "0" });
    document.body.appendChild(ghost);
    void ghost.offsetWidth;

    event.dataTransfer?.setDragImage(
      ghost,
      fromHandle ? 22 : Math.min(Math.max(event.offsetX || 16, 16), 36),
      Math.min(rect.height / 2, 22),
    );
    // Tarayıcı görüntüyü aldıktan sonra kopya kaldırılır
    setTimeout(() => ghost.remove(), 0);
  };

  private readonly handleDragStart = (event: DragEvent) => {
    const container = this._dnd;
    const origin = event.target instanceof Element ? event.target : null;
    const fromHandle = Boolean(origin?.closest(".move"));
    if (this.disabled() || !event.dataTransfer || (this.handleOnly() && !fromHandle)) {
      event.preventDefault();
      return;
    }

    const item = this.getItemElement(event.target);
    if (!item) return;

    clearAllPlaceholders();
    this._placeholder = null;
    this.setDragImage(event, container, item, fromHandle);

    this._dragItem = item;
    item.classList.add("drag-item");
    container.classList.add("is-dragging");

    this._initialNodes = [...container.children];
    this._end = this._initialNodes.at(-1)?.nextSibling ?? null;
    this._order = [...this.data()];
    this._escaped = false;

    const index = this._initialNodes.indexOf(item);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
    try {
      event.dataTransfer.setData("item", JSON.stringify(this.data()[index] ?? null));
    } catch {
      event.dataTransfer.setData("item", "");
    }
    event.dataTransfer.setData("fromColumn", this.columnKey() ?? "");
    _fromColumn = this.columnKey();
    _hoverColumn = this.columnKey();
  };

  private readonly showPlaceholder = (event: DragEvent, container: HTMLElement, overItem: HTMLElement) => {
    const rect = overItem.getBoundingClientRect();
    const isBelow = event.clientY > rect.top + rect.height / 2;
    if (
      this._placeholder?.parentNode === container &&
      (isBelow ? overItem.nextSibling === this._placeholder : this._placeholder.nextSibling === overItem)
    ) {
      return;
    }

    const placeholder = this.ensurePlaceholder();
    if (placeholder.parentNode !== container) clearAllPlaceholders();
    container.insertBefore(placeholder, isBelow ? overItem.nextSibling : overItem);
  };

  private readonly handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    this.scrollPage(event.clientY);

    const container = this._dnd;
    const overItem = this.getItemElement(event.target);
    if (this.columnKey()) _hoverColumn = this.columnKey();
    if (!overItem) return;

    if (this.columnKey() && _fromColumn !== this.columnKey()) {
      this.showPlaceholder(event, container, overItem);
      return;
    }

    if (!this._dragItem || this._dragItem === overItem) return;

    const nodes = [...container.children];
    const from = nodes.indexOf(this._dragItem);
    const to = nodes.indexOf(overItem);
    if (from === -1 || to === -1) return;

    container.insertBefore(this._dragItem, from < to ? overItem.nextSibling : overItem);
    this._order.splice(to, 0, ...this._order.splice(from, 1));
  };

  private readonly handleDragEnd = (event: DragEvent) => {
    const container = this._dnd;
    const item = this.getItemElement(event.target) ?? this._dragItem;
    if (item) {
      item.classList.remove("drag-item");
      item.classList.add("end-item");
      setTimeout(() => item.classList.remove("end-item"), 450);
    }

    // Sürüklerken elle taşınan elemanlar ilk sırasına döner; yeni sırayı Angular veriden çizer.
    // Listenin sonundaki işaret düğümünün arkasına geçerlerse Angular sonraki öğeleri yanlış yere ekler
    this._initialNodes.forEach((node) => {
      if (node.parentNode === container) container.insertBefore(node, this._end);
    });

    const isSameColumn = !this.columnKey() || _hoverColumn === undefined || _hoverColumn === this.columnKey();
    const isChanged =
      this._order.length !== this.data().length || this._order.some((entry, index) => entry !== this.data()[index]);
    if (this._dragItem && !this._escaped && isSameColumn && isChanged) this.data.set([...this._order]);

    container.classList.remove("is-dragging");
    clearAllPlaceholders();
    this.cancelScroll();
    this._placeholder = null;
    this._dragItem = null;
    this._initialNodes = [];
    _fromColumn = undefined;
    _hoverColumn = undefined;
    this._escaped = false;
  };

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") this._escaped = true;
  };

  private readonly handleDrop = (event: DragEvent) => event.preventDefault();
}
