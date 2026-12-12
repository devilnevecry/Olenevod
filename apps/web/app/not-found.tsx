import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-container px-4 py-28 text-center">
      <p className="tnum text-6xl font-bold text-accent">404</p>
      <h1 className="mt-4 text-3xl font-bold">Такой страницы нет</h1>
      <p className="mx-auto mt-3 max-w-[50ch] text-ink2">Возможно, ссылка устарела. Загляните в каталог — там всё свежее и в наличии.</p>
      <Link href="/catalog" className="btn btn-accent mt-8">В каталог</Link>
    </div>
  );
}
