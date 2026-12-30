import type { Border, Color, FontWeight, Icon, Sizes, Status, Variants } from ".";

type ExcludedVariantsMap = {
  card: "dashed" | "borderless";
  checkbox: "borderless";
  input: "surface";
  slider: "surface" | "surface-borderless" | "dashed" | "borderless";
  splitter: "filled" | "surface" | "surface-borderless" | "dashed";
  switch: "outlined" | "dashed" | "borderless";
  "text-editor": "surface";
  timeline: "surface-borderless" | "dashed";
  "tree-view": "surface-borderless" | "outlined" | "dashed" | "borderless";
};
export interface IVariantProps<T extends { component?: string } = {}> {
  /**
   * Specifies the visual style variant of the component.
   *
   * - `filled`: Solid background with contrasting text.
   * - `outlined`: Transparent background with a solid border.
   * - `dashed`: Transparent background with a dashed border.
   * - `text`: Minimalist style with text only (no background or border).
   *
   * @example
   * ```html
   * <har-component variant="filled">Hello, World!</har-component>
   * ```
   */
  variant?: T["component"] extends keyof ExcludedVariantsMap
    ? Exclude<Variants, ExcludedVariantsMap[T["component"]]>
    : Variants;
}

export interface IStatusProps<T extends { component?: string } = {}> {
  /**
   * Determines the semantic status and color scheme of the component.
   *
   * @example
   * ```html
   * <har-component status="success">Success Message</har-component>
   * ```
   */
  status?: T["component"] extends "alert"
    ? Exclude<Status, "primary" | "secondary">
    : T["component"] extends "card"
      ? Exclude<Status, "secondary" | "information">
      : Status;
}

export interface IColorProps {
  /**
   * Sets the theme or specific color of the component.
   *
   * @example
   * ```html
   * <har-component color="blue">Hello, World!</har-component>
   * ```
   */
  color?: Color;
}

export interface IBorderProps {
  /**
   * Configures the component's border styles and corner radii.
   *
   * - `radius` (optional): Controls the corner rounding behavior.
   * - `sm`: Small radius.
   * - `lg`: Large radius.
   * - `xl`: Extra-large radius.
   * - `2xl`: Double extra-large radius.
   * - `pill`: Fully rounded capsule shape.
   * - `none`: Sharp corners (no radius).
   *
   * @example
   * ```html
   * <har-component [border]="{ radius: '4' }">
   * Content
   * </har-component>
   * ```
   */
  border?: Border;
}

export interface IIconProps {
  /**
   * Configures an icon element inside the component, including its layout and alignment.
   *
   * - `element`: Icon name, or an `<ng-template>` reference for a custom graphic.
   * - `position` (optional): The position of the icon relative to the component text.
   * - `start`: Placed before the text.
   * - `end`: Placed after the text.
   *
   * @example
   * ```html
   * <har-component [icon]="{ element: 'Add', position: 'start' }">
   * Click Me!
   * </har-component>
   * ```
   */
  icon?: Icon;
}

export interface ISizeProps {
  size?: Sizes;
}

export interface IUpperCaseProps {
  /**
   * If `true`, transforms all text inside the component to uppercase.
   *
   * @default false
   * @example
   * ```html
   * <har-component upperCase>
   * this will be uppercase
   * </har-component>
   * ```
   */
  upperCase?: boolean;
}

export interface IFontWeightProps {
  /**
   * Sets the font weight of the component text.
   *
   * Accepts CSS numeric font-weight tokens from `100` to `900`.
   *
   * @example
   * ```html
   * <har-component fontWeight="600">Semi-bold text</har-component>
   * ```
   */
  fontWeight?: FontWeight;
}

export interface IValidationProps {
  /**
   * Manages validation feedback and behavior for the component.
   *
   * - `text`: The error or warning message to display.
   * - `scrollTo` (optional): If `true`, automatically scrolls the window to this component when validation fails.
   *
   * @example
   * ```html
   * <har-component
   * [validation]="{
   * text: 'This field is required.',
   * scrollTo: true,
   * }"
   * />
   * ```
   */
  validation?: {
    text: string | undefined;
    scrollTo?: boolean;
  };
}

export interface IPlaceholderProps {
  /**
   * The temporary hint text displayed before a value is entered or selected.
   *
   * @example
   * ```html
   * <har-component placeholder="Select an option...">
   * Content
   * </har-component>
   * ```
   */
  placeholder?: string;
}

export interface IDisabledProps {
  /**
   * If `true`, disables all user interactions and applies a disabled visual state.
   *
   * @default false
   * @example
   * ```html
   * <har-component disabled>
   * Disabled Content
   * </har-component>
   * ```
   */
  disabled?: boolean;
}
