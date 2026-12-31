import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { HarButton } from "../button";
import { openFilePreview } from "./helpers";
import { HarIcon } from "../../icons";
import type { Color, Icons } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

type Action = "download" | "preview" | "remove";

const downloadFile = (file: File) => {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = file.name;
  anchor.click();

  URL.revokeObjectURL(url);
};

const BUTTONS: { action: Action; icon: Icons; color: Color; label: keyof IUploadLocale }[] = [
  { action: "download", icon: "Download", color: "gray", label: "Upload.Action.Download" },
  { action: "preview", icon: "Eye", color: "gray", label: "Upload.Action.Preview" },
  { action: "remove", icon: "Trash", color: "red", label: "Upload.Action.Remove" },
];

@Component({
  selector: "div[harUploadButtons]",
  imports: [HarButton, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "buttons" },
  template: `
    @for (button of buttons(); track button.action) {
      <button
        harButton
        variant="borderless"
        size="sm"
        shape="square"
        [color]="button.color"
        [icon]="{ element: graphic }"
        [attr.aria-label]="t(button.label, file().name)"
        (click)="handleClick($event, button.action)"
      ></button>
      <ng-template #graphic><svg [harIcon]="button.icon" [size]="16"></svg></ng-template>
    }
  `,
})
export class HarUploadButtons {
  readonly file = input.required<File>();
  readonly locale = input<string>();
  readonly actions = input<Action[]>();
  readonly remove = output<File>();

  // hooks
  protected readonly t = useTranslation<IUploadLocale>(this.locale, { tr: UploadTR, en: UploadEN }).t;

  // variables
  protected readonly buttons = computed(() =>
    BUTTONS.filter(({ action }) => this.actions()?.includes(action) ?? true),
  );

  // methods
  protected handleClick(event: MouseEvent, action: Action) {
    // Dropzone içindeki düğme dosya seçiciyi açmaz
    event.stopPropagation();

    if (action === "download") downloadFile(this.file());
    else if (action === "preview") openFilePreview(this.file());
    else this.remove.emit(this.file());
  }
}
