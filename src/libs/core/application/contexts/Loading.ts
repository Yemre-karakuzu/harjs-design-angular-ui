import { Injectable, inject, signal } from "@angular/core";
import type { ComponentRef } from "@angular/core";
import { HarOverlayHost } from "./Overlay";
import { HarLoading } from "../../../../components/feedback/loading";

/**
 * React'teki `LoadingProvider` ve `useLoading` karşılığı.
 *
 * @example
 * ```ts
 * private readonly loading = inject(HarLoadingService);
 * this.loading.setIsLoading(true);
 * ```
 */
@Injectable({ providedIn: "root" })
export class HarLoadingService {
  // refs
  private _loading: ComponentRef<HarLoading> | null = null;

  // states
  private readonly _isLoading = signal(false);

  // hooks
  private readonly _overlay = inject(HarOverlayHost);

  // variables
  readonly isLoading = this._isLoading.asReadonly();

  // methods
  setIsLoading(next: boolean | ((current: boolean) => boolean)) {
    const current = this._isLoading();
    const value = typeof next === "function" ? next(current) : next;
    if (value === current) return;

    this._isLoading.set(value);
    if (value) {
      this._loading = this._overlay.mount(HarLoading);
      return;
    }

    this._loading?.destroy();
    this._loading = null;
  }
}
