import { afterNextRender, afterRenderEffect, computed, effect, signal } from "@angular/core";
import OVERLAY from "../../../infrastructure/shared/OVERLAY";

interface IOptions {
  /** Çıkış animasyonunun süresi (ms); bu süre dolana kadar katman DOM'da kalır. */
  exitMs: number;
  /** Giriş sınıfı eklendikten sonra çağrılır; odak burada içeri alınır. */
  onEntered?: () => void;
}

/** Açılıp kapanan katmanların DOM'da kalma ve giriş/çıkış animasyonu durumunu tutar. */
const usePresence = (open: () => boolean, { exitMs, onEntered }: IOptions) => {
  // refs
  let _wasActive = false;

  // states
  const mounted = signal(false);
  const entered = signal(false);
  const exited = signal(true);

  // variables
  /** Katman document.body'ye yalnızca tarayıcıda taşınabildiği için ilk render'da `false` olur. */
  const active = computed(() => mounted() && open());
  const visible = computed(() => mounted() && (open() || !exited()));

  // methods
  const finishExit = () => {
    exited.set(true);
  };

  // effects
  afterNextRender(() => mounted.set(true));

  effect((onCleanup) => {
    if (active()) {
      _wasActive = true;
      exited.set(false);
      onCleanup(OVERLAY.AfterPaint(() => entered.set(true)));
      return;
    }

    // Hiç açılmamış katmanın çıkışı da yoktur
    if (!_wasActive) return;
    _wasActive = false;
    entered.set(false);

    if (OVERLAY.PrefersReducedMotion()) {
      finishExit();
      return;
    }

    const timeout = window.setTimeout(finishExit, exitMs);
    onCleanup(() => window.clearTimeout(timeout));
  });

  // Sınıf eklendiği frame'de visibility hâlâ hidden sayılır ve katman odak kabul etmez; geçiş başlayana kadar beklenir
  afterRenderEffect((onCleanup) => {
    if (!entered() || !onEntered) return;
    onCleanup(OVERLAY.AfterPaint(onEntered));
  });

  return { mounted, active, entered, exited, visible, finishExit };
};

export default usePresence;
