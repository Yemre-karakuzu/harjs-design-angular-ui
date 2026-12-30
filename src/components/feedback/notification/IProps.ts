import type { Direction, Status } from "../../../libs/core/application/contexts/types";

interface IProps {
  title?: string;
  message?: string;
  status?: Status | number;
  direction?: Direction;
  trigger?: boolean;
  /**
   * Auto-dismiss delay in milliseconds. Default `3000`.
   * `0` or `Infinity` keeps the toast until it is updated or closed.
   */
  duration?: number;
  config?: {
    locale?: string;
  };
}

export default IProps;
