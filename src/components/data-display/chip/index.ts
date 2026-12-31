import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/chip/styles.css";
import { HarIcon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IChipLocale from "../../../libs/core/application/locales/chip/IChipLocale";
import ChipEN from "../../../libs/core/application/locales/chip/en";
import ChipTR from "../../../libs/core/application/locales/chip/tr";
import CONTENT from "../../../libs/infrastructure/shared/CONTENT";
import Utils from "../../../libs/infrastructure/shared/Utils";

@Component({
  selector: "har-chip",
  imports: [NgTemplateOutlet, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "_chipClassName()",
    "[style.background-color]": "customColor()",
    "[style.color]": "customColor() ? 'var(--black)' : null",
  },
  template: `
    <ng-template #graphic>
      <span class="icon">
        <ng-container [ngTemplateOutlet]="CONTENT.Template(icon()?.element)" />
        @if (CONTENT.IconName(icon()?.element); as name) {
          <svg [harIcon]="name"></svg>
        } @else {
          {{ CONTENT.Text(icon()?.element) }}
        }
      </span>
    </ng-template>
    <ng-template #photo let-image>
      <span class="image">
        <img [src]="image.src" [alt]="image.alt ?? ''" [style.object-fit]="image.fit ?? 'cover'" loading="lazy" />
      </span>
    </ng-template>

    @if (startImage(); as image) {
      <ng-container [ngTemplateOutlet]="photo" [ngTemplateOutletContext]="{ $implicit: image }" />
    }
    @if (icon()?.element && iconPosition() === "start") {
      <ng-container [ngTemplateOutlet]="graphic" />
    }
    <span class="label" [style.text-transform]="upperCase() ? 'uppercase' : null">{{ text() }}</span>
    @if (icon()?.element && iconPosition() === "end") {
      <ng-container [ngTemplateOutlet]="graphic" />
    }
    @if (endImage(); as image) {
      <ng-container [ngTemplateOutlet]="photo" [ngTemplateOutletContext]="{ $implicit: image }" />
    }
    @if (deletable()) {
      <button
        type="button"
        class="har-chip-delete"
        [attr.aria-label]="config()?.delete?.label ?? t('Chip.Delete')"
        [attr.tabindex]="config()?.delete?.tabIndex"
        (click)="handleDelete($event)"
      >
        <svg harIcon="X" [size]="12"></svg>
      </button>
    }
  `,
})
export class HarChip {
  readonly text = input.required<IProps["text"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("primary");
  readonly border = input<IProps["border"]>({ radius: "full" });
  readonly size = input<IProps["size"]>("md");
  readonly icon = input<IProps["icon"]>();
  readonly image = input<IProps["image"]>();
  readonly customColor = input<IProps["customColor"]>();
  readonly fontWeight = input<IProps["fontWeight"]>();
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly deletable = input(false, { transform: booleanAttribute });
  readonly config = input<IProps["config"]>();

  readonly delete = output<MouseEvent>();

  // hooks
  protected readonly t = useTranslation<IChipLocale>(() => this.config()?.locale, { tr: ChipTR, en: ChipEN }).t;

  // variables
  protected readonly CONTENT = CONTENT;
  protected readonly iconPosition = computed(() => this.icon()?.position ?? "start");
  private readonly images = computed(() => {
    const image = this.image();
    return image ? (Array.isArray(image) ? image : [image]) : [];
  });
  protected readonly startImage = computed(() => this.images().find((item) => (item.position ?? "start") === "start"));
  protected readonly endImage = computed(() => this.images().find((item) => item.position === "end"));
  protected readonly _chipClassName = computed(() => {
    const _className: string[] = [
      "har-chip",
      ...Utils.GetClassName(this.variant(), undefined, this.color(), this.border(), this.size()),
    ];
    if (this.fontWeight()) _className.push(`font-weight-${this.fontWeight()}`);
    if (this.deletable()) _className.push("deletable");
    if (this.startImage()) _className.push("has-image-start");
    if (this.endImage()) _className.push("has-image-end");

    return _className.join(" ");
  });

  // methods
  protected handleDelete(event: MouseEvent) {
    // Silme, chip'in kendi tıklamasını tetiklemesin.
    event.stopPropagation();
    this.delete.emit(event);
  }
}
