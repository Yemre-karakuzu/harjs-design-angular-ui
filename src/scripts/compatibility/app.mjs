// Yayınlanan her bileşen burada en az bir kez çizilir; şablon tip denetimi (strictTemplates) ve SSR hataları böyle yakalanır.
export const component = `
import { Component, inject, signal } from "@angular/core";
import {
  HAR_BUTTON,
  HAR_GRID_SYSTEM,
  HAR_TYPOGRAPHY,
  HarAlert,
  HarConfirmService,
  HarIcon,
  HarLoading,
  HarLoadingService,
  HarNotification,
  HarNotificationService,
  HarPopupConfirm,
  HarSpinner,
} from "@harjs/angular-ui";

@Component({
  selector: "app-root",
  imports: [
    HAR_BUTTON, HAR_GRID_SYSTEM, HAR_TYPOGRAPHY, HarAlert, HarIcon, HarLoading, HarNotification, HarPopupConfirm, HarSpinner,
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
  \`,
})
export class App {
  protected readonly source = '{ "a": 1 }';
  protected readonly shown = signal(true);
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
