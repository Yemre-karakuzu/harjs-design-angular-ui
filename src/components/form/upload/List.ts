import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { ValidationError } from "./IProps";
import type { UploadProgress } from "../../../libs/infrastructure/types";
import { HarUploadButtons } from "./Buttons";
import { HarUploadProgress } from "./FileProgress";
import { formatFileSize } from "./helpers";
import { getFileIcon, getReadableType } from "./icons";
import { HarIcon } from "../../icons";

@Component({
  selector: "ul[harUploadList]",
  imports: [HarIcon, HarUploadButtons, HarUploadProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "type() + ' ' + direction()" },
  template: `
    @for (item of items(); track item.file.name) {
      <li [class]="item.className">
        <!-- İkon yüzeyi dosyanın durumuna göre renk alır (CSS) -->
        <div class="file-thumb" aria-hidden="true">
          <svg [harIcon]="item.icon" [size]="24"></svg>
        </div>

        <div class="file-body">
          <span class="file-name" [title]="item.file.name">{{ item.file.name }}</span>

          <div class="file-meta">
            <span class="file-size">{{ item.size.value }} {{ item.size.unit }}</span>
            <span class="file-meta-sep" aria-hidden="true">·</span>
            <span class="file-type">{{ item.readableType }}</span>
          </div>

          @if (item.message) {
            <div class="error" role="alert">
              <svg harIcon="ExclamationDiamond-Fill" [size]="16"></svg>
              <span>{{ item.message }}</span>
            </div>
          }

          <har-upload-progress [progress]="item.progress" [locale]="locale()" />
        </div>

        <div harUploadButtons [file]="item.file" [locale]="locale()" (remove)="remove.emit($event)"></div>
      </li>
    }
  `,
})
export class HarUploadList {
  readonly type = input.required<"list" | "grid">();
  readonly direction = input.required<"row" | "column">();
  readonly files = input.required<File[]>();
  readonly validationErrors = input.required<ValidationError[]>();
  readonly progress = input.required<UploadProgress>();
  readonly locale = input<string>();
  readonly remove = output<File>();

  // variables
  protected readonly items = computed(() =>
    this.files().map((file) => {
      const message = this.validationErrors().find((error) => error.fileName === file.name)?.message;
      const progress = this.progress()[file.name];
      const status = progress?.status;

      let className = "is-ready";
      if (status === "error" || message) className = "is-error";
      else if (status === "uploading" || status === "success") className = `is-${status}`;

      return {
        file,
        message,
        progress,
        className,
        size: formatFileSize(file.size),
        icon: getFileIcon(file.type),
        readableType: getReadableType(file),
      };
    }),
  );
}
