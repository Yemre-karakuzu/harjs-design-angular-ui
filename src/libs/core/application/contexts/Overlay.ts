import {
  ApplicationRef,
  DOCUMENT,
  EnvironmentInjector,
  Injectable,
  PLATFORM_ID,
  createComponent,
  inject,
} from "@angular/core";
import type { ComponentRef, Type } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";

/** Servislerin açtığı katmanları body'ye ekler; React'teki Provider'ların yaptığı işi uygulamaya eleman yazdırmadan yapar. */
@Injectable({ providedIn: "root" })
export class HarOverlayHost {
  // hooks
  private readonly _application = inject(ApplicationRef);
  private readonly _injector = inject(EnvironmentInjector);
  private readonly _document = inject(DOCUMENT);
  private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // methods
  /** Sunucuda katman çizilmez, `null` döner. */
  mount<T>(component: Type<T>): ComponentRef<T> | null {
    if (!this._isBrowser || this._application.destroyed) return null;

    const reference = createComponent(component, { environmentInjector: this._injector });
    this._application.attachView(reference.hostView);
    this._document.body.appendChild(reference.location.nativeElement);
    // Uygulama kapanınca body'de eleman kalmasın
    this._application.onDestroy(() => {
      if (!reference.hostView.destroyed) reference.destroy();
    });

    return reference;
  }
}
