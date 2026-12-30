import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../assets/css/components/form/select/styles.css";
import { filterOptions, hasOption, isSameOption, toggleOption, toggleOptions } from "./helpers";
import { HarCheckbox } from "../checkbox";
import { HarInput } from "../input/Input";
import { HarChip } from "../../data-display/chip";
import { HarIcon } from "../../icons";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import { HarPortal } from "../../../libs/core/application/hooks/HarPortal";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type ISelectLocale from "../../../libs/core/application/locales/select/ISelectLocale";
import SelectEN from "../../../libs/core/application/locales/select/en";
import SelectTR from "../../../libs/core/application/locales/select/tr";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { Option } from "../../../libs/infrastructure/types";

// Seçenek listesi ile alan arasındaki boşluk (px): --space-4. Odak çerçevesi görünür kalır.
const OPTIONS_GAP = 4;

// Liste açılmadan arama alanına odaklanmak sayfayı kaydırır (ms)
const SEARCH_FOCUS_DELAY = 250;

@Component({
  selector: "har-select",
  imports: [HarCheckbox, HarChip, HarIcon, HarInput, HarPortal, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarSelect), multi: true }],
  host: {
    class: "har-select-wrapper",
    "[class.has-label]": "!!label()",
    // Bu nitelikler kök yerine alana gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <ng-template #requiredMark>
      @if (hasRequiredMark()) {
        <span class="required" aria-hidden="true"> *</span>
      }
    </ng-template>

    <ng-template #clear>
      @if (config()?.clear && filled() && !locked()) {
        <button type="button" class="clear" [attr.aria-label]="t('Select.Clear.Text')" (click)="handleClear($event)">
          <svg harIcon="X" [size]="16"></svg>
        </button>
      }
    </ng-template>

    <ng-template #arrow>
      <span class="toggle-arrow" aria-hidden="true">
        <svg [harIcon]="open() ? 'ChevronUp' : 'ChevronDown'" [size]="16"></svg>
      </span>
    </ng-template>

    <ng-template #createField>
      <div class="no-options-field" (click)="handleCreate($event)">
        @if (createText()) {
          <span class="add-item"><span class="plus">+</span>{{ createText() }}</span>
        } @else {
          <span class="text">{{ t("Select.Empty.Text") }}</span>
        }
      </div>
    </ng-template>

    <!-- Çoklu seçimde etiket alanın üstünde sabit durur; tekli seçimde Input çizer -->
    @if (multiple() && label()) {
      <span class="har-input-label">{{ label() }}<ng-container [ngTemplateOutlet]="requiredMark" /></span>
    }

    <div class="har-select">
      @if (multiple()) {
        <div class="wrapper">
          <div
            #selections
            [class]="_selectionsClassName()"
            [style.clip-path]="_clipPath()"
            [attr.id]="id()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-labelledby]="ariaLabelledBy()"
            [attr.aria-describedby]="ariaDescribedBy()"
            (click)="handleToggle()"
          >
            <div class="items">
              @if (selectionCount()) {
                @if (filled()) {
                  <span class="selection-count">{{ t("Select.SelectionCount.Text", selectedOptions().length) }}</span>
                }
              } @else {
                @for (option of selectedOptions(); track option.value + "-" + option.text) {
                  <har-chip
                    [variant]="status()?.selected?.variant ?? 'outlined'"
                    [color]="status()?.selected?.color ?? 'primary'"
                    [size]="status()?.selected?.size ?? size()"
                    [border]="{ radius: 'full' }"
                    [text]="option.text"
                    [deletable]="!locked()"
                    (delete)="handleDelete(option)"
                  />
                }
              }
            </div>
            <ng-container [ngTemplateOutlet]="clear" />
            <ng-container [ngTemplateOutlet]="arrow" />
          </div>
          <span #floating class="placeholder" [class]="filled() ? 'visible' : 'hidden'" (click)="handleToggle()"
            >{{ placeholder() }}<ng-container [ngTemplateOutlet]="requiredMark"
          /></span>
        </div>

        @if (validation() && config()?.validation?.text === "visible") {
          <span class="har-validation-text">{{ validation()?.text }}</span>
        }
      } @else {
        <div class="single">
          <har-input
            [variant]="variant()"
            [color]="validation()?.text ? 'red' : color()"
            [border]="border()"
            [size]="size()"
            [upperCase]="upperCase()"
            [placeholder]="placeholder()"
            [label]="label()"
            [required]="hasRequiredMark()"
            [validation]="inputValidation()"
            [disabled]="isDisabled()"
            [readOnly]="readOnly()"
            [id]="id()"
            [name]="name()"
            autocomplete="off"
            [aria-label]="ariaLabel()"
            [aria-labelledby]="ariaLabelledBy()"
            [aria-describedby]="ariaDescribedBy()"
            [attributes]="inputAttributes()"
            [value]="inputText()"
            (valueChange)="handleType($event)"
            (click)="handleInputClick($event)"
          />
          <span class="actions">
            <ng-container [ngTemplateOutlet]="clear" />
            <ng-container [ngTemplateOutlet]="arrow" />
          </span>
        </div>
      }
    </div>

    <div *harPortal="open()" #list class="har-select-options">
      @if (multiple()) {
        <div class="search-field">
          <har-input
            #search
            [placeholder]="t('Select.Search.Placeholder')"
            [value]="searchText()"
            (valueChange)="changeSearch($event)"
          />
        </div>
      }

      @if (multiple() && filteredOptions().length > 0) {
        <div
          class="select-all"
          [class.selected]="allFilteredSelected()"
          role="button"
          tabindex="0"
          (click)="handleSelectAll()"
          (keydown.enter)="$event.preventDefault(); handleSelectAll()"
          (keydown.space)="$event.preventDefault(); handleSelectAll()"
        >
          <har-checkbox [checked]="allFilteredSelected()" [focusable]="false" aria-hidden="true" />
          <span class="label">{{ t(allFilteredSelected() ? "Select.ClearAll.Text" : "Select.SelectAll.Text") }}</span>
          <span class="count">{{ selectedFilteredCount() }}/{{ filteredOptions().length }}</span>
        </div>
      }

      @if (filteredOptions().length > 0) {
        <ul role="listbox" [id]="uid + '-list'" [attr.aria-multiselectable]="multiple() || null">
          @if (canCreate()) {
            <li><ng-container [ngTemplateOutlet]="createField" /></li>
          }
          @for (option of filteredOptions(); track option.value + "-" + option.text; let index = $index) {
            <li
              role="option"
              [id]="uid + '-option-' + index"
              [attr.aria-selected]="isSelected(option)"
              [class.selected]="isSelected(option)"
              [class.navigate-with-arrow-keys]="navigationIndex() === index"
              (click)="handleSelect(option)"
            >
              @if (multiple()) {
                <har-checkbox [checked]="isSelected(option)" [focusable]="false" aria-hidden="true" />
              }
              <span>{{ option.text }}</span>
            </li>
          }
        </ul>
      } @else if (creatable()) {
        <ng-container [ngTemplateOutlet]="createField" />
      } @else {
        <div class="no-options-field">
          <span class="text">{{ t("Select.Empty.Text") }}</span>
        </div>
      }
    </div>
  `,
})
export class HarSelect<T extends Option | Option[] | undefined = Option | Option[] | undefined> extends HarControl<T> {
  readonly options = input<IProps["options"]>([]);
  /** Tek seçimde seçenek, `multiple` ile seçenek dizisi. */
  readonly value = model<T>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly selectionCount = input(false, { transform: booleanAttribute });
  readonly status = input<IProps["status"]>();
  readonly label = input<IProps["label"]>();
  readonly placeholder = input<IProps["placeholder"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly size = input<IProps["size"]>("md");
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly creatable = input(false, { transform: booleanAttribute });
  readonly serverSearch = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly attributes = input<IProps["attributes"]>();
  readonly config = input<IProps["config"]>({ clear: true, validation: { text: "visible" } });
  readonly id = input<string>();
  readonly name = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  /** Arama metni değişince çalışır; arama temizlenince boş metin verir. */
  readonly search = output<string>();
  /** `creatable` iken listede olmayan metin eklenince çalışır. */
  readonly create = output<Option>();

  // refs
  private readonly _input = viewChild(HarInput);
  private readonly _search = viewChild<HarInput>("search");
  private readonly _selections = viewChild<ElementRef<HTMLElement>>("selections");
  private readonly _floating = viewChild<ElementRef<HTMLElement>>("floating");
  private readonly _list = viewChild<ElementRef<HTMLElement>>("list");

  // states
  protected readonly open = signal(false);
  protected readonly searchText = signal("");
  /** Tekli seçimde liste açıkken alana yazılan arama metni. */
  private readonly typedText = signal("");
  protected readonly navigationIndex = signal(0);
  private readonly placeholderWidth = signal(0);

  // hooks
  protected readonly uid = UID.Next("har-select");
  protected readonly t = useTranslation<ISelectLocale>(() => this.config()?.locale, { tr: SelectTR, en: SelectEN }).t;

  // variables
  protected readonly locked = computed(() => this.isDisabled() || this.readOnly());
  protected readonly selectedOptions = computed<Option[]>(() => {
    const value = this.value();
    return Array.isArray(value) ? value : value ? [value] : [];
  });
  private readonly selectedOption = computed<Option | undefined>(() => this.selectedOptions()[0]);
  protected readonly filled = computed(() => this.selectedOptions().length > 0);
  /** Zorunluluk işareti: required verilmişse ya da validation tanımlıysa görünür. */
  protected readonly hasRequiredMark = computed(() => this.required() || Boolean(this.validation()));
  protected readonly filteredOptions = computed(() =>
    this.serverSearch() ? this.options() : filterOptions(this.options(), this.searchText()),
  );
  protected readonly inputText = computed(() =>
    this.open() ? this.typedText() : (this.selectedOption()?.text ?? ""),
  );
  protected readonly createText = computed(() => (this.multiple() ? this.searchText() : this.typedText()));
  protected readonly canCreate = computed(() => {
    const text = this.searchText().toLowerCase();
    return this.creatable() && text !== "" && !this.options().some((option) => option.text.toLowerCase() === text);
  });
  protected readonly selectedFilteredCount = computed(
    () => this.filteredOptions().filter((option) => hasOption(this.selectedOptions(), option)).length,
  );
  protected readonly allFilteredSelected = computed(
    () => this.filteredOptions().length > 0 && this.selectedFilteredCount() === this.filteredOptions().length,
  );
  protected readonly inputValidation = computed(() => {
    const validation = this.validation();
    if (!validation) return undefined;
    return { ...validation, text: this.config()?.validation?.text === "visible" ? validation.text : "" };
  });
  protected readonly inputAttributes = computed(() => {
    const isOpen = this.open();
    const text = this.selectedOption()?.text;

    return {
      role: "combobox",
      "aria-haspopup": "listbox",
      "aria-expanded": isOpen,
      "aria-controls": isOpen ? `${this.uid}-list` : undefined,
      "aria-activedescendant":
        isOpen && this.filteredOptions().length > 0 ? `${this.uid}-option-${this.navigationIndex()}` : undefined,
      // Alan aramaya açılırken seçili değer yer tutucu olarak görünür kalır
      ...(isOpen && text ? { placeholder: text } : {}),
      ...this.attributes(),
    };
  });
  /** Yüzen etiketin geldiği yerde alanın üst çizgisi kesilir. */
  protected readonly _clipPath = computed(() => {
    if (!this.filled() || this.label() || this.placeholderWidth() <= 0) return null;
    const clip = `calc(${this.placeholderWidth()}px + 7px)`;
    return `polygon(-15px 0, 10px -5px, 10px 5px, ${clip} 5px, ${clip} -5px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`;
  });
  protected readonly _selectionsClassName = computed(() =>
    [
      "selections",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : "gray",
        this.border(),
        this.size(),
      ),
      this.isDisabled() ? "disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._selections()?.nativeElement ?? this._input()?.inputElement, this.validation);

    // Çoklu seçimde her seçimden sonra arama temizlenir; sıradaki seçenek tüm listeden aranır
    effect(() => {
      this.selectedOptions();
      if (untracked(this.multiple)) untracked(() => this.changeSearch(""));
    });

    // Açıkken kapatılan alanın listesi de kapanır
    effect(() => {
      if (this.locked()) untracked(this.close);
    });

    // Yüzen etiketin çerçevede açtığı boşluk, etiketin genişliği kadardır
    afterRenderEffect(() => {
      this.placeholder();
      this.filled();
      this.hasRequiredMark();
      this.placeholderWidth.set(this._floating()?.nativeElement.getBoundingClientRect().width ?? 0);
    });

    // Seçim ya da arama listenin ve alanın yüksekliğini değiştirir; liste alana göre yeniden yerleşir
    afterRenderEffect(() => {
      this.filteredOptions();
      this.value();
      if (this._list()) this.handlePosition();
    });

    afterRenderEffect(() => {
      this.navigationIndex();
      this._list()
        ?.nativeElement.querySelector(".navigate-with-arrow-keys")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    afterRenderEffect((onCleanup) => {
      if (!this._list()) return;

      const timeout = window.setTimeout(() => untracked(this._search)?.focus(), SEARCH_FOCUS_DELAY);
      window.addEventListener("blur", this.close);
      window.addEventListener("resize", this.handlePosition);
      document.addEventListener("click", this.handleClickOutside);
      document.addEventListener("keydown", this.handleKeys, true);

      onCleanup(() => {
        window.clearTimeout(timeout);
        window.removeEventListener("blur", this.close);
        window.removeEventListener("resize", this.handlePosition);
        document.removeEventListener("click", this.handleClickOutside);
        document.removeEventListener("keydown", this.handleKeys, true);
      });
    });
  }

  // methods
  writeValue(value: T | null | undefined) {
    this.value.set(value ?? undefined);
  }

  focus() {
    this._input()?.focus();
  }

  protected isSelected(option: Option) {
    return this.selectedOptions().some((item) => item.value === option.value);
  }

  private change(next: Option | Option[] | undefined) {
    this.value.set(next as T);
    this.notify(next as T);
  }

  protected changeSearch(next: string) {
    if (next === this.searchText()) return;
    this.searchText.set(next);
    this.navigationIndex.set(0);
    this.search.emit(next);
  }

  private show() {
    this.typedText.set("");
    this.navigationIndex.set(0);
    this.open.set(true);
  }

  private readonly close = () => {
    if (!this.open()) return;
    this.open.set(false);
    this.changeSearch("");
  };

  protected handleToggle() {
    if (this.locked()) return;
    if (this.open()) this.close();
    else this.show();
  }

  // Etikete basınca tarayıcı alana ikinci bir tıklama gönderir; yalnız alanın kendi tıklaması sayılır
  protected handleInputClick(event: MouseEvent) {
    if (event.target === this._input()?.inputElement) this.handleToggle();
  }

  protected handleType(text: string) {
    if (!this.open()) {
      // Kapalı alanda seçili metnin sonuna yazılan karakter arama sayılmaz, yalnızca listeyi açar
      const isSearch = !this.selectedOption();
      this.show();
      if (!isSearch) return;
    }
    this.typedText.set(text);
    this.changeSearch(text);
  }

  protected handleSelect(option: Option) {
    if (this.multiple()) {
      this.change(toggleOption(this.selectedOptions(), option));
      return;
    }
    this.change(option);
    this.close();
  }

  protected handleDelete(option: Option) {
    this.change(this.selectedOptions().filter((item) => !isSameOption(item, option)));
  }

  protected handleSelectAll() {
    this.change(toggleOptions(this.selectedOptions(), this.filteredOptions()));
  }

  protected handleClear(event: MouseEvent) {
    event.stopPropagation();
    this.change(this.multiple() ? [] : undefined);
    this.close();
  }

  protected handleCreate(event: MouseEvent) {
    event.stopPropagation();
    const text = this.createText();
    if (!text) return;
    this.create.emit({ value: "", text });
    this.close();
  }

  private readonly handlePosition = () => {
    const list = this._list()?.nativeElement;
    const anchor = this._input()?.inputElement ?? this._selections()?.nativeElement;
    if (!list || !anchor) return;

    const listRect = list.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const top =
      anchorRect.top > window.innerHeight / 2
        ? anchorRect.top - listRect.height - OPTIONS_GAP
        : anchorRect.top + anchorRect.height + OPTIONS_GAP;

    Object.assign(list.style, {
      visibility: "visible",
      opacity: "1",
      top: `${top + window.scrollY}px`,
      left: `${anchorRect.left + window.scrollX}px`,
      minWidth: "var(--size-200)",
      width: `${anchorRect.width}px`,
    });
  };

  private readonly handleKeys = (event: KeyboardEvent) => {
    const { key } = event;
    const last = this.filteredOptions().length - 1;
    // Düğmelerin ve "Tümünü seç" satırının kendi Enter davranışı vardır
    const isOnButton = Boolean((event.target as HTMLElement).closest?.('button, [role="button"]'));

    if (key === "ArrowUp" || key === "ArrowLeft") {
      if (last >= 0) this.navigationIndex.update((index) => (index > 0 ? index - 1 : last));
    } else if (key === "ArrowDown" || key === "ArrowRight") {
      if (last >= 0) this.navigationIndex.update((index) => (index >= last ? 0 : index + 1));
    } else if (key === "Enter" && !isOnButton) {
      const option = this.filteredOptions()[this.navigationIndex()];
      if (!option) return;
      // Liste açıkken Enter seçer; içinde bulunulan formu göndermez
      event.preventDefault();
      this.handleSelect(option);
    } else if (key === "Escape") {
      // Modal içindeyse Escape yalnız listeyi kapatır
      event.stopPropagation();
      this.close();
    }
  };

  // Tıklama sırasında ikon değişip DOM'dan kopabilir; bu yüzden hedef yerine olayın yoluna bakılır
  private readonly handleClickOutside = (event: MouseEvent) => {
    const path = event.composedPath();
    const inside = [
      this._list()?.nativeElement,
      this._selections()?.nativeElement.parentElement,
      this._input()?.inputElement?.closest(".single"),
    ];
    // Liste body'ye taşınır; tetikleyicinin dışında sayılırsa menü seçimden önce kapanır
    if (!inside.some((element) => element && path.includes(element))) this.close();
  };
}
