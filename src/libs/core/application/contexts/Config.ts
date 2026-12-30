import { Injectable, signal } from "@angular/core";

export type ConfigOptions = {
  perPage: number;
};

const defaultOptions: ConfigOptions = {
  perPage: 5,
};

/** React'teki `ConfigProvider` ve `useLayout` karşılığı. */
@Injectable({ providedIn: "root" })
export class HarConfigService {
  // states
  private readonly _config = signal<ConfigOptions>({ ...defaultOptions });

  // variables
  readonly config = this._config.asReadonly();

  // methods
  setConfig(next: ConfigOptions | ((current: ConfigOptions) => ConfigOptions)) {
    this._config.update((current) => (typeof next === "function" ? next(current) : next));
  }
}
