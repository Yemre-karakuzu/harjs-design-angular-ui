import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { HarButton } from "../../form/button";
import { menuPosition, nextMenuIndex } from "../../form/button/action/helpers";
import { HarIcon } from "../../icons";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import UID from "../../../libs/infrastructure/shared/UID";
import type { Option } from "../../../libs/infrastructure/types";

// Liste ile düğme arasındaki boşluk (px): --space-4
const LIST_GAP = 4;

@Component({
  selector: "har-pagination-size",
  imports: [HarButton, HarIcon, HarPortal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "page-size" },
  template: `
    <ng-template #chevron><svg harIcon="ChevronDown" [size]="16"></svg></ng-template>

    <span class="page-size-label">{{ label() }}</span>

    <div #trigger class="page-size-trigger" (keydown)="handleTriggerKeyDown($event)">
      <button
        harButton
        variant="borderless"
        color="gray"
        size="sm"
        [disabled]="disabled()"
        [icon]="{ element: chevron, position: 'end' }"
        [attr.aria-label]="label() + ': ' + value().text"
        aria-haspopup="listbox"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId : null"
        (click)="open.set(!open())"
        >{{ value().text }}</button
      >
    </div>

    <ul
      *harPortal="open()"
      #list
      class="har-pagination-sizes"
      role="listbox"
      [id]="listId"
      [attr.aria-label]="label()"
      (keydown)="handleListKeyDown($event)"
    >
      @for (option of options(); track option.value) {
        <li
          role="option"
          tabindex="-1"
          [attr.aria-selected]="option.value === value().value"
          (click)="handleSelect(option)"
        >
          <span>{{ option.text }}</span>
          @if (option.value === value().value) {
            <svg harIcon="Check" [size]="16"></svg>
          }
        </li>
      }
    </ul>
  `,
})
export class HarPaginationSize {
  readonly label = input.required<string>();
  readonly value = input.required<Option>();
  readonly options = input.required<Option[]>();
  readonly disabled = input(false);

  readonly selectOption = output<Option>();

  // refs
  private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");
  private readonly _list = viewChild<ElementRef<HTMLUListElement>>("list");

  // states
  protected readonly open = signal(false);

  // hooks
  protected readonly listId = UID.Next("har-pagination-sizes");

  constructor() {
    // effects
    // Liste açılınca konumlanır ve seçili satıra odaklanır; kaydırma ve boyut değişiminde düğmeyi izler
    afterRenderEffect((onCleanup) => {
      if (!this._list()) return;

      this.handlePosition();
      const items = this.getItems();
      (items.find((item) => item.ariaSelected === "true") ?? items[0])?.focus({ preventScroll: true });

      document.addEventListener("click", this.handleClickOutside);
      window.addEventListener("scroll", this.handlePosition, true);
      window.addEventListener("resize", this.handlePosition);
      onCleanup(() => {
        document.removeEventListener("click", this.handleClickOutside);
        window.removeEventListener("scroll", this.handlePosition, true);
        window.removeEventListener("resize", this.handlePosition);
      });
    });
  }

  // methods
  private getItems() {
    return Array.from(this._list()?.nativeElement.querySelectorAll<HTMLLIElement>('[role="option"]') ?? []);
  }

  private readonly handlePosition = () => {
    const list = this._list()?.nativeElement;
    if (!list) return;

    const { top, left } = menuPosition(
      this._trigger().nativeElement.getBoundingClientRect(),
      list.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      LIST_GAP,
    );
    Object.assign(list.style, { top: `${top}px`, left: `${left}px`, visibility: "visible" });
  };

  private readonly handleClickOutside = (event: MouseEvent) => {
    const path = event.composedPath();
    const list = this._list()?.nativeElement;
    if ((list && path.includes(list)) || path.includes(this._trigger().nativeElement)) return;
    this.open.set(false);
  };

  private close() {
    this.open.set(false);
    this._trigger().nativeElement.querySelector("button")?.focus();
  }

  protected handleSelect(option: Option) {
    this.close();
    if (option.value !== this.value().value) this.selectOption.emit(option);
  }

  protected handleTriggerKeyDown(event: KeyboardEvent) {
    if (this.disabled() || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    this.open.set(true);
  }

  protected handleListKeyDown(event: KeyboardEvent) {
    const items = this.getItems();
    const current = items.indexOf(document.activeElement as HTMLLIElement);

    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      // Tablo bir Modal ya da Drawer içindeyse Escape yalnız listeyi kapatır
      event.stopPropagation();
      this.close();
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = this.options()[current];
      if (option) this.handleSelect(option);
      return;
    }

    const next = nextMenuIndex(current, items.length, event.key);
    if (next === null) return;
    event.preventDefault();
    items[next]?.focus();
  }
}
