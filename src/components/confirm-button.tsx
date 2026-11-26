"use client";

/** Submit button that asks for confirmation before a destructive action. */
export function ConfirmButton({ message, children, className = "btn btn-danger btn-sm" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
