import { CheckoutForm } from "./CheckoutForm";
import { getSettings } from "@/lib/store";

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="mb-8 text-3xl font-bold md:text-4xl">Оформление заказа</h1>
      <CheckoutForm freeShippingFromRub={getSettings().freeShippingFromRub} />
    </div>
  );
}
