import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { HarDivider } from "../../divider";
import { HarButton } from "../../../form/button";
import { HarIcon } from "../../../icons";

/** Tarih ve seçim filtrelerinin ortak kabuğu: tetikleyici, panel ve temizleme düğmesi. */
@Component({
  selector: "div[harKanbanFilterPanel]",
  imports: [HarButton, HarDivider, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "filter" },
  template: `
    <button
      type="button"
      class="trigger"
      [class.is-open]="open()"
      [class.is-active]="count() > 0"
      [attr.aria-expanded]="open()"
      aria-haspopup="dialog"
      (click)="toggled.emit()"
    >
      <span class="label">{{ label() }}</span>
      @if (count() > 0) {
        <span class="badge">{{ count() }}</span>
      }
      <span class="chevron" aria-hidden="true">
        <svg harIcon="ChevronDown" fill="currentColor" stroke="currentColor"></svg>
      </span>
    </button>

    @if (open()) {
      <div class="panel" role="dialog" [attr.aria-label]="label()" (pointerdown)="$event.stopPropagation()">
        <ng-content />

        <har-divider [config]="{ margin: 'var(--space-8) 0' }" />

        <div class="panel-footer">
          <button
            harButton
            variant="borderless"
            color="red"
            size="sm"
            [disabled]="count() === 0"
            (click)="cleared.emit()"
            >{{ clearText() }}</button
          >
        </div>
      </div>
    }
  `,
})
export class HarKanbanFilterPanel {
  readonly label = input.required<string>();
  readonly open = input.required<boolean>();
  /** Etkin seçim sayısı; sıfırsa rozet çizilmez ve temizleme düğmesi kapanır. */
  readonly count = input.required<number>();
  readonly clearText = input.required<string>();
  readonly toggled = output<void>();
  readonly cleared = output<void>();
}
