import { ChangeDetectionStrategy, Component, input, model, output } from "@angular/core";
import type { IWizardDrawerProps } from "./IProps";
import { HarWizard } from "./Wizard";
import { HarDrawer } from "../../feedback/drawer";

/** Sihirbazı bir Drawer içinde açar. */
@Component({
  selector: "har-wizard-drawer",
  imports: [HarDrawer, HarWizard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // İçerik body'ye taşınır; kök eleman yerleşimde yer kaplamaz
  host: { "[style.display]": "'contents'", "[attr.title]": "null", "[attr.name]": "null" },
  template: `
    <!-- Şablon olarak verilir ki sihirbaz yalnızca çekmece açıkken kurulsun -->
    <ng-template #wizard>
      <har-wizard
        [name]="name()"
        [steps]="steps()"
        [title]="title()"
        [description]="description()"
        [currentStep]="currentStep()"
        [content]="content()"
        [validation]="validation()"
        [config]="{ locale: config()?.locale }"
        (currentStepChange)="currentStepChange.emit($event)"
        (completed)="completed.emit()"
      />
    </ng-template>

    <har-drawer
      [(open)]="open"
      [placement]="placement()"
      [size]="size()"
      [content]="wizard"
      [config]="{ freeContent: config()?.freeContent }"
      [aria-label]="title()"
    />
  `,
})
export class HarWizardDrawer {
  readonly open = model(false);
  readonly placement = input<IWizardDrawerProps["placement"]>();
  readonly size = input<IWizardDrawerProps["size"]>();
  readonly name = input.required<IWizardDrawerProps["name"]>();
  readonly steps = input.required<IWizardDrawerProps["steps"]>();
  readonly title = input<IWizardDrawerProps["title"]>();
  readonly description = input<IWizardDrawerProps["description"]>();
  readonly currentStep = input<IWizardDrawerProps["currentStep"]>();
  readonly content = input<IWizardDrawerProps["content"]>();
  readonly validation = input<IWizardDrawerProps["validation"]>();
  readonly config = input<IWizardDrawerProps["config"]>();
  readonly currentStepChange = output<number>();
  readonly completed = output<void>();
}
