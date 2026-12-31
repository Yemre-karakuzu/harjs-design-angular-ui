# @harjs/angular-ui

A lightweight, premium, and fully type-safe UI component library built explicitly for modern Angular applications to streamline application development.

[![npm version](https://img.shields.io/npm/v/@harjs/angular-ui.svg?style=flat-square)](https://www.npmjs.com/package/@harjs/angular-ui)
[![npm downloads](https://img.shields.io/npm/dm/@harjs/angular-ui.svg?style=flat-square)](https://www.npmjs.com/package/@harjs/angular-ui)
[![license](https://img.shields.io/npm/l/@harjs/angular-ui.svg?style=flat-square)](https://github.com/kaancetin-f/harjs-design-angular-ui/blob/main/LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@harjs/angular-ui?style=flat-square)](https://bundlephobia.com/package/@harjs/angular-ui)

---

## Installation

```bash
npm install @harjs/angular-ui
```

Requires Angular 21 or later.

## Usage

Add the stylesheet once, in the `styles` array of `angular.json`. Components ship without their own CSS, so they render unstyled without it.

```json
"styles": ["node_modules/@harjs/angular-ui/dist/styles.css", "src/styles.css"]
```

```ts
import { Component } from "@angular/core";
import { HarButton } from "@harjs/angular-ui";

@Component({
  selector: "app-save",
  imports: [HarButton],
  template: `<button harButton (click)="save()">Save</button>`,
})
export class Save {
  save() {}
}
```

## Forms

Form components use two-way binding, and also work with `@angular/forms`.

```html
<har-switch label="Active" [(checked)]="active" />
<har-rating [(ngModel)]="score" />
<har-segmented-control aria-label="Period" [options]="options" [formControl]="period" />
```

## Services

Notifications, confirm dialogs and the loading overlay are services. They need no provider component.

```ts
private readonly notification = inject(HarNotificationService);
private readonly confirm = inject(HarConfirmService);

async remove() {
  if (await this.confirm.ask({ title: "Delete this record?", status: "delete" })) {
    this.notification.success("Deleted");
  }
}
```

Defaults such as the corner, duration and language are set with `provideHarNotification({ direction: "top-right", locale: "en" })` in the application config.

## Development

The component rules and the React to Angular mapping are in [CLAUDE.md](./CLAUDE.md).
