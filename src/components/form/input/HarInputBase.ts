import {
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type IProps from "./IProps";
import "../../../assets/css/components/form/input/styles.css";
import { HarInputAddonAfter, HarInputAddonBefore, HarInputIcon } from "./parts";
import type { IInputContext } from "./context";
import { convertToUpperCase } from "./helpers";
import type { AttributeMap } from "../../../libs/core/application/hooks/HarAttributes";
import { HarControl } from "../../../libs/core/application/hooks/HarControl";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type IInputLocale from "../../../libs/core/application/locales/input/IInputLocale";
import InputEN from "../../../libs/core/application/locales/input/en";
import InputTR from "../../../libs/core/application/locales/input/tr";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import UID from "../../../libs/infrastructure/shared/UID";
import Utils from "../../../libs/infrastructure/shared/Utils";

/**
 * Input'un ve onu genişleten alanların ortak davranışı. Alan hangi değeri gösterip hangisini dışarı verdiğini
 * `toText` ve `handleText` ile değiştirir; çerçeve, etiket, ikon ve ekler hepsinde aynıdır.
 */
@Directive({
  host: {
    "[class]": "_rootClassName()",
    "[style.margin-bottom]": "label() ? null : _errorMargin()",
    // Bu nitelikler kök yerine input'a gider
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.autocomplete]": "null",
    "[attr.autofocus]": "null",
    "[attr.maxlength]": "null",
    "[attr.inputmode]": "null",
    "[attr.tabindex]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
})
export abstract class HarInputBase extends HarControl<string> implements IInputContext {
  readonly value = input<IProps["value"]>();
  readonly defaultValue = input<IProps["defaultValue"]>();
  readonly label = input<IProps["label"]>();
  readonly variant = input<IProps["variant"]>("outlined");
  readonly color = input<IProps["color"]>("gray");
  readonly border = input<IProps["border"]>({ radius: "4" });
  readonly size = input<IProps["size"]>("md");
  readonly upperCase = input(false, { transform: booleanAttribute });
  readonly type = input<IProps["type"]>("text");
  readonly placeholder = input<IProps["placeholder"]>();
  readonly width = input<IProps["width"]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly validation = input<IProps["validation"]>();
  readonly attributes = input<IProps["attributes"]>();
  readonly config = input<IProps["config"]>();
  readonly id = input<string>();
  readonly name = input<string>();
  readonly autocomplete = input<string>();
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly inputMode = input<string>();
  readonly maxLength = input<number | string>();
  readonly tabIndex = input<number | string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledBy = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedBy = input<string>(undefined, { alias: "aria-describedby" });

  readonly valueChange = output<string>();

  // refs
  /** Alandan ya da formdan gelen son değer. */
  private _last: IProps["value"];
  protected readonly _input = viewChild<ElementRef<HTMLInputElement>>("input");
  private readonly _floating = viewChild<ElementRef<HTMLLabelElement>>("floating");
  protected readonly icons = contentChildren(HarInputIcon);
  readonly addonsBefore = contentChildren(HarInputAddonBefore);
  readonly addonsAfter = contentChildren(HarInputAddonAfter);

  // states
  /** Alanda görünen metin; `value` değişince yenilenir, verilmezse alan kendi metnini tutar. */
  protected readonly text = linkedSignal<{ value: IProps["value"]; format: unknown }, string>({
    source: () => ({ value: this.value(), format: this.getFormat() }),
    computation: ({ value, format }, previous) =>
      untracked(() => {
        if (!previous) return this.toText(value ?? this.defaultValue(), "");
        // Yazım biçimi değişince (ör. dil) metin baştan kurulur; bağlanmamış alan son değerini yeni biçimde gösterir
        if (previous.source.format !== format) return this.toText(value ?? this._last ?? this.defaultValue(), "");
        return this.toText(value, previous.value);
      }),
  });
  protected readonly passwordVisible = signal(false);
  protected readonly labelMaxWidth = signal<number | null>(null);
  private readonly labelClipWidth = signal(0);

  // hooks
  private readonly _injector = inject(Injector);
  private readonly _uid = UID.Next("har-input");
  protected readonly t = useTranslation<IInputLocale>(() => this.config()?.locale, { tr: InputTR, en: InputEN }).t;

  // variables
  protected readonly STYLE = STYLE;
  protected readonly inputId = computed(() => this.id() ?? this._uid);
  protected readonly hasText = computed(() => this.text() !== "");
  /** Zorunluluk işareti: required verilmişse ya da validation tanımlıysa görünür. */
  protected readonly hasRequiredMark = computed(() => this.required() || Boolean(this.validation()));
  protected readonly hasPasswordToggle = computed(
    () => this.type() === "password" && this.config()?.passwordToggle !== false,
  );
  protected readonly inputType = computed(() => {
    if (this.type() === "number" || (this.hasPasswordToggle() && this.passwordVisible())) return "text";
    return this.type() ?? "text";
  });
  protected readonly inputAttributes = computed<AttributeMap>(() => {
    const placeholder = this.placeholder();
    const mark = !this.label() && this.hasRequiredMark() ? " *" : "";

    return {
      id: this.inputId(),
      name: this.name(),
      placeholder: placeholder ? `${placeholder}${mark}` : undefined,
      autocomplete: this.autocomplete(),
      autofocus: this.autofocus() ? "" : undefined,
      inputmode: this.inputMode() ?? this.getInputMode(),
      maxlength: this.maxLength(),
      tabindex: this.tabIndex(),
      "aria-label": this.ariaLabel(),
      "aria-labelledby": this.ariaLabelledBy(),
      "aria-describedby": this.ariaDescribedBy(),
      ...this.attributes(),
    };
  });
  protected readonly _errorMargin = computed(() => (this.validation()?.text ? "var(--space-20)" : null));
  /** Yüzen etiketin geldiği yerde alanın üst çizgisi kesilir. */
  protected readonly _clipPath = computed(() => {
    if (this.label() || !this.placeholder() || !this.hasText() || this.labelClipWidth() <= 0) return null;
    const clip = `calc(${this.labelClipWidth()}px + 7px)`;
    return `polygon(-15px 0, 10px -8px, 10px 8px, ${clip} 8px, ${clip} -8px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`;
  });
  protected readonly _wrapperClassName = computed(() =>
    [
      "har-input-wrapper",
      ...Utils.GetClassName(
        this.variant(),
        undefined,
        this.validation()?.text ? "red" : this.color(),
        this.border(),
        this.size(),
      ),
      this.isDisabled() ? "disabled" : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );
  protected readonly _rootClassName = computed(() => (this.label() ? "har-input-field" : this._wrapperClassName()));

  constructor() {
    super();

    // effects
    useValidationScroll(() => this._input()?.nativeElement, this.validation);

    // Yüzen etiketin çerçevede açtığı boşluk, metin ya da etiket değişince yeniden ölçülür
    afterRenderEffect(() => {
      this.text();
      this.placeholder();
      this.hasRequiredMark();
      if (this._floating()) untracked(() => this.measureLabel());
    });

    // Alan genişleyip daraldığında etiketin sığacağı yer değişir
    afterRenderEffect((onCleanup) => {
      const element = this._input()?.nativeElement;
      if (!element || !this._floating()) return;

      const observer = new ResizeObserver(() => this.measureLabel());
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }

  // methods
  writeValue(value: string | number | null | undefined) {
    this._last = value ?? "";
    this.text.set(this.toText(this._last, this.text()));
  }

  focus() {
    this._input()?.nativeElement.focus();
  }

  select() {
    this._input()?.nativeElement.select();
  }

  /** İçerideki `<input>`; imleci ya da seçimi okumak isteyenler için. */
  get inputElement(): HTMLInputElement | undefined {
    return this._input()?.nativeElement;
  }

  /** Verilen değerin alanda görünecek metni. */
  protected toText(value: IProps["value"], previous: string): string {
    // Sayıya bağlı alanda yazılmakta olan "1." metni 1 sayılır; aynı sayıysa yazılan metin korunur
    if (typeof value === "number" && previous.trim() !== "" && Number(previous) === value) return previous;
    return String(value ?? "");
  }

  /** Metnin yazım biçimini belirleyen değer; değişince alandaki metin yeniden kurulur. */
  protected getFormat(): unknown {
    return undefined;
  }

  protected getInputMode(): string | undefined {
    return this.type() === "number" ? "numeric" : undefined;
  }

  /** Kullanıcı alandaki metni değiştirince çalışır. */
  protected handleText(next: string) {
    this.change(next, next);
  }

  /** Metni yazar ve değeri bildirir; üst bileşen değeri kabul etmezse yazılan metin geri alınır. */
  protected change(text: string, value: string, caret?: number) {
    this._last = value;
    this.text.set(text);
    this.valueChange.emit(value);
    this.notify(value);
    // Çizim beklenirse hızlı yazılan sonraki harf biçimlenmemiş metnin arkasına eklenir
    this.writeText(text, caret);

    afterNextRender(
      () => {
        if (this.value() !== undefined) this.text.set(this.toText(this.value(), this.text()));

        // Metin değişmediyse Angular alana yazmaz; yazılan karakter burada geri alınır
        this.writeText(this.text(), this.text() === text ? caret : undefined);
      },
      { injector: this._injector },
    );
  }

  private writeText(text: string, caret?: number) {
    const element = this.inputElement;
    if (!element || element.value === text) return;

    element.value = text;
    if (caret !== undefined && document.activeElement === element) element.setSelectionRange(caret, caret);
  }

  protected handleInput(event: Event) {
    const element = event.target as HTMLInputElement;

    if (this.upperCase()) {
      // Değeri yazmak imleci sona atar; metnin ortasına yazılırken yerinde kalsın
      const { selectionStart, selectionEnd } = element;
      element.value = convertToUpperCase(element.value);
      if (selectionStart !== null) element.setSelectionRange(selectionStart, selectionEnd);
    }
    this.handleText(element.value);
  }

  protected handleKeyDown(event: KeyboardEvent) {
    if (this.type() !== "number") return;
    // Tek karakterlik tuşlar metin yazar; Enter, Tab, oklar ve Ctrl+V gibi kısayollar çalışmaya devam eder
    if (event.key.length > 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!/^[0-9]$/.test(event.key)) event.preventDefault();
  }

  protected handleNumberChange(delta: number) {
    this.handleText(String((Number(this.text()) || 0) + delta));
  }

  // Biçimli alanlar imleci ve seçimi bu olaylarla yönetir
  protected handleKeyUp(_event: KeyboardEvent) {}
  protected handleClick() {}
  protected handleBlur() {}

  private measureLabel() {
    const label = this._floating()?.nativeElement;
    const element = this._input()?.nativeElement;
    if (!label || !element) return;

    if (!this.text()) {
      this.labelMaxWidth.set(null);
      this.labelClipWidth.set(0);
      return;
    }

    // maxWidth kısıtı olmadan doğal genişliği ölç
    const previousMaxWidth = label.style.maxWidth;
    label.style.maxWidth = "none";
    const naturalWidth = label.getBoundingClientRect().width;
    label.style.maxWidth = previousMaxWidth;

    // Label'ın sığabileceği alan: input genişliği - sol offset - sağ boşluk
    const availableWidth = Math.max(0, element.offsetWidth - label.offsetLeft - 8);
    this.labelMaxWidth.set(availableWidth);
    this.labelClipWidth.set(Math.min(naturalWidth, availableWidth));
  }
}
