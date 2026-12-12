"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-dark" onClick={() => window.print()}>
      Печать упаковочного листа
    </button>
  );
}
