import { afterNextRender, computed, signal } from "@angular/core";
import type { ValidationProps } from "../../../libs/infrastructure/types";
import useValidation from "../../../libs/core/application/hooks/useValidation";
import { clampStep, getStepClickAction, getStepsStorageKey, parseStoredStep } from "./helpers";

interface IOptions {
  name: () => string;
  steps: () => readonly unknown[];
  currentStep: () => number | undefined;
  validation: () => { data: object; rules: ValidationProps<never>[] } | undefined;
  isAutomatic?: () => boolean;
  onChange: (step: number) => void;
}

/** Steps ve Wizard'da adımlar arasında gezinme: doğrulama, `currentStep` ve `sessionStorage`. */
const useStepFlow = ({ name, steps, currentStep, validation, isAutomatic = () => false, onChange }: IOptions) => {
  // states
  const uncontrolled = signal(0);

  // variables
  const stepCount = computed(() => steps().length);
  const activeStep = computed(() => clampStep(currentStep() ?? uncontrolled(), stepCount()));
  /** Otomatik akışta adımı üst bileşen yönetir; saklanan değer okunmaz ve yazılmaz. */
  const isStored = () => currentStep() === undefined && !isAutomatic();

  // hooks
  const { errors, onSubmit, setSubmit } = useValidation<object>(
    () => validation()?.data ?? {},
    () => (validation()?.rules ?? []) as unknown as ValidationProps<object>[],
    () => activeStep() + 1,
  );

  // methods
  const commitStep = (step: number) => {
    const next = clampStep(step, stepCount());
    if (currentStep() === undefined) uncontrolled.set(next);
    if (isStored()) window.sessionStorage.setItem(getStepsStorageKey(name()), String(next));
    onChange(next);
    setSubmit(false);
  };

  const getAction = (step: number) =>
    getStepClickAction(step, activeStep(), { isAutomatic: isAutomatic(), hasValidation: Boolean(validation()) });

  /** Kural varsa ileri gitmeden önce açık adım denetlenir; daha uzaktaki adımlara atlanamaz. */
  const requestStep = (step: number) => {
    const next = clampStep(step, stepCount());
    const action = getAction(next);

    if (action === "commit") commitStep(next);
    if (action !== "validate") return;

    onSubmit((result) => {
      if (result) commitStep(next);
    });
  };

  const complete = (finish: () => void) => {
    const reset = () => {
      if (isStored()) window.sessionStorage.removeItem(getStepsStorageKey(name()));
      if (currentStep() === undefined) uncontrolled.set(0);
      setSubmit(false);
      finish();
    };

    if (!validation()) {
      reset();
      return;
    }

    onSubmit((result) => {
      if (result) reset();
    });
  };

  // effects
  // Saklanan adım sunucuda bilinemez; ilk render'dan sonra okunur
  afterNextRender(() => {
    if (!isStored()) return;
    const stored = parseStoredStep(window.sessionStorage.getItem(getStepsStorageKey(name())), stepCount());
    if (stored !== null) uncontrolled.set(stored);
  });

  return { activeStep, stepCount, errors, getAction, requestStep, complete };
};

export default useStepFlow;
