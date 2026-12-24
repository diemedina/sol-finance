import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className: string;
  labelledBy: string;
  initialFocus: string;
  onClose: () => void;
};

/** Native dialog provides a focus trap, Escape dismissal and focus restoration. */
export function Modal({
  children,
  className,
  labelledBy,
  initialFocus,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousFocus = document.activeElement;
    element.showModal();
    element.querySelector<HTMLElement>(initialFocus)?.focus();
    return () => {
      element.close();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [initialFocus]);
  return (
    <dialog
      ref={dialog}
      className={className}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}
