import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import type { ValidationError } from "./IProps";
import type { UploadProgress } from "../../../libs/infrastructure/types";
import { HarUploadButtons } from "./Buttons";
import { HarUploadProgress } from "./FileProgress";
import { formatFileSize, readAsDataUrl } from "./helpers";
import { getFileIcon, getReadableType } from "./icons";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

const isImage = (file: File) => file.type.includes("image");

/** Dosya varken önizlemeyi ve listeyi, yokken kendi içeriğini gösteren bırakma alanı. */
@Component({
  selector: "div[harUploadDropzone]",
  imports: [HarIcon, HarUploadButtons, HarUploadProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (selected(); as item) {
      <div class="preview" [class.is-uploading]="item.status === 'uploading'" (click)="$event.stopPropagation()">
        @if (item.isImage) {
          <img [attr.src]="item.preview" class="selected-image" [alt]="item.file.name" />
        } @else {
          <div class="preview-fallback">
            <span class="preview-fallback-icon"><svg [harIcon]="item.icon" [size]="32"></svg></span>
            <span>{{ t("Upload.NoPreview") }}</span>
          </div>
        }

        <div harUploadButtons [file]="item.file" [locale]="locale()" (remove)="remove.emit($event)"></div>

        <div class="informations">
          <div class="file-copy">
            <span class="file-name" [title]="item.file.name">{{ item.file.name }}</span>

            <div class="file-meta">
              <span class="file-size">{{ item.size.value }} {{ item.size.unit }}</span>
              <span class="file-meta-sep" aria-hidden="true">·</span>
              <span class="file-type">{{ item.readableType }}</span>
              @if (files().length > 1) {
                <span class="file-meta-sep" aria-hidden="true">·</span>
                <span class="file-index">{{ item.order }} / {{ files().length }}</span>
              }
            </div>
          </div>

          <har-upload-progress [progress]="progress()[item.file.name]" [locale]="locale()" />
        </div>
      </div>

      @if (files().length > 1) {
        <div
          class="items"
          role="listbox"
          [attr.aria-label]="t('Upload.Files', files().length)"
          (click)="$event.stopPropagation()"
        >
          <div class="items-header">{{ t("Upload.Files", files().length) }}</div>
          @for (card of items(); track card.file.name) {
            <div
              role="option"
              tabindex="0"
              class="item"
              [class.is-selected]="card.file === item.file"
              [class.is-uploading]="card.status === 'uploading'"
              [class.is-success]="card.status === 'success'"
              [class.is-error]="card.status === 'error' || card.message"
              [attr.aria-selected]="card.file === item.file"
              (click)="handleSelect($event, card.file)"
              (keydown)="handleKeyDown($event, card.file)"
            >
              <div class="thumb">
                @if (card.isImage) {
                  <img [attr.src]="card.preview" alt="" />
                } @else {
                  <svg [harIcon]="card.icon" [size]="20"></svg>
                }

                @if (card.message) {
                  <div class="error" [title]="card.message">
                    <svg harIcon="ExclamationDiamond-Fill" [size]="12"></svg>
                  </div>
                }
              </div>

              <div class="item-copy">
                <span class="item-name" [title]="card.file.name">{{ card.file.name }}</span>
                <span class="item-meta">{{ card.size.value }} {{ card.size.unit }}</span>
              </div>

              <div
                harUploadButtons
                [file]="card.file"
                [locale]="locale()"
                [actions]="REMOVE"
                (remove)="remove.emit($event)"
              ></div>
            </div>
          }
        </div>
      }
    } @else {
      <ng-content />
    }
  `,
})
export class HarUploadDropzone {
  readonly files = input.required<File[]>();
  readonly validationErrors = input.required<ValidationError[]>();
  readonly progress = input.required<UploadProgress>();
  readonly locale = input<string>();
  readonly remove = output<File>();

  // states
  private readonly selectedName = signal<string | undefined>(undefined);
  private readonly previews = signal<Record<string, string>>({});

  // hooks
  protected readonly t = useTranslation<IUploadLocale>(this.locale, { tr: UploadTR, en: UploadEN }).t;

  // variables
  protected readonly REMOVE = ["remove" as const];
  protected readonly items = computed(() =>
    this.files().map((file, index) => ({
      file,
      order: index + 1,
      message: this.validationErrors().find((error) => error.fileName === file.name)?.message,
      status: this.progress()[file.name]?.status,
      size: formatFileSize(file.size),
      icon: getFileIcon(file.type),
      readableType: getReadableType(file),
      isImage: isImage(file),
      preview: this.previews()[file.name] as string | undefined,
    })),
  );
  // Seçili dosya listeden silinirse ilk dosyaya dönülür
  protected readonly selected = computed(
    () => this.items().find(({ file }) => file.name === this.selectedName()) ?? this.items().at(0),
  );

  constructor() {
    // effects
    // Görseller önizleme için okunur; okuma bitmeden liste değişirse eski sonuç atılır
    afterRenderEffect((onCleanup) => {
      const images = this.files().filter(isImage);
      let isCancelled = false;
      onCleanup(() => {
        isCancelled = true;
      });

      Promise.all(images.map(async (file) => [file.name, await readAsDataUrl(file)] as const)).then(
        (entries) => {
          if (!isCancelled) this.previews.set(Object.fromEntries(entries));
        },
        // Okunamayan görsel yalnız önizlemesiz kalır
        () => undefined,
      );
    });
  }

  // methods
  protected handleSelect(event: Event, file: File) {
    event.stopPropagation();
    this.selectedName.set(file.name);
  }

  protected handleKeyDown(event: KeyboardEvent, file: File) {
    // Satırın içindeki sil düğmesinin kendi klavye davranışı vardır
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    this.handleSelect(event, file);
  }
}
