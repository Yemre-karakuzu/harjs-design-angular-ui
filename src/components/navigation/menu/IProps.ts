import type { MenuItemVariants, NavigationMenuProps } from "../../../libs/infrastructure/types";

interface IProps {
  data: NavigationMenuProps[];
  variant?: MenuItemVariants;
  theme?: {
    textColor?: string;
    iconColor?: string;
    hover?: {
      backgroundColor?: string;
      textColor?: string;
    };
    selected?: {
      color?: string;
      backgroundColor?: string;
      ringColor?: string;
    };
  };
}

export default IProps;
