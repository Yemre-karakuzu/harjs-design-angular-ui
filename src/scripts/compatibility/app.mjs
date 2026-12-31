// Yayınlanan her bileşen burada en az bir kez çizilir; şablon tip denetimi (strictTemplates) ve SSR hataları böyle yakalanır.
export const component = `
import { Component, inject, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import {
  HAR_AVATAR,
  HAR_BADGE,
  HAR_BUTTON,
  HAR_GRID_SYSTEM,
  HAR_TIMELINE,
  HAR_TYPOGRAPHY,
  HarAccordion,
  HarAlert,
  HarCard,
  HarChip,
  HarConfirmService,
  HarDivider,
  HarEmptyState,
  HarIcon,
  HarLoading,
  HarLoadingService,
  HarNotification,
  HarNotificationService,
  HarPaper,
  HarPie,
  HarPopupConfirm,
  HarProgress,
  HarRating,
  HarSegmentedControl,
  HarSkeleton,
  HarSpinner,
  HarSwitch,
} from "@harjs/angular-ui";

@Component({
  selector: "app-root",
  imports: [
    FormsModule, ReactiveFormsModule, HAR_AVATAR, HAR_BADGE, HAR_BUTTON, HAR_GRID_SYSTEM, HAR_TIMELINE, HAR_TYPOGRAPHY,
    HarAccordion, HarAlert, HarCard, HarChip, HarDivider, HarEmptyState, HarIcon, HarLoading, HarNotification, HarPaper,
    HarPie, HarPopupConfirm, HarProgress, HarRating, HarSegmentedControl, HarSkeleton, HarSpinner, HarSwitch,
  ],
  template: \`
    <ng-template #custom><svg harIcon="Trash" [size]="20" /></ng-template>

    <button harButton color="blue" (click)="save()">Compatibility smoke test</button>
    <button harButton loading disabled [icon]="{ element: 'Add' }">Loading</button>
    <button harButton shape="square" aria-label="Sil" [icon]="{ element: custom, position: 'end' }"></button>
    <har-button-group size="sm"><button harButton>One</button><button harButton>Two</button></har-button-group>
    <har-button-action title="Actions"><button harButton>Edit</button></har-button-action>
    <har-button-split (click)="save()">Save<button harButton>Save as</button></har-button-split>

    <har-alert status="success" heading="Heading" [message]="['One', ['Two']]" [emphasize]="['One']" />
    <har-alert variant="filled" [config]="{ bar: { side: 'top' } }">Content</har-alert>
    <har-spinner />
    <har-loading />
    <har-notification title="Title" [trigger]="shown()" />
    <har-popup-confirm title="Title" message="Message" status="delete" [isOpen]="shown()" (confirm)="shown.set(false)" />

    <har-row><har-column [size]="{ md: 6 }"><har-flex flexWrap="wrap" [gap]="8"><har-box>Box</har-box></har-flex></har-column></har-row>
    <har-grid [columns]="2" gap="var(--space-8)"><har-grid-item [colSpan]="2">Item</har-grid-item></har-grid>

    <h2 harTitle upperCase>Title</h2>
    <p harParagraph color="gray-500" align="center">Paragraph</p>
    <blockquote harBlockquote cite="Ada Lovelace">Quote</blockquote>
    <pre harCode lang="json" [code]="source"></pre>
    <kbd harKbd>Ctrl</kbd>

    <har-accordion [items]="[{ key: 'a', title: 'Title', content: custom }]" [(value)]="open" [multiple]="false" />
    <har-avatar-group [max]="1" size="sm"><har-avatar name="Ada Lovelace" status="online" /><har-avatar name="Alan Turing" /></har-avatar-group>
    <har-badge [count]="120" [config]="{ overflowCount: 99 }"><har-avatar name="Ada" /></har-badge>
    <button harBadge text="New" status="success" (click)="save()"></button>
    <har-badge-ribbon text="New"><har-card title="Card" [actions]="custom" status="success">Content</har-card></har-badge-ribbon>
    <har-chip text="Chip" color="blue" [icon]="{ element: 'Check' }" deletable (delete)="save()" />
    <har-divider>or</har-divider>
    <har-empty-state title="Empty" description="Nothing yet" [action]="custom" illustration="search" />
    <section harPaper title="Paper" [elevation]="2">Content</section>
    <ol harTimeline [config]="{ side: 'alternate' }"><li harTimelineItem title="One" indicator="Check">Content</li><li harTimelineItem title="Two" [indicator]="2"></li></ol>
    <har-pie title="Orders" [data]="[{ value: 60, text: 'Mobile' }, { value: 40, text: 'Desktop' }]" [size]="120" />
    <har-progress [value]="40" isVisibleValue /><har-progress type="circle" [value]="64" size="lg" />
    <har-skeleton shape="circle" [width]="40" />
    <har-rating label="Score" [(ngModel)]="score" name="score" [config]="{ half: true, icon: 'Heart-Fill' }" />
    <har-segmented-control aria-label="Period" [options]="[{ value: 'day', label: 'Day' }, { value: 'week', icon: 'Clock' }]" [formControl]="period" />
    <har-switch label="Active" [(checked)]="active" [icon]="{ checked: 'Check' }" /><har-switch [formControl]="accepted" required />
  \`,
})
export class App {
  protected readonly source = '{ "a": 1 }';
  protected readonly shown = signal(true);
  protected readonly open = signal(["a"]);
  protected readonly active = signal(false);
  protected readonly period = new FormControl("day");
  protected readonly accepted = new FormControl({ value: true, disabled: true });
  protected score = 3;
  private readonly notification = inject(HarNotificationService);
  private readonly confirm = inject(HarConfirmService);
  private readonly loading = inject(HarLoadingService);

  async save() {
    if (!(await this.confirm.ask({ title: "Kaydedilsin mi?", status: "save" }))) return;
    this.loading.setIsLoading(true);
    this.notification.success("Kaydedildi");
    this.loading.setIsLoading(false);
  }
}
`;
