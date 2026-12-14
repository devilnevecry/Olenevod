import { CheckoutForm } from "./CheckoutForm";
import { getSettings, getStore } from "@/lib/store";

export default function CheckoutPage() {
  const settings = getSettings();
  return (
    <div className="mx-auto max-w-container px-4 py-14 md:py-20">
      <h1 className="mb-8 text-3xl font-bold md:text-4xl">Оформление заказа</h1>
      <CheckoutForm
        freeShippingFromRub={settings.freeShippingFromRub}
        paymentMode={settings.paymentMode}
        shippingBoxRub={settings.shippingBoxRub}
        shippingPerKgRub={settings.shippingPerKgRub}
        pickupPoints={getStore().activePickupPoints()}
        localPilot={settings.localPilot}
      />
    </div>
  );
}
