import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Color, UploadFileStatus, UploadProgressItem } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";
import { HarProgress } from "../../feedback/progress";

const STATUS: Partial<Record<UploadFileStatus, { label: keyof IUploadLocale; color: Color }>> = {
  uploading: { label: "Upload.Progress.Uploading", color: "primary" },
  success: { label: "Upload.Progress.Success", color: "green" },
  error: { label: "Upload.Progress.Error", color: "red" },
};

@Component({
  selector: "har-upload-progress",
  imports: [HarProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (appearance(); as item) {
      <div class="file-progress" [class]="item.status">
        <div class="file-progress-meta">
          <span class="label">{{ t(item.label, item.percent) }}</span>
        </div>
        <har-progress [value]="item.percent" [color]="item.color" size="sm" />
      </div>
    }
  `,
})
export class HarUploadProgress {
  readonly progress = input<UploadProgressItem>();
  readonly locale = input<string>();

  // hooks
  protected readonly t = useTranslation<IUploadLocale>(this.locale, { tr: UploadTR, en: UploadEN }).t;

  // variables
  protected readonly appearance = computed(() => {
    const progress = this.progress();
    const status = progress?.status ?? "uploading";
    const appearance = STATUS[status];
    if (!progress || !appearance) return null;

    return { ...appearance, status, percent: Math.min(100, Math.max(0, Math.round(progress.percent))) };
  });
}
