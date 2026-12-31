# HARJS UI (@harjs/angular-ui): Geliştirme Kuralları

Bu dosya kanonik kural setidir. Yeni yazılan **her bileşen** ve mevcut bir bileşene yapılan her büyük değişiklik bu kurallara uyar.

Paket, `@harjs/react-ui` (`../harjs-design-react-ui`) paketinin Angular karşılığıdır: klasör yapısı, CSS, token'lar ve prop adları aynıdır. Bir bileşen eklenirken kaynak React bileşenidir. `@harjs/vue-ui` aynı bileşenin React'siz halini gösterdiği için iyi bir ikinci örnektir. React bir yerde HARJS bileşeni kullanıyorsa Angular da aynı yerde kendi karşılığını kullanır.

## Komutlar

```bash
npm ci
npm run typecheck                # ngc ile tip ve şablon kontrolü
npm run build                    # dist/ + dist/styles.css
npm test                         # helper birim testleri (Node 22+)
npm run lint:css                 # CSS'te ham değer (px, hex, weight) kalmadığını denetler
npm run tokens                   # tokens.json'dan core token CSS'ini yeniden üretir
npm run test:compat              # paketi gerçek projelere kurup derler; tek hedef: -- angular-ssr
```

`test:compat` hedefleri: `angular-21`, `angular-22`, `angular-ssr`, `angular-webpack`, `analog`. Angular 22, Node 22.22.3+, 24.15+ ya da 26+ ister.

Bir değişiklik bitmeden önce tip kontrolü, birim testleri ve `lint:css` geçmelidir.

## 1. Klasör yapısı

```
src/components/<kategori>/<bileşen>/
  index.ts           # public giriş, bileşenin kendisi (ya da alt parçaların export'u)
  IProps.ts | Props.ts  # prop tipleri
  helpers.ts         # saf mantık (Angular'sız, test edilebilir)
  helpers.test.ts    # node:test ile helper testleri
  <Alt>.ts / <alt>/  # alt parçalar (Group, Item, Header ...)
src/assets/css/components/<kategori>/<bileşen>/   # React paketindekiyle aynı dosyalar
src/libs/core/application/
  contexts/          # React provider'larının karşılığı olan servisler
  hooks/             # injection context'te çağrılan fonksiyonlar, HarPortal ve HarControl
  locales/<bileşen>/ # I<Bileşen>Locale.ts, tr.ts, en.ts
src/libs/infrastructure/
  shared/            # Utils, CONTENT, STYLE, UID, OVERLAY, DATE, NUMBER, PHONE, SEARCH, Enums
  types/             # ortak tipler ve prop arayüzleri
```

- Kategoriler: `charts`, `data-display`, `feedback`, `form`, `icons`, `layout`, `navigation`.
- `helpers.ts` React paketinden olduğu gibi kopyalanır. Yalnız tip taşıyan import'lar `import type` ile yazılır; testler dosyayı derlemeden çalıştırır.
- Kullanıcıya görünen sabit metin koda gömülmez. `hooks/useTranslation` + `locales/<bileşen>/{tr,en}.ts` kullanılır.
- Paket `ngc` ile derlenir. CSS dosyaları bileşende `import` edilir; derlemede `dist/styles.css` içine toplanır, `styleUrl` kullanılmaz.

## 2. Bileşen iskeleti

```ts
@Component({
  selector: "har-xyz",
  imports: [HarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "_xyzClassName()" },
  template: `<ng-content />`,
})
export class HarXyz {
  readonly variant = input<IProps["variant"]>("surface");
  readonly disabled = input(false, { transform: booleanAttribute });

  // refs
  // states
  // hooks
  // variables
  protected readonly _xyzClassName = computed(() =>
    ["har-xyz", ...Utils.GetClassName(this.variant())].join(" "),
  );

  constructor() {
    // effects
  }

  // methods
}
```

- Bileşenler standalone, `OnPush` ve signal tabanlıdır; `@Input`, `@Output`, `NgModule` ve zone.js'e dayanan kod yazılmaz.
- Sıra: `input` / `model` / `output`, ardından `// refs`, `// states`, `// hooks`, `// variables`, kurucuda `// effects`, `// methods`. Boş bölümün başlığı yazılmaz.
- Açık olmayan effect'lerin üstüne ne zaman ve neden çalıştığını anlatan tek satırlık Türkçe bir açıklama yazılır.

## 3. Kök eleman

React bileşeninin kök elemanı Angular'da **host** elemandır. Fazladan sarmalayıcı eklenmez; CSS `>` seçicileri aksi halde bozulur.

| React'in kökü | Seçici | Örnek |
| --- | --- | --- |
| `div`, `span` gibi anlamsız eleman | `har-xyz` | `<har-alert>` |
| Anlamı olan native eleman | `eleman[harXyz]` | `<button harButton>`, `<h2 harTitle>`, `<svg harIcon="Add" />` |
| Fragment ya da portal | `har-xyz` + `display: contents` | `<har-popup-confirm>` |

- React'te `div` olan, CSS'i `display` vermeyen kökler için `core/hosts.css` içine `display: block` yazılır; özel elemanlar varsayılan olarak `inline`'dır.
- Angular, prop olarak verilen sabit değerleri DOM'a nitelik olarak da yazar. Native anlamı olan adlar (`title`, `cite`, `lang` ...) host'ta `"[attr.title]": "null"` ile silinir; yoksa tarayıcı ipucu gösterir.

## 4. React'ten Angular'a karşılıklar

| React | Angular |
| --- | --- |
| `children` | `<ng-content />` |
| `ReactNode` prop | `HarContent`: metin ya da `<ng-template #ad>` referansı; `CONTENT.Template` + `CONTENT.Text` ile çizilir |
| `icon={{ element: <Icon icon="Add" /> }}` | `[icon]="{ element: 'Add' }"` ya da `ng-template` referansı |
| `value` + `onChange` | `model()` ile `[(value)]`; form bileşenleri `HarControl`'den türer, `ngModel` ve `formControl` ile de çalışır |
| `open: { get, set }` | `[(open)]` |
| `onXyz` | `xyz = output()` |
| `useState` / `useMemo` | `signal` / `computed` |
| `useEffect` | `effect((onCleanup) => ...)`; DOM ölçümü ve odak için `afterRenderEffect` |
| `createContext` / `cloneElement` | `InjectionToken`; alt bileşen üstündekini `inject(..., { optional: true })` ile sorar |
| `createPortal(..., document.body)` | `*harPortal="open()"` |
| `Provider` + `useXyz` | `providedIn: "root"` servis (`HarNotificationService`) |
| `Button.Group` | `HarButtonGroup`, seçicisi `har-button-group`; hepsi `HAR_BUTTON` dizisinde |

- `providers` ile verilen bağlam bileşenin kendi şablonundaki parçalara da ulaşır. Ulaşmaması gerekiyorsa `viewProviders` ile `null` verilir (bkz. `form/button/action`).
- Verilmediğinde kendi değerini tutan ya da saklayan alanlar (`currentStep`, `activeTab`, `collapsed`, `sizes`) `model()` yerine `input()` + `xChange = output()` ile yazılır. `[(x)]` yine çalışır, bağlanmazsa iç state kullanılır.
- Metin alanlarında (`form/input` ailesi) değer `input()` + `valueChange = output()` ile yazılır: üst bileşen yeni değeri kabul etmezse alandaki metin geri alınır. Çizim beklenmeden yazılan metin alana hemen işlenir; hızlı yazarken harf kaybolmaz.
- Native bir olayla aynı adı taşıyan output yazılmaz (`change`, `input`, `select`); içerideki alanın olayı yukarı çıkıp dinleyiciyi ikinci kez çalıştırır. Yerine `pageChange`, `selectionChange` gibi adlar kullanılır.
- Boolean prop'lar `booleanAttribute` ile bildirilir; `<button harButton loading>` yazımı böyle çalışır.

## 5. İsimlendirme

- Sınıf: `HarXyz`. Klasör: kebab-case. Kök CSS sınıfı `har-<bileşen>`.
- DOM referansları, reaktif olmayan değerler, enjekte edilen servisler ve className'ler `_` önekiyle yazılır. State'ler, türetilmiş değerler ve metotlar önek almaz.
- Olay işleyicileri `handle*` biçimindedir. Şablonun kullandığı üyeler `protected`, dışa açık olmayanlar `private` olur.
- Helper fonksiyonları camelCase, sabitler UPPER_SNAKE_CASE olur.
- `any` kullanılmaz. Bilinmeyen tipler için `unknown` + daraltma kullanılır.

## 6. Davranış kuralları

- **SSR güvenliği:** `window` ve `document` yalnızca `afterNextRender`, `afterRenderEffect` ya da handler içinde kullanılır. `effect` sunucuda da çalışır. Portal içeriği hydration bitince çizilir.
- **Overlay'ler:** ESC ile kapanma, dışarı tıklama, odak yönetimi ve odağı geri verme zorunludur. Örnek: `feedback/popup-confirm`. Panel `hooks/useFollow` ile hedefini izler, tetikleyicinin `aria-*` nitelikleri `hooks/useTriggerAttributes` ile yazılır.
- **Erişilebilirlik:** Doğru `role` ve `aria-*` nitelikleri kullanılır, klavye ile gezinme sağlanır.
- **Listeler:** Sıralanabilen ya da değişebilen listelerde `track $index` kullanılmaz, kararlı bir id kullanılır.
- **HTML enjeksiyonu:** `bypassSecurityTrustHtml` yalnızca kaçışlanmış ya da temizlenmiş içerikle kullanılır.
- **Temizlik:** Zamanlayıcı ve dinleyiciler `onCleanup` ya da `DestroyRef` ile kaldırılır.

## 7. CSS

- Ana dosya `src/assets/css/components/<kategori>/<bileşen>/styles.css` olur. Kurallar kök sınıf (`.har-xyz`) altında native CSS nesting (`&.blue`, `> .body`) ile yazılır.
- **Ham değer yazılmaz.** Uzunluk, renk, font ve süre değerlerinin hepsi `var(--...)` token'ı ile yazılır; `border-radius: 5px`, `padding: 14px`, `color: #333`, `font-weight: 600` gibi değerler kabul edilmez. `npm run lint:css` bunu denetler ve PR öncesi geçmelidir.
- Token katmanları (`src/assets/css/core/`):

  | Katman | Dosya | Örnek |
  | --- | --- | --- |
  | Primitive (Figma) | `tokens/primitives.css` | `--space-12`, `--radius-4`, `--stroke-1`, `--gray-500`, `--primary-600`, `--font-weight-strong` |
  | Semantic (Figma, Light/Dark) | `tokens/semantic.css` | `--color-text-primary`, `--color-background-default`, `--color-border-subtle`, `--color-background-brand-default` |
  | Tipografi (Figma text style) | `tokens/typography.css` | `--font-size-14`, `--line-height-20`, `--letter-spacing-minus-1`, `.har-type-body-md` |
  | Efekt (Figma) | `tokens/effects.css` | `--shadow-subtle`, `--shadow-default` |
  | Ölçek (Figma dışı kararlar) | `scale.css` | `--size-control-md`, `--size-icon-sm`, `--size-360`, `--z-index-popup`, `--motion-duration-220` |

- `tokens/` altındaki dosyalar `src/scripts/tokens/tokens.json` kaynağından `npm run tokens` ile üretilir ve elle düzenlenmez. Figma'da bir değişken değiştiğinde önce `tokens.json` güncellenir.
- Yalnız HARJS docs'undaki Colors sayfasındaki renkler kullanılır: primitive palet (`tokens/primitives.css`, `--<aile>-<ton>` ör. `--blue-600`) ve Figma semantic token'ları (`tokens/semantic.css`, `--color-*`). Kütüphane bunların dışında renk değişkeni üretmez ve tanımlamaz; `core/tokens` altında olmayan bir `--color-*` adı `npm run lint:css` ile yakalanır.
- Temaya göre değişmesi gereken zemin, metin, ikon ve çerçeve renklerinde semantic token kullanılır (`--color-text-*`, `--color-icon-*`, `--color-background-*`, `--color-border-*`). Kullanıcının seçtiği palet renkleri (`color="blue"`) primitive tonu doğrudan kullanır (`--blue-600`). Primitive tonlar temaya göre değişmez; dark'ta farklı bir ton gerekiyorsa yeni değişken yazılmaz, `light-dark(var(--blue-700), var(--blue-400))` kullanılır (`color-scheme` semantic.css'teki `data-theme` seçicilerinden miras alınır). Karartma katmanı `--color-transparent-overlay`, dolu zemin ya da görsel üstü metin `--color-text-on-dark` ile yazılır; daha açık bir ton ya da saydam bir palet tonu gerekiyorsa `color-mix(in srgb, var(--blue-500) 8%, transparent)` kullanılır.
- Tema `<html data-theme="light|dark">` ile seçilir; nitelik yoksa sistem tercihi (`prefers-color-scheme`) uygulanır.
- Boşluk ve küçük ölçüler (≤ 80px) `--space-*`, daha büyük genişlik/yükseklikler `--size-*`, kontrol yükseklikleri `--size-control-*`, ikonlar `--size-icon-*` ile yazılır. Ölçekte olmayan bir değer gerekiyorsa en yakın token seçilir; gerçekten ölçek dışı bir sınır (ör. çizim tuvali) gerekiyorsa bileşen kökünde `--_<ad>-<amaç>: 8000px;` olarak tanımlanır ve kullanımda `var()` ile çağrılır.
- `em` ve `%` gibi göreli birimler ile `@media` kırılım değerleri serbesttir.
- Yeni bir ortak değer gerekiyorsa bileşene gömülmez; `scale.css` dosyasına (ya da Figma değişkeniyse `tokens.json` dosyasına) eklenir.
- Konuya göre ayrılan parça dosyaları (`color.css`, `radius.css`, `size.css`, `icon.css`, `statuses.css` ...) `styles.css` en üstünde `@import url("./color.css");` biçiminde çekilir.
- **Üretilen CSS elle düzenlenmez.** Renk, radius ve size varyantları birçok bileşende `templates/*.template.css` şablonlarından (`__COLOR__`, `__RADIUS__`, `__SIZE__` yer tutucuları) `css.cjs` ile üretilir. Değişiklik şablona yapılır, ardından o klasörde `node css.cjs` çalıştırılır.
- **Değişkenden değişken türetilmez.** Her token ham değerini taşır (`--color-text-primary: #09090b; /* gray-950 */`); `--a: var(--b)` biçiminde takma ad yazılmaz. Bileşenler core token'ı doğrudan kullanır: `font-weight: var(--font-weight-strong)`, `letter-spacing: var(--letter-spacing-minus-1)`. Bileşen kökünde `--_<ad>` yalnızca ölçek dışı ham bir değer için tanımlanır, başka bir token'ı yeniden adlandırmak için tanımlanmaz.
- Renk ailesi Figma'nın rol zincirini izler: Brand (`color="primary"`), Neutral (`gray`) ve Danger (`red`) için `--color-background-<rol>-default|strong|stronger|weakest`, `--color-text-<rol>`, `--color-border-<rol>`, `--color-transparent-<rol>-0|8|12` kullanılır. Diğer palet renkleri aynı tarifi primitive tonlarla izler: default 600, strong 700, stronger 800 (iki temada aynı), weakest 50 → dark 950, metin/ikon/çerçeve 700 → dark 400, yumuşak çerçeve 300 → dark 700 (Figma Danger zinciriyle aynı), etkileşim katmanı 500'ün %8 / %12'si (şablonlar için `src/scripts/css-cjs-shared.cjs` → `paletteRole`). Hover ve pressed durumları Strong / Stronger ya da %8 / %12 etkileşim katmanıdır; disabled, varsayılan görünümün `opacity: var(--opacity-disabled)` ile soluklaşmış halidir.

## 8. Public API

- Yeni bileşen `src/index.ts` içinden doğru kategori başlığı altında export edilir. Alt parçalı bileşenler ayrıca `HAR_XYZ` dizisi verir.
- Yeni dışa açık tip `libs/infrastructure/types` altından export edilir.
- Paket sürümü (`package.json` → `version`) yayın öncesi yükseltilir.

## 9. Yeni bileşen kontrol listesi

- [ ] React'teki bütün alt parçalar sayıldı, hepsi taşındı
- [ ] CSS klasörü ve `helpers.ts` + `helpers.test.ts` kopyalandı
- [ ] Kök eleman React'tekiyle aynı, gerekiyorsa `core/hosts.css` güncellendi
- [ ] Metinler locale dosyalarında (tr + en)
- [ ] `src/index.ts` export'u ve `src/scripts/compatibility/app.mjs` kullanımı eklendi
- [ ] `npm run typecheck`, `npm test`, `npm run lint:css` ve `npm run test:compat` geçti
