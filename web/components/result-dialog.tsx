"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

function isBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
  const {left, right, top, bottom} = event.currentTarget.getBoundingClientRect();
  return event.target === event.currentTarget &&
    (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
}

type Props = {
  title: string;
  closeLabel: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
};

export default function ResultDialog({title, closeLabel, className, onClose, children}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const heading = useId();
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className={className} aria-labelledby={heading} onClose={onClose}
    onPointerDown={event => { pressedBackdrop.current = isBackdrop(event); }}
    onClick={event => { if (pressedBackdrop.current && isBackdrop(event)) event.currentTarget.close(); }}>
    <div className="dialog-heading">
      <h2 id={heading}>{title}</h2>
      <button autoFocus type="button" className="icon-button" aria-label={closeLabel} onClick={() => dialog.current?.close()}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
    {children}
  </dialog>;
}
