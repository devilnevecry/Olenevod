"use client";

import Link from "next/link";

export default function ErrorPage() {
  return (
    <div className="mx-auto max-w-container px-4 py-28 text-center">
      <p className="tnum text-6xl font-bold text-accent">500</p>
      <h1 className="mt-4 text-3xl font-bold">Что-то пошло не так</h1>
      <p className="mx-auto mt-3 max-w-[50ch] text-ink2">Ошибка на нашей стороне. Попробуйте обновить страницу или вернуться на главную.</p>
      <Link href="/" className="btn btn-accent mt-8">На главную</Link>
    </div>
  );
}
