import type { ReactNode, Ref } from 'react'

interface Props {
  ref: Ref<HTMLDialogElement>
  label: string
  className: string
  onClose?: () => void
  children: ReactNode
}

export function Dialog({ ref, label, className, onClose, children }: Props) {
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      data-lenis-prevent
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <form method="dialog" className="dialog-close">
        <button aria-label="Close">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </form>
      {children}
    </dialog>
  )
}
