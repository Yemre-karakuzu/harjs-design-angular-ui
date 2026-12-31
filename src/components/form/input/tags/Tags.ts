import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/input/tags.css";
import { HarChip } from "../../../data-display/chip";
import { HarIcon } from "../../../icons";
import { HarAttributes } from "../../../../libs/core/application/hooks/HarAttributes";
import type { AttributeMap } from "../../../../libs/core/application/hooks/HarAttributes";
import { HarControl } from "../../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";
import type IInputLocale from "../../../../libs/core/application/locales/input/IInputLocale";
import InputEN from "../../../../libs/core/application/locales/input/en";
import InputTR from "../../../../libs/core/application/locales/input/tr";
import UID from "../../../../libs/infrastructure/shared/UID";
import Utils from "../../../../libs/infrastructure/shared/Utils";
import type { InputTagRejection, InputTagRejectReason } from "../../../../libs/infrastructure/types";
import { convertToUpperCase } from "../helpers";
import { addTags, getTagKeys, highlightAfterRemoval, moveHighlight, removeTag, splitTags, updateTag } from "./helpers";
import type { ITagRules } from "./helpers";

const DEFAULT_DELIMITER = ",";

const REJECT_MESSAGE: Record<InputTagRejectReason, keyof IInputLocale> = {
  max: "Input.Tags.Rejected.Max",
  duplicate: "Input.Tags.Rejected.Duplicate",
  invalid: "Input.Tags.Rejected.Invalid",
};

interface IEditing {
  index: number;
  text: string;
  invalid?: boolean;
}

// Klavye odağı hep metin alanındadır; oklar etiketler üzerinde yalnızca vurguyu gezdirir.
@Component({
  selector: "har-input-tags",
  imports: [HarAttributes, HarChip, HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HarInputTags), multi: true }],
  host: {
    "[class]": "_tagsClassName()",
    // Bu nitelikler kök yerine metin alanına gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @if (label()) {
      <label class="label" [attr.for]="inputId()"
        >{{ label() }}@if (hasRequiredMark()) {<span class="required" aria-hidden="true"> *</span>}</label
      >
    }

    <div class="field" (mousedown)="handleFieldMouseDown($event)">
      @if (floated()) {
        <label class="placeholder" [attr.for]="inputId()"
          >{{ placeholder() }}@if (hasRequiredMark()) {<span class="required" aria-hidden="true"> *</span>}</label
        >
      }

      <div class="items">
        @if (items().length > 0) {
          <ul class="tags" role="list" [attr.aria-label]="label() ?? placeholder() ?? t('Input.Tags.Label')">
            @for (item of items(); track item.key; let index = $index) {
              @if (editing()?.index === index) {
                <li>
                  <input
                    #edit
                    class="edit"
                    autocomplete="off"
                    [value]="editing()!.text"
                    [size]="editing()!.text.length || 1"
                    [attr.maxlength]="maxLength()"
                    [attr.aria-label]="t('Input.Tags.Edit', item.value)"
                    [attr.aria-invalid]="editing()!.invalid || null"
                    (input)="handleEditInput(index, $event)"
                    (keydown)="handleEditKeyDown($event)"
                    (blur)="commitEditing(false)"
                  />
                </li>
              } @else {
                <li
                  [class.highlighted]="activeIndex() === index"
                  (click)="handleTagClick(index)"
                  (dblclick)="startEditing(index)"
                >
                  <!-- Silme düğmesi sekme sırasını uzatmaz; klavyede silme ok tuşları ve Backspace/Delete ile yapılır -->
                  <har-chip
                    [variant]="item.appearance?.variant ?? 'outlined'"
                    [color]="item.appearance?.color ?? 'primary'"
                    [size]="item.appearance?.size ?? size()"
                    [border]="item.appearance?.border ?? { radius: 'full' }"
                    [icon]="item.appearance?.icon"
                    [text]="item.value"
                    [config]="{ delete: { label: t('Input.Tags.Delete', item.value), tabIndex: -1 } }"
                    [deletable]="!locked()"
                    (delete)="remove(index)"
                  />
                </li>
              }
            }
          </ul>
        }

        <input
          #input
          class="text"
          [harAttributes]="inputAttributes()"
          [value]="text()"
          [disabled]="isDisabled()"
          [readOnly]="readOnly()"
          [required]="required() && items().length === 0"
          (input)="handleInput($event)"
          (keydown)="handleKeyDown($event)"
          (paste)="handlePaste($event)"
          (blur)="handleBlur($event)"
          (mousedown)="highlight(null)"
        />
      </div>

      @if (config()?.clear !== false && !locked() && items().length > 0) {
        <button type="button" class="clear" [attr.aria-label]="t('Input.Tags.Clear')" (click)="handleClear()">
          <svg harIcon="X" [size]="16"></svg>
        </button>
      }
    </div>

    <!-- Form gönderiminde her etiket aynı adla ayrı bir değerdir: formData.getAll(name) -->
    @if (name()) {
      @for (item of items(); track item.key) {
        <input type="hidden" [name]="name()" [value]="item.value" [disabled]="isDisabled()" />
      }
    }

    <span class="sr-only" role="status">{{ announcement() }}</span>

    @if (validation()?.text) {
      <span [id]="inputId() + '-error'" class="har-validation-text">{{ validation()?.text }}</span>
    }
  `,
})
export class HarInputTags extends HarControl<string[]> {
  readonly value = input<IProps["value"]>();
  readonly defaultValue = input<IProps["defaultValue"]>();
  readonly inputValue = input<IProps["inputValue"]>();
  readonly defaultInputValue = input<IProps["defaultInputValue"]>();
  readonly label = input<IProps["label"]>();
  readonly placeholder = input<IProps["placeholder"]>();
  readonly max = input<IProps["max"]>();
  readonly maxLength = input<IProps["maxLength"]>();
  readonly sanitize = input<IProps["sanitize"]>();
  readonly validate = input<IProps["validate"]>();
  readonly tag = input<IProps["tag"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly size = input<IProps["size"]>("md");
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly attributes = input<IProps["attributes"]>();
  readonly config = input<IProps["config"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  readonly valueChange = output<string[]>();
  readonly inputValueChange = output<string>();
  /** Etiket kabul edilmediğinde çalışır. */
  readonly reject = output<InputTagRejection>();
  /** Klavye ya da tıklama ile vurgulanan etiket değiştiğinde çalışır. */
  readonly highlighted = output<{ index: number; value: string } | undefined>();

  // refs
  private readonly _root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _input = viewChild.required<ElementRef<HTMLInputElement>>("input");
  private readonly _edit = viewChild<ElementRef<HTMLInputElement>>("edit");
  // Düzenleme Enter/Escape ile bitince alanın blur olayı ikinci kez kaydetmesin
  private _isEditing = false;

  // states
  private readonly tags = linkedSignal<string[] | undefined, string[]>({
    source: this.value,
    computation: (value, previous) => value ?? (previous ? [] : (untracked(this.defaultValue) ?? [])),
  });
  protected readonly text = linkedSignal<string | undefined, string>({
    source: this.inputValue,
    computation: (value, previous) => value ?? (previous ? "" : (untracked(this.defaultInputValue) ?? "")),
  });
  private readonly highlightedIndex = signal<number | null>(null);
  protected readonly editing = signal<IEditing | null>(null);
  protected readonly announcement = signal("");

  // hooks
  private readonly _injector = inject(Injector);
  private readonly _uid = UID.Next("har-input-tags");
  protected readonly t = useTranslation<IInputLocale>(() => this.config()?.locale, { tr: InputTR, en: InputEN }).t;

  // variables
  protected readonly inputId = computed(() => this.id() ?? this._uid);
  protected readonly locked = computed(() => this.isDisabled() || this.readOnly());
  private readonly editable = computed(() => Boolean(this.config()?.editable) && !this.locked());
  private readonly delimiter = computed(() => this.config()?.delimiter ?? DEFAULT_DELIMITER);
  protected readonly items = computed(() => {
    const tags = this.tags();
    const keys = getTagKeys(tags);
    const tag = this.tag();
    return tags.map((value, index) => ({
      key: keys[index],
      value,
      appearance: typeof tag === "function" ? tag(value, index) : tag,
    }));
  });
  /** Dışarıdan verilen liste kısalırsa eski vurgu geçersiz kalır. */
  protected readonly activeIndex = computed(() => {
    const index = this.highlightedIndex();
    return index !== null && index < this.tags().length ? index : null;
  });
  protected readonly hasRequiredMark = computed(() => this.required() || Boolean(this.validation()));
  private readonly invalid = computed(() => {
    const max = this.max();
    return Boolean(this.validation()?.text) || (max !== undefined && this.tags().length > max);
  });
  /** Etiket yoksa placeholder, alan doluyken çerçevenin üstüne çıkan etikettir (Input ile aynı). */
  protected readonly floated = computed(
    () => !this.label() && Boolean(this.placeholder()) && (this.tags().length > 0 || this.text().length > 0),
  );
  protected readonly inputPlaceholder = computed(() => {
    const placeholder = this.placeholder();
    const max = this.max();
    const count = this.tags().length;

    if (this.label()) {
      const isFull = max !== undefined && !this.config()?.overflow && count >= max;
      return isFull ? undefined : placeholder;
    }
    return placeholder && count === 0 ? `${placeholder}${this.hasRequiredMark() ? " *" : ""}` : undefined;
  });
  protected readonly inputAttributes = computed<AttributeMap>(() => {
    const describedBy = [this.ariaDescribedBy(), this.validation()?.text ? `${this.inputId()}-error` : undefined]
      .filter(Boolean)
      .join(" ");

    return {
      autocomplete: "off",
      id: this.inputId(),
      placeholder: this.inputPlaceholder(),
      "aria-label": this.ariaLabel(),
      "aria-labelledby": this.ariaLabelledBy(),
      "aria-describedby": describedBy || undefined,
      "aria-invalid": this.invalid() || undefined,
      ...this.attributes(),
    };
  });
  private readonly requiredMessage = computed(() =>
    this.required() && this.tags().length === 0 && this.text() ? this.t("Input.Tags.Required") : "",
  );
  private readonly rules = computed<ITagRules>(() => {
    const sanitize = this.sanitize() ?? ((value: string) => value.trim());
    const isUpperCase = this.upperCase();

    return {
      max: this.max(),
      overflow: this.config()?.overflow,
      duplicates: this.config()?.duplicates,
      maxLength: this.maxLength(),
      sanitize: (candidate) => sanitize(isUpperCase ? convertToUpperCase(candidate) : candidate),
      validate: this.validate(),
    };
  });
  protected readonly _tagsClassName = computed(() =>
    [
      "har-input-tags",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.invalid() ? "red" : this.color(),
        this.border(),
        this.size(),
      ),
      this.isDisabled() ? "disabled" : undefined,
      this.readOnly() ? "read-only" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._root, this.validation);

    // Düzenleme açılınca alan odaklanır ve metni seçilir
    afterRenderEffect(() => {
      const edit = this._edit()?.nativeElement;
      edit?.focus();
      edit?.select();
    });

    // required: yazılıp eklenmemiş metin, etiket yokken formun gönderilmesine yetmez
    afterRenderEffect(() => this._input().nativeElement.setCustomValidity(this.requiredMessage()));

    // Form sıfırlanınca bağlanmamış değerler başlangıca döner
    afterRenderEffect((onCleanup) => {
      const form = this._input().nativeElement.form;
      const handleReset = () => {
        if (this.value() === undefined) this.tags.set(this.defaultValue() ?? []);
        if (this.inputValue() === undefined) this.text.set(this.defaultInputValue() ?? "");
        this.highlightedIndex.set(null);
      };
      form?.addEventListener("reset", handleReset);
      onCleanup(() => form?.removeEventListener("reset", handleReset));
    });
  }

  // methods
  writeValue(value: string[] | null | undefined) {
    this.tags.set(value ?? []);
  }

  focus() {
    this._input().nativeElement.focus();
  }

  private changeTags(next: string[]) {
    if (next === this.tags()) return;
    this.tags.set(next);
    this.valueChange.emit(next);
    this.notify(next);
    this.syncWithParent();
  }

  private changeText(next: string) {
    if (next !== this.text()) {
      this.text.set(next);
      this.inputValueChange.emit(next);
    }

    // Çizim beklenirse hızlı yazılan sonraki harf eski metnin arkasına eklenir
    const element = this._input().nativeElement;
    if (element.value !== next) element.value = next;
    this.syncWithParent();
  }

  /** Üst bileşen yeni değeri kabul etmezse etiketler ve yazılan metin geri alınır. */
  private syncWithParent() {
    afterNextRender(
      () => {
        const value = this.value();
        const text = this.inputValue();
        if (value !== undefined) this.tags.set(value);
        if (text !== undefined) this.text.set(text);

        // Metin değişmediyse Angular alana yazmaz; yazılan karakter burada geri alınır
        const element = this._input().nativeElement;
        if (element.value !== this.text()) element.value = this.text();
      },
      { injector: this._injector },
    );
  }

  protected highlight(index: number | null, list: string[] = this.tags()) {
    if (index === this.highlightedIndex() && (index === null || list === this.tags())) return;
    this.highlightedIndex.set(index);
    this.highlighted.emit(index === null ? undefined : { index, value: list[index] });
  }

  private highlightWithAnnouncement(index: number | null) {
    this.highlight(index);
    if (index === null) {
      this.announcement.set("");
      return;
    }

    let message: keyof IInputLocale = "Input.Tags.Highlighted";
    if (this.locked()) message = "Input.Tags.Highlighted.ReadOnly";
    else if (this.editable()) message = "Input.Tags.Highlighted.Editable";
    this.announcement.set(this.t(message, this.tags()[index]));
  }

  private getRejectMessage({ value, reason }: InputTagRejection) {
    return this.t(REJECT_MESSAGE[reason], value);
  }

  // Adayları ekler; kabul edilmeyenleri çağırana döner ki metin alanda kalabilsin
  private add(candidates: string[]) {
    const result = addTags(this.tags(), candidates, this.rules());

    const messages = result.rejected.map((rejection) => this.getRejectMessage(rejection));
    if (result.added.length > 0) messages.unshift(this.t("Input.Tags.Added", result.added.join(", ")));

    this.changeTags(result.tags);
    if (messages.length > 0) this.announcement.set(messages.join(" "));
    result.rejected.forEach((rejection) => this.reject.emit(rejection));

    return result.rejected;
  }

  private addText() {
    if (this.add([this.text()]).length === 0) this.changeText("");
  }

  protected remove(index: number, key?: "Backspace" | "Delete") {
    const removed = this.tags()[index];
    const next = removeTag(this.tags(), index);

    // Vurgu, silinenin yerine geçen etikete taşınır; sıra aynı kalsa da etiket değiştiği için bildirilir
    this.highlight(key ? highlightAfterRemoval(key, index, next.length) : null, next);
    this.changeTags(next);
    this.announcement.set(this.t("Input.Tags.Removed", removed));
  }

  protected handleClear() {
    this.changeTags([]);
    this.changeText("");
    this.highlight(null, []);
    this.announcement.set(this.t("Input.Tags.Cleared"));
    // Düğme kaybolduğu için odak metin alanına taşınır
    this.focus();
  }

  protected handleTagClick(index: number) {
    if (!this.isDisabled()) this.highlightWithAnnouncement(index);
  }

  protected startEditing(index: number) {
    if (!this.editable()) return;
    this._isEditing = true;
    this.highlight(null);
    this.editing.set({ index, text: this.tags()[index] });
  }

  private stopEditing(highlightIndex: number | null, list: string[], keepFocus: boolean) {
    this._isEditing = false;
    this.editing.set(null);
    if (!keepFocus) return;
    this.highlight(highlightIndex, list);
    this.focus();
  }

  protected commitEditing(keepFocus: boolean) {
    const current = this.editing();
    if (!current || !this._isEditing) return;

    const previous = this.tags();
    const result = updateTag(previous, current.index, current.text, this.rules());

    if (result.rejection) {
      this.announcement.set(this.getRejectMessage(result.rejection));
      this.reject.emit(result.rejection);
      // Klavyeyle kaydetmede düzeltme fırsatı verilir; alandan çıkılmışsa eski değer korunur
      if (keepFocus) this.editing.set({ ...current, invalid: true });
      else this.stopEditing(null, previous, false);
      return;
    }

    const isRemoved = result.tags.length < previous.length;
    if (isRemoved) this.announcement.set(this.t("Input.Tags.Removed", previous[current.index]));
    else if (result.tags !== previous) {
      this.announcement.set(this.t("Input.Tags.Updated", result.tags[current.index]));
    }

    this.changeTags(result.tags);
    this.stopEditing(isRemoved ? null : current.index, result.tags, keepFocus);
  }

  protected handleEditInput(index: number, event: Event) {
    const element = event.target as HTMLInputElement;
    if (this.upperCase()) element.value = convertToUpperCase(element.value);
    this.editing.set({ index, text: element.value });
  }

  protected handleEditKeyDown(event: KeyboardEvent) {
    if (event.isComposing) return;

    if (event.key === "Enter") {
      event.preventDefault();
      this.commitEditing(true);
    } else if (event.key === "Escape") {
      // Escape yalnızca düzenlemeyi iptal eder; içinde bulunulan Modal kapanmaz
      event.preventDefault();
      event.stopPropagation();
      const index = this.editing()?.index;
      if (index === undefined) return;
      this.stopEditing(null, this.tags(), true);
      this.highlightWithAnnouncement(index);
    }
  }

  protected handleInput(event: Event) {
    const element = event.target as HTMLInputElement;
    if (this.upperCase()) element.value = convertToUpperCase(element.value);
    const next = element.value;
    const { data, inputType } = event as InputEvent;

    this.highlight(null);

    // Ayırıcı tuştan değil girilen metinden okunur: mobil klavyelerde event.key güvenilir değildir
    const isTyped = typeof data === "string" && inputType !== "insertFromPaste" && inputType !== "insertFromDrop";
    if (!isTyped || splitTags(data, this.delimiter()).length === 1) {
      this.changeText(next);
      return;
    }

    const parts = splitTags(next, this.delimiter());
    const rest = parts.pop() ?? "";
    const rejected = this.add(parts);
    this.changeText(rejected.map((rejection) => rejection.value).join("") + rest);
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;

    const { key } = event;
    const element = event.currentTarget as HTMLInputElement;
    const isCaretAtStart = element.selectionStart === 0 && element.selectionEnd === 0;
    const hasModifier = event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
    const active = this.activeIndex();
    const count = this.tags().length;

    if (key === "Enter") {
      if (active !== null) {
        event.preventDefault();
        this.startEditing(active);
      } else if (!this.locked() && this.text().trim()) {
        // Boş metinde Enter engellenmez; form her zamanki gibi gönderilir
        event.preventDefault();
        this.addText();
      }
      return;
    }

    if (key === "Escape" && active !== null) {
      event.preventDefault();
      event.stopPropagation();
      this.highlightWithAnnouncement(null);
      return;
    }

    if (hasModifier) return;

    if (key === "Backspace" || key === "Delete") {
      if (this.locked()) return;

      if (active !== null) {
        event.preventDefault();
        this.remove(active, key);
      } else if (key === "Backspace" && this.text() === "" && count > 0 && !event.repeat) {
        // Basılı tutulan Backspace metni bitirince etiketleri silmeye devam etmesin
        event.preventDefault();
        this.remove(count - 1);
      }
      return;
    }

    if (!isCaretAtStart) return;
    const next = moveHighlight(key, active, count);
    if (next === undefined) return;
    event.preventDefault();
    this.highlightWithAnnouncement(next);
  }

  protected handlePaste(event: ClipboardEvent) {
    if (event.defaultPrevented || this.locked() || this.config()?.paste === false) return;

    // Ayırıcı içermeyen metin olağan biçimde alana yapışır
    const parts = splitTags(event.clipboardData?.getData("text") ?? "", this.delimiter());
    if (parts.length === 1) return;

    event.preventDefault();
    this.highlight(null);
    this.add(parts);
  }

  protected handleBlur(event: FocusEvent) {
    // Odak bileşenin içinde kaldıysa ya da yalnızca pencere değiştiyse alandan çıkılmamıştır
    if (this._root.contains(event.relatedTarget as Node | null)) return;
    if (document.activeElement === event.currentTarget) return;

    this.highlight(null);
    if (this.locked() || !this.text()) return;
    if (this.config()?.blur === "add") this.addText();
    else if (this.config()?.blur === "clear") this.changeText("");
  }

  protected handleFieldMouseDown(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (this.isDisabled() || target.closest("input")) return;

    // Etikete ya da boşluğa basmak odağı metin alanından almaz (aksi halde blur davranışı tetiklenirdi)
    event.preventDefault();
    if (!target.closest("button")) this.focus();
  }
}
