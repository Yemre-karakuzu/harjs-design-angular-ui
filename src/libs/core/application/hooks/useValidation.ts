import { computed, effect, signal, untracked } from "@angular/core";
import Utils from "../../../infrastructure/shared/Utils";
import type { Errors, ValidationProps, ValidationShape } from "../../../infrastructure/types";

const PHONE_REGEX = /^\d{7,14}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const IBAN_REGEX = /^TR\d{24}$/;
const ACCOUNT_NUMBER_REGEX = /^\d{6,16}$/;
const FORMAT_TYPES: ValidationShape["type"][] = ["phone", "email", "iban", "account-number"];

const readField = (source: unknown, field: string): unknown =>
  source === null || source === undefined ? source : (source as Record<string, unknown>)[field];

/**
 * Form verisini kurallara göre denetler. `data`, `params` ve `step` signal ya da getter olarak verilir;
 * ilk gönderimden sonra veri değiştikçe hatalar kendiliğinden güncellenir. Bileşenin alan tanımlarında çağrılır.
 *
 * @example
 * ```ts
 * form = signal({ email: "" });
 * validation = useValidation(this.form, () => [{ key: "email", shape: [{ type: "required", message: "Zorunlu" }] }]);
 * ```
 */
const useValidation = <TData extends object>(
  data: () => TData,
  params: () => ValidationProps<TData>[],
  step?: () => number | undefined,
) => {
  // refs
  let _errors: Record<string, string> = {};

  // states
  const allErrors = signal<Record<string, string>>({});
  const submit = signal(false);

  // variables
  const paramsKey = computed(() => JSON.stringify(params()));

  // Adım filtresi.
  const errors = computed(() => {
    const currentStep = step?.();
    if (!currentStep) return allErrors() as Errors<TData>;

    return Object.fromEntries(
      Object.entries(allErrors())
        .filter(([key]) => key.startsWith(`${currentStep}_`))
        .map(([key, value]) => [key.replace(/^\d+_/, ""), value]),
    ) as Errors<TData>;
  });

  // methods
  const getErrorKey = (key: string, paramStep?: number, trackByValue?: number) => {
    const stepKey = paramStep ? `${paramStep}_${key}` : key;
    return trackByValue !== undefined ? `${stepKey}_${trackByValue}` : stepKey;
  };

  const getMessage = (shape: ValidationShape, value: string | undefined): string | undefined => {
    const isEmpty = Utils.IsNullOrEmpty(value);
    const length = value ? value.length : 0;

    // Zorunluluk ve format kuralları boş değerde doğrudan hata verir.
    if (isEmpty && (shape.type === "required" || FORMAT_TYPES.includes(shape.type))) return shape.message;

    // Uzunluk Kontrolleri.
    if (shape.type === "minimum" && length < Number(shape.value)) return Utils.StringFormat(shape.message, shape.value);
    if (shape.type === "maximum" && length > Number(shape.value)) return Utils.StringFormat(shape.message, shape.value);

    if (isEmpty || !value) return undefined;

    // Format (Regex) Kontrolleri (Sadece değer doluysa çalışır).
    if (shape.type === "phone" && !PHONE_REGEX.test(value.replace(/\D/g, ""))) return shape.message;
    if (shape.type === "email" && !EMAIL_REGEX.test(value)) return shape.message;
    if (shape.type === "iban" && !IBAN_REGEX.test(value.replace(/\s/g, ""))) return shape.message;
    if (shape.type === "account-number" && !ACCOUNT_NUMBER_REGEX.test(value)) return shape.message;

    return undefined;
  };

  const validateValue = (param: ValidationProps<TData>, value: unknown, trackByValue?: number) => {
    const field = param.subkey ? (param.subkey.split(".").pop() as string) : String(param.key);
    const errorKey = getErrorKey(field, param.step, trackByValue);

    param.shape?.forEach((shape) => {
      // Alanın hatası zaten varsa sonraki kurallar denetlenmez; ilk hata gösterilir.
      if (_errors[errorKey]) return;

      const message = param.where
        ? param.where(data())
          ? shape.message
          : undefined
        : getMessage(shape, value as string | undefined);

      if (message !== undefined) _errors[errorKey] = message;
    });
  };

  const validateParam = (param: ValidationProps<TData>) => {
    const value: unknown = data()[param.key];

    if (!param.subkey) {
      validateValue(param, value);
      return;
    }

    if (param.subkey.includes(".")) {
      validateValue(param, param.subkey.split(".").reduce(readField, value));
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item: unknown) =>
        validateValue(
          param,
          readField(item, param.subkey as string),
          readField(item, "trackByValue") as number | undefined,
        ),
      );
      return;
    }

    validateValue(param, readField(value, param.subkey));
  };

  // Tüm kuralları senkron çalıştırıp sonucu dönen fonksiyon.
  const validateAll = () => {
    const currentData = data();
    const currentParams = params();
    const currentStep = step?.();

    _errors = {};
    if (currentData) currentParams.forEach(validateParam);
    allErrors.set({ ..._errors });

    if (!currentData || Object.keys(currentData).length === 0 || currentParams.length === 0) return false;

    const keys = Object.keys(_errors);
    return currentStep ? !keys.some((key) => key.startsWith(`${currentStep}_`)) : keys.length === 0;
  };

  const setSubmit = (next: boolean) => {
    submit.set(next);
  };

  const onSubmit = (callback: (result: boolean) => void): void => {
    submit.set(true);
    callback(validateAll());
  };

  // effects
  // Gönderimden sonra veri ya da kurallar değiştikçe yeniden denetle; submit kapanınca hataları temizle
  effect(() => {
    const isSubmitted = submit();
    data();
    paramsKey();

    untracked(() => {
      if (isSubmitted) {
        validateAll();
        return;
      }

      _errors = {};
      allErrors.set({});
    });
  });

  return { onSubmit, setSubmit, errors };
};

export default useValidation;
