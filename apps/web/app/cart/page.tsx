import { CartView } from "./CartView";
import { getSettings } from "@/lib/store";

export default function CartPage() {
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="mb-8 text-3xl font-bold md:text-4xl">Корзина</h1>
      <CartView freeShippingFromRub={getSettings().freeShippingFromRub} />
    </div>
  );
}
