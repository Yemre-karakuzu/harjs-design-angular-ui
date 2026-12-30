import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import type { TemplateRef } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { placeMenu } from "./helpers";
import type { BreadcrumbEntry } from "./helpers";
import { HarButton } from "../../form/button";
import { nextMenuIndex } from "../../form/button/action/helpers";
import { HarIcon } from "../../icons";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import UID from "../../../libs/infrastructure/shared/UID";

/** Breadcrumb'ın açılır menüsü; öğeleri Breadcrumb'dan gelen şablonla çizer. */
@Component({
  selector: "span[harBreadcrumbMenu]",
  imports: [HarButton, HarIcon, HarPortal, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "menu-trigger", "[attr.label]": "null" },
  template: `
    <ng-template #caret><svg harIcon="ChevronDown" [size]="12"></svg></ng-template>

    <button
      harButton
      variant="borderless"
      color="gray"
      size="xs"
      [shape]="caretOnly() ? 'square' : undefined"
      [icon]="caretOnly() ? { element: caret } : undefined"
      aria-haspopup="menu"
      [attr.aria-label]="label()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? menuId : null"
      (click)="open.set(!open())"
    >…</button>

    <div *harPortal="open()" #menu [id]="menuId" class="har-breadcrumb-menu" role="menu" (keydown)="handleMenuKeyDown($event)">
      @for (entry of items(); track entry.key) {
        <ng-container
          [ngTemplateOutlet]="crumb()"
          [ngTemplateOutletContext]="{ $implicit: entry.item, role: 'menuitem', activate: close }"
        />
      }
    </div>
  `,
})
export class HarBreadcrumbMenu {
  readonly label = input.required<string>();
  readonly items = input.required<BreadcrumbEntry[]>();
  readonly crumb = input.required<TemplateRef<unknown>>();
  /** Tetikleyici küçük ok düğmesi olur; verilmezse "…" yazar. */
  readonly caretOnly = input(false, { transform: booleanAttribute });

  // refs
  private readonly _trigger = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _menu = viewChild<ElementRef<HTMLElement>>("menu");

  // states
  protected readonly open = signal(false);

  // hooks
  protected readonly menuId = UID.Next("har-breadcrumb-menu");

  constructor() {
    // effects
    // Menü açılınca konumla ve ilk tıklanabilir öğeye odaklan
    afterRenderEffect((onCleanup) => {
      if (!this._menu()) return;

      this.updatePosition();
      this.getItems()[0]?.focus();
      window.addEventListener("resize", this.updatePosition);
      window.addEventListener("scroll", this.updatePosition, { capture: true, passive: true });
      document.addEventListener("mousedown", this.handlePointer);
      document.addEventListener("keydown", this.handleEscape, true);

      onCleanup(() => {
        window.removeEventListener("resize", this.updatePosition);
        window.removeEventListener("scroll", this.updatePosition, true);
        document.removeEventListener("mousedown", this.handlePointer);
        document.removeEventListener("keydown", this.handleEscape, true);
      });
    });
  }

  // methods
  protected readonly close = () => {
    this.open.set(false);
  };

  private getItems() {
    return Array.from(
      this._menu()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
    );
  }

  private readonly updatePosition = () => {
    const menu = this._menu()?.nativeElement;
    if (!menu) return;

    const next = placeMenu(this._trigger.getBoundingClientRect(), menu.getBoundingClientRect(), {
      width: window.innerWidth,
      height: window.innerHeight,
    });
    menu.style.top = `${next.top}px`;
    menu.style.left = `${next.left}px`;
  };

  private readonly handlePointer = (event: MouseEvent) => {
    const target = event.target as Node;
    if (this._trigger.contains(target) || this._menu()?.nativeElement.contains(target)) return;
    this.close();
  };

  private readonly handleEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    this.close();
    this._trigger.querySelector("button")?.focus();
  };

  protected handleMenuKeyDown(event: KeyboardEvent) {
    const items = this.getItems();
    const next = nextMenuIndex(items.indexOf(document.activeElement as HTMLElement), items.length, event.key);
    if (next === null) return;

    event.preventDefault();
    items[next]?.focus();
  }
}
