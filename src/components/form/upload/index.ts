import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import type { IUploadSelection, ValidationError } from "./IProps";
import "../../../assets/css/components/form/upload/styles.css";
import type { UploadProgress, UploadProgressItem } from "../../../libs/infrastructure/types";
import { HarUploadDropzone } from "./Dropzone";
import { HarUploadList } from "./List";
import { areSameFiles, getFileError, mergeFiles, readAsDataUrl } from "./helpers";
import { HarButton } from "../button";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

@Component({
  selector: "har-upload",
  imports: [HarButton, HarIcon, HarUploadDropzone, HarUploadList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarUpload), multi: true }],
  host: {
    class: "har-upload",
    "[class]": "triggerColor()",
    "[class.disabled]": "isDisabled()",
    "[class.invalid]": "!!validation()?.text",
  },
  template: `
    <input
      #field
      type="file"
      [attr.accept]="allowedTypes()?.join(',')"
      [multiple]="multiple()"
      [disabled]="isDisabled()"
      (change)="handleChange($event)"
    />

    @if (type() === "dropzone") {
      <div class="har-upload-button">
        <div
          harUploadDropzone
          class="button dropzone"
          [class.has-file]="files().length > 0"
          [class.dragging]="isDragging()"
          [attr.role]="files().length > 0 ? null : 'button'"
          [attr.tabindex]="files().length > 0 || isDisabled() ? null : 0"
          [attr.aria-disabled]="isDisabled() || null"
          [files]="files()"
          [validationErrors]="validationErrors()"
          [progress]="mergedProgress()"
          [locale]="config()?.locale"
          (remove)="handleRemove($event)"
          (dragenter)="handleDrag($event)"
          (dragleave)="handleDrag($event)"
          (dragover)="handleDrag($event)"
          (drop)="handleDrop($event)"
          (click)="openFilePicker()"
          (keydown)="handleKeyDown($event)"
        >
          <div class="upload">
            <svg harIcon="Upload" [size]="32"></svg>

            <div class="copy">
              @if (text()) {
                <span class="title">{{ text() }}</span>
              }
              <span class="action">
                {{ t("Upload.Dropzone.Or") }} <strong>{{ t("Upload.Dropzone.Choose") }}</strong>
              </span>
              @if (helpText()) {
                <span class="help">{{ helpText() }}</span>
              }
            </div>
          </div>
        </div>
      </div>
    } @else {
      <ng-template #uploadIcon><svg harIcon="Upload" [size]="16"></svg></ng-template>
      <button
        harButton
        variant="outlined"
        [color]="triggerColor()"
        [icon]="{ element: uploadIcon }"
        [fullWidth]="fullWidth()"
        [size]="size()"
        [disabled]="isDisabled()"
        (click)="openFilePicker()"
      >
        @if (text()) {
          <span>{{ text() }}</span>
        }
      </button>

      @if (files().length > 0) {
        <ul
          harUploadList
          [type]="type() === 'grid' ? 'grid' : 'list'"
          [direction]="direction() ?? (type() === 'grid' ? 'row' : 'column')"
          [files]="files()"
          [validationErrors]="validationErrors()"
          [progress]="mergedProgress()"
          [locale]="config()?.locale"
          (remove)="handleRemove($event)"
        ></ul>
      }
    }

    @if (validation()?.text) {
      <span class="har-validation-text">{{ validation()?.text }}</span>
    }
  `,
})
export class HarUpload extends HarControl<File[]> {
  readonly text = input.required<IProps["text"]>();
  /** Seçili dosyalar; denetimden geçemeyenler de listededir. */
  readonly files = model<File[]>([]);
  readonly allowedTypes = input<IProps["allowedTypes"]>();
  readonly maxSize = input<IProps["maxSize"]>();
  readonly type = input<IProps["type"]>("list");
  readonly direction = input<IProps["direction"]>();
  readonly size = input<IProps["size"]>();
  readonly color = input<IProps["color"]>("primary");
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly progress = input<IProps["progress"]>();
  readonly request = input<IProps["request"]>();
  readonly config = input<IProps["config"]>();
  /** Dosyalar okununca çalışır; `change` adı alanın kendi olayıyla karıştığı için kullanılmaz. */
  readonly selectionChange = output<IUploadSelection>();

  // refs
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  // request her dosya için bir kez çalışır
  private readonly _requestedFiles = new Set<string>();
  private _processed: File[] = [];

  // states
  private readonly internalProgress = signal<UploadProgress>({});
  protected readonly isDragging = signal(false);

  // hooks
  protected readonly t = useTranslation<IUploadLocale>(() => this.config()?.locale, { tr: UploadTR, en: UploadEN }).t;

  // variables
  protected readonly mergedProgress = computed<UploadProgress>(() => ({
    ...this.internalProgress(),
    ...this.progress(),
  }));
  protected readonly triggerColor = computed(() => (this.validation()?.text ? "red" : this.color()));
  protected readonly validationErrors = computed(() =>
    this.files().flatMap<ValidationError>((file) => {
      const error = getFileError(file, this.allowedTypes(), this.maxSize());
      if (!error) return [];
      return { fileName: file.name, message: this.t(error === "type" ? "Upload.Error.Type" : "Upload.Error.Size") };
    }),
  );
  protected readonly helpText = computed(() => {
    const maxSize = this.maxSize();
    return [
      this.allowedTypes()
        ?.map((allowedType) => allowedType.split("/")[1].toLocaleUpperCase())
        .join(", "),
      maxSize ? this.t("Upload.Dropzone.MaxSize", maxSize) : undefined,
    ]
      .filter(Boolean)
      .join(" · ");
  });

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._host, this.validation);

    // Aynı dosyalar yeni bir dizi olarak geri verilirse yeniden okunmaz. Başlangıçtaki dosyalar da
    // denetlenir; okuma bitmeden liste yine değişirse yalnızca son seçim bildirilir.
    afterRenderEffect(() => {
      const files = this.files();
      if (areSameFiles(files, this._processed)) return;
      this._processed = files;
      untracked(() => void this.processFiles(files));
    });
  }

  // methods
  writeValue(value: File[] | null | undefined) {
    this.files.set(value ?? []);
  }

  protected openFilePicker() {
    if (!this.isDisabled()) this._field().nativeElement.click();
  }

  private changeFiles(files: File[]) {
    this.files.set(files);
    this.notify(files);
  }

  private handleFiles(list: FileList | null | undefined) {
    const incoming = Array.from(list ?? []);
    this.changeFiles(this.multiple() ? mergeFiles(this.files(), incoming) : incoming);
  }

  protected handleChange(event: Event) {
    // Alanın kendi olayı, üst bileşenin dinlediği değişikliklerle karışmasın
    event.stopPropagation();
    this.handleFiles((event.target as HTMLInputElement).files);
  }

  protected handleRemove(file: File) {
    this._requestedFiles.delete(file.name);
    this.internalProgress.update((progress) =>
      Object.fromEntries(Object.entries(progress).filter(([name]) => name !== file.name)),
    );
    this.changeFiles(this.files().filter((item) => item.name !== file.name));
  }

  private setProgress(file: File, item: UploadProgressItem) {
    // Yükleme sürerken kaldırılan dosyanın ilerlemesi geri gelmez
    if (!this.files().some((current) => current.name === file.name)) return;
    this.internalProgress.update((progress) => ({ ...progress, [file.name]: item }));
  }

  private async runRequest(file: File) {
    const request = this.request();
    if (!request || this._requestedFiles.has(file.name)) return;

    const handleError = () =>
      this.setProgress(file, { percent: this.internalProgress()[file.name]?.percent ?? 0, status: "error" });

    this._requestedFiles.add(file.name);
    this.setProgress(file, { percent: 0, status: "uploading" });

    try {
      await request({
        file,
        onProgress: (percent) =>
          this.setProgress(file, { percent: Math.min(100, Math.max(0, percent)), status: "uploading" }),
        onSuccess: () => this.setProgress(file, { percent: 100, status: "success" }),
        onError: handleError,
      });
    } catch {
      handleError();
    }
  }

  protected handleDrag(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.isDisabled()) this.isDragging.set(event.type === "dragenter" || event.type === "dragover");
  }

  protected handleDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled()) return;

    if (event.dataTransfer?.files.length) this.handleFiles(event.dataTransfer.files);
    this.isDragging.set(false);
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (this.files().length > 0 || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    this.openFilePicker();
  }

  private async processFiles(files: File[]) {
    // Dosya alanı görünen listeyle aynı tutulur; form gönderilirse silinen dosya gitmez
    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));
    this._field().nativeElement.files = dataTransfer.files;

    if (files.length === 0) {
      this.internalProgress.set({});
      this._requestedFiles.clear();
    }

    const formData = new FormData();
    const validFiles = files.filter((file) => !getFileError(file, this.allowedTypes(), this.maxSize()));
    validFiles.forEach((file) => formData.append("file", file));

    const base64 = await Promise.all(validFiles.map(readAsDataUrl));
    if (this._processed !== files || !this._host.isConnected) return;

    this.selectionChange.emit({ formData, files, base64, isInvalidFileExist: validFiles.length < files.length });
    validFiles.forEach((file) => void this.runRequest(file));
  }
}
