import { HarWizard } from "./Wizard";
import { HarWizardDrawer } from "./WizardDrawer";

/** Wizard ve alt parçaları tek satırda: `imports: [HAR_WIZARD]`. */
const HAR_WIZARD = [HarWizard, HarWizardDrawer] as const;

export { HAR_WIZARD, HarWizard, HarWizardDrawer };
