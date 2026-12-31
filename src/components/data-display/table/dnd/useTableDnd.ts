import { TemplateRef, effect } from "@angular/core";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";
import type { HarContent } from "../../../../libs/infrastructure/types";

type Options<T> = {
  tBody: HTMLElement;
  enabled: () => boolean;
  rows: () => T[];
  ghost: () => HarContent;
  onReorder: (rows: T[]) => void;
};

/** İmlecin yanında görünen kutu; içerik verilmezse hazır kutu kullanılır. */
const createGhost = (ghost: HarContent) => {
  const container = document.createElement("div");
  Object.assign(container.style, { position: "absolute", top: "-9999px", left: "-9999px" });

  if (ghost instanceof TemplateRef) {
    const view = ghost.createEmbeddedView({});
    view.detectChanges();
    container.append(...view.rootNodes);
    return { container, destroy: () => view.destroy() };
  }

  const box = document.createElement("div");
  box.className = "har-dnd-shadow";
  Object.assign(box.style, {
    background: "var(--color-background-floating)",
    padding: "var(--space-10)",
    border: "var(--stroke-1) solid var(--color-border-default)",
  });
  const text = document.createElement("span");
  text.textContent = CONTENT.Text(ghost) || "Dragging...";
  box.append(text);
  container.append(box);
  return { container, destroy: () => undefined };
};

/** Satırları sürükleyerek sıralar. */
const useTableDnd = <T>({ tBody, enabled, rows, ghost, onReorder }: Options<T>) => {
  // refs
  let _dragRow: HTMLElement | null = null;
  let _order: T[] = [];
  let _initialNodes: ChildNode[] = [];

  // methods
  const getRow = (target: EventTarget | null): HTMLElement | null => {
    const row = target instanceof Element ? target.closest("tr") : null;
    return row && row.parentElement === tBody && row.classList.contains("draggable") ? row : null;
  };

  // Açık alt satırlar da tbody'dedir; sıra yalnız ana satırlar arasında sayılır
  const getIndex = (row: HTMLElement) =>
    [...tBody.children].filter((node) => node.classList.contains("draggable")).indexOf(row);

  const handleDragStart = (event: DragEvent) => {
    const row = getRow(event.target);
    if (!row || !event.dataTransfer ) return;

    _dragRow = row;
    _order = [...rows()];
    _initialNodes = [...tBody.childNodes];
    row.classList.add("drag-item");

    const { container, destroy } = createGhost(ghost());
    document.body.appendChild(container);

    event.dataTransfer.effectAllowed = "move";
    // WebKit, veri taşımayan sürüklemeyi başlar başlamaz iptal eder
    event.dataTransfer.setData("text/plain", String(getIndex(row)));
    event.dataTransfer.setDragImage(container, 20, 20);

    // Tarayıcı görüntüyü aldıktan sonra kutu kaldırılır
    requestAnimationFrame(() => {
      destroy();
      container.remove();
    });
  };

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();

    const overRow = getRow(event.target);
    if (!overRow || !_dragRow || _dragRow === overRow) return;

    const rect = overRow.getBoundingClientRect();
    if (rect.top < 250) window.scrollBy(0, -20);
    if (rect.bottom > window.innerHeight - 150) window.scrollBy(0, 20);

    const from = getIndex(_dragRow);
    const to = getIndex(overRow);
    if (from === -1 || to === -1) return;

    tBody.insertBefore(_dragRow, from < to ? overRow.nextSibling : overRow);
    _order.splice(to, 0, ..._order.splice(from, 1));
  };

  // Taşınan metin bırakıldığında tarayıcının onu açmaya çalışmasını engeller
  const handleDrop = (event: DragEvent) => event.preventDefault();

  const handleDragEnd = () => {
    const row = _dragRow;
    if (!row) return;

    row.classList.replace("drag-item", "end-item");
    setTimeout(() => row.classList.remove("end-item"), 1000);

    // Sürüklerken elle taşınan satırlar ilk sırasına döner; yeni sırayı Angular veriden çizer
    _initialNodes.forEach((node) => {
      if (node.parentNode === tBody) tBody.appendChild(node);
    });

    const current = rows();
    if (_order.length === current.length && _order.some((item, index) => item !== current[index])) onReorder(_order);

    _dragRow = null;
    _initialNodes = [];
  };

  // effects
  // Sürüklerken saniyede onlarca olay gelir; elle eklenen dinleyici şablonu her birinde yeniden denetletmez
  effect((onCleanup) => {
    if (!enabled()) return;

    tBody.addEventListener("dragstart", handleDragStart);
    tBody.addEventListener("dragover", handleDragOver);
    tBody.addEventListener("drop", handleDrop);
    tBody.addEventListener("dragend", handleDragEnd);
    onCleanup(() => {
      tBody.removeEventListener("dragstart", handleDragStart);
      tBody.removeEventListener("dragover", handleDragOver);
      tBody.removeEventListener("drop", handleDrop);
      tBody.removeEventListener("dragend", handleDragEnd);
    });
  });
};

export default useTableDnd;
