import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from "@angular/core";
import { getTooltipTransform } from "./helpers";

/** Etkinliğin üstünde duran imleci izleyen kutu. Yalnız imleç etkinliğe girince çizilir. */
@Component({
  selector: "div[harCalendarTooltip]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-calendar-tooltip", role: "tooltip" },
  template: `<ng-content />`,
})
export class HarCalendarTooltip {
  /** İmlecin etkinliğe girdiği nokta; sonrasını kutu kendisi izler. */
  readonly origin = input.required<{ x: number; y: number }>();

  // refs
  private readonly _tooltip = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // effects
    afterNextRender(() => {
      this.moveTo(this.origin().x, this.origin().y);
      window.addEventListener("mousemove", this.handleMouseMove);
      destroyRef.onDestroy(() => window.removeEventListener("mousemove", this.handleMouseMove));
    });
  }

  // methods
  private moveTo(x: number, y: number) {
    this._tooltip.style.top = `${y}px`;
    this._tooltip.style.left = `${x}px`;
    this._tooltip.style.transform = getTooltipTransform(x, y, window.innerWidth, window.innerHeight);
  }

  private readonly handleMouseMove = (event: MouseEvent) => this.moveTo(event.clientX, event.clientY);
}
