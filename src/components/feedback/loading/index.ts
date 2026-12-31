import { ChangeDetectionStrategy, Component } from "@angular/core";
import "../../../assets/css/components/feedback/loading/styles.css";
import { HarSpinner } from "../spinner";

// Figma Loading Overlay: Background/Transparent/Overlay üzerinde Lg Spinner (Icon/on-dark).
@Component({
  selector: "har-loading",
  imports: [HarSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "har-loading" },
  template: `<har-spinner size="lg" />`,
})
export class HarLoading {}
