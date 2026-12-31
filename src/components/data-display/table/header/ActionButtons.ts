import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { Actions } from "../IProps";
import { HarPopover } from "../../../feedback/popover";
import { HarTooltip } from "../../../feedback/tooltip";
import { HarButton } from "../../../form/button";
import { HarUpload } from "../../../form/upload";
import type { IUploadSelection } from "../../../form/upload/IProps";
import { HarIcon } from "../../../icons";
import { HarColumn } from "../../../layout/grid-system/column/Column";
import { HarFlex } from "../../../layout/grid-system/flex/Flex";
import { HarRow } from "../../../layout/grid-system/row/Row";
import CONTENT from "../../../../libs/infrastructure/shared/CONTENT";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";

const ICONS = { import: "Import", export: "Export", create: "Add", delete: "Trash-Fill" } as const;

@Component({
  selector: "har-table-actions",
  imports: [
    HarButton,
    HarColumn,
    HarFlex,
    HarIcon,
    HarPopover,
    HarRow,
    HarTooltip,
    HarUpload,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <!-- Tıklama ve Popover'ın eklediği nitelikler ipucunun kutusuna değil düğmeye gider -->
    <ng-template #trigger let-name="name" let-label="label" let-tooltip="tooltip">
      <ng-template #icon><svg [harIcon]="$any(ICONS)[name]" [size]="16"></svg></ng-template>
      @if (labeled()) {
        <button
          harButton
          variant="outlined"
          color="gray"
          size="sm"
          [icon]="{ element: icon }"
          (click)="handleClick($event, name)"
          >{{ label }}</button
        >
      } @else {
        <har-tooltip [text]="tooltip"
          ><button
            harButton
            variant="outlined"
            color="gray"
            size="sm"
            shape="square"
            [icon]="{ element: icon }"
            [attr.aria-label]="tooltip"
            (click)="handleClick($event, name)"
          ></button
        ></har-tooltip>
      }
    </ng-template>

    <har-flex flexDirection="row" justifyContent="flex-end" alignItems="center" gap="var(--space-8)">
      @if (actions().import; as action) {
        <ng-template #importContent>
          @if (!CONTENT.IsEmpty(action.prefixItem)) {
            <har-row>
              <har-column [size]="12"
                ><ng-container [ngTemplateOutlet]="CONTENT.Template(action.prefixItem)" />{{
                  CONTENT.Text(action.prefixItem)
                }}</har-column
              >
            </har-row>
          }
          <har-row>
            <har-column [size]="12">
              <har-upload
                fullWidth
                [text]="action.buttonText ?? t()('Table.Actions.Import.Upload')"
                [allowedTypes]="action.allowedTypes"
                [config]="{ locale: locale() }"
                [(files)]="files"
                (selectionChange)="handleSelection($event)"
              />
            </har-column>
          </har-row>
          <ng-container [ngTemplateOutlet]="CONTENT.Template(action.suffixItem)" />{{ CONTENT.Text(action.suffixItem) }}
        </ng-template>

        <har-popover
          confirmable
          windowBlur
          [title]="action.title ?? t()('Table.Actions.Import.Title')"
          [message]="action.message ?? t()('Table.Actions.Import.Message')"
          [content]="importContent"
          [config]="{ buttons: { okay: t()('Table.Actions.Import.Confirm'), cancel: t()('Table.Actions.Cancel') } }"
          (confirm)="handleImport($event)"
          ><ng-container
            [ngTemplateOutlet]="trigger"
            [ngTemplateOutletContext]="{
              name: 'import',
              label: action.text ?? t()('Table.Actions.Import.Button.Text'),
              tooltip: t()('Table.Actions.Import.Button.Text'),
            }"
        /></har-popover>
      }

      @if (actions().export; as action) {
        <har-popover
          confirmable
          windowBlur
          [title]="action.title ?? t()('Table.Actions.Export.Title')"
          [message]="action.message ?? t()('Table.Actions.Export.Message')"
          [content]="action.content"
          [config]="{ buttons: { okay: t()('Table.Actions.Export.Confirm'), cancel: t()('Table.Actions.Cancel') } }"
          (confirm)="$event && action.onClick()"
          ><ng-container
            [ngTemplateOutlet]="trigger"
            [ngTemplateOutletContext]="{
              name: 'export',
              label: action.text ?? t()('Table.Actions.Export.Button.Text'),
              tooltip: t()('Table.Actions.Export.Button.Text'),
            }"
        /></har-popover>
      }

      @if (actions().create; as action) {
        <ng-container
          [ngTemplateOutlet]="trigger"
          [ngTemplateOutletContext]="{
            name: 'create',
            label: action.text ?? t()('Table.Actions.Create.Button.Text'),
            tooltip: t()('Table.Actions.Create.Button.Text'),
          }"
        />
      }

      @if (actions().delete; as action) {
        <har-popover
          confirmable
          [title]="action.title ?? t()('Table.Actions.Delete.Title')"
          [message]="action.message ?? t()('Table.Actions.Delete.Message')"
          [config]="{ buttons: { okay: t()('Table.Actions.Delete.Confirm'), cancel: t()('Table.Actions.Cancel') } }"
          (confirm)="$event && action.onClick()"
          ><ng-container
            [ngTemplateOutlet]="trigger"
            [ngTemplateOutletContext]="{
              name: 'delete',
              label: action.text ?? t()('Table.Actions.Delete.Button.Text'),
              tooltip: t()('Table.Actions.Delete.Button.Text'),
            }"
        /></har-popover>
      }
    </har-flex>
  `,
})
export class HarTableActions {
  readonly actions = input.required<Actions>();
  readonly locale = input<string>();
  readonly t = input.required<(key: Extract<keyof ITableLocale, string>, ...args: unknown[]) => string>();
  /** Ekle düğmesinden sonra; tablo yeni satırları denetime verir. */
  readonly created = output<void>();

  // refs
  private _selection: IUploadSelection | undefined;

  // states
  protected readonly files = signal<File[]>([]);

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly ICONS = ICONS;
  protected readonly labeled = computed(() => (this.actions().appearance ?? "labeled") === "labeled");

  // methods
  protected handleSelection(selection: IUploadSelection) {
    this._selection = selection;
  }

  protected handleImport(confirm: boolean) {
    if (confirm) {
      this.actions().import?.onClick(this._selection?.formData, this.files(), this._selection?.base64 ?? []);
    } else this.files.set([]);
  }

  /** Diğer düğmelerin tıklamasını Popover karşılar. */
  protected handleClick(event: MouseEvent, name: keyof typeof ICONS) {
    if (name !== "create") return;

    this.actions().create?.onClick(event);
    this.created.emit();
  }
}
