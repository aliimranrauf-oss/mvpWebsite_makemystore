"use client";

// A small "Delete" button that asks for confirmation before submitting a server action.
export default function DeleteButton({
  action,
  id,
  returnTo,
  confirmText,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  returnTo: string;
  confirmText: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <button
        type="submit"
        className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
      >
        Delete
      </button>
    </form>
  );
}
