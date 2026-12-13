"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";

export function DemoPayButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function confirm() {
    setState("busy");
    setMessage(null);
    try {
      const res = await fetch("/api/orders/demo-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; alreadyPaid?: boolean };
      if (!res.ok) {
        setState("error");
        setMessage(data.error ?? "Не удалось подтвердить демо-оплату");
        return;
      }
      setState("done");
      setMessage(data.alreadyPaid ? "Оплата уже была подтверждена." : "Демо-оплата подтверждена. Статус заказа — «Оплачен».");
    } catch {
      setState("error");
      setMessage("Ошибка сети. Попробуйте ещё раз.");
    }
  }

  if (state === "done") {
    return <p className="mt-4 font-semibold text-success" role="status">{message}</p>;
  }

  return (
    <div className="mt-4">
      <button type="button" onClick={confirm} disabled={state === "busy"} className="btn btn-dark">
        <CreditCard size={18} strokeWidth={1.5} aria-hidden />
        {state === "busy" ? "Подтверждаем…" : "Подтвердить демо-оплату"}
      </button>
      <p className="mt-2 text-sm text-ink2">Демо-режим: деньги не списываются. Для реальных заказов оплату подтверждает платёжная система или менеджер.</p>
      {state === "error" && message && <p className="mt-2 text-sm font-medium text-accent" role="alert">{message}</p>}
    </div>
  );
}
