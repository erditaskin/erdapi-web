import type { ReactNode } from "react";
import { AppButton } from "../AppButton/AppButton";
import { composition as tr } from "../../../i18n/composition";
export type OverlayFrameProps = {
  heading: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  closeDisabled?: boolean;
};
export const AppOverlayFrame = ({
  heading,
  description,
  children,
  footer,
  onClose,
  closeDisabled,
}: OverlayFrameProps) => (
  <>
    <div className="sd-overlay-header">
      <div className="sd-overlay-heading">
        {heading}
        {description}
      </div>
      {onClose && (
        <AppButton
          size="small"
          variant="ghost"
          disabled={closeDisabled}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            onClose();
          }}
        >
          {tr.overlays.close}
        </AppButton>
      )}
    </div>
    {children != null && <div className="sd-overlay-body">{children}</div>}
    {footer && <div className="sd-overlay-footer">{footer}</div>}
  </>
);
