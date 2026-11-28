import { useId, useState, type FormEvent } from "react";
import { Bike, ChevronDown, MapPin, Store, Truck } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  deliveryOptions,
  isRiderDelivery,
  LAHORE,
  readCustomerDetails,
  saveCustomerDetails,
  setDeliveryMethod,
  useDeliveryMethod,
  type DeliveryMethod,
} from "@/lib/fulfillment";

const icons = { home: Truck, pickup: Store, indrive: Bike, yango: Bike };

export function DeliveryOptions({
  method,
  onChange,
}: {
  method: DeliveryMethod;
  onChange: (method: DeliveryMethod) => void;
}) {
  const group = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-base font-semibold text-brand-ink">
        Choose a delivery option
      </legend>
      {(Object.keys(deliveryOptions) as DeliveryMethod[]).map((value) => {
        const option = deliveryOptions[value];
        const Icon = icons[value];
        return (
          <label
            key={value}
            className={`flex cursor-pointer items-center gap-3 border px-3 py-2.5 ${
              method === value
                ? "border-brand-primary bg-brand-sand"
                : "border-brand-line bg-brand-paper"
            }`}
          >
            <input
              type="radio"
              name={group}
              value={value}
              checked={method === value}
              onChange={() => onChange(value)}
              aria-label={option.label}
              className="size-4 shrink-0 accent-brand-primary"
            />
            <Icon size={19} className="shrink-0 text-brand-primary" aria-hidden="true" />
            <span className="min-w-0">
              <strong className="block text-sm">{option.label}</strong>
              <span className="block text-sm text-brand-ink-soft">{option.description}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

const fieldStyle = "mt-1.5 w-full border border-brand-line bg-brand-paper px-3 py-2 text-base";

export function DeliveryPicker({ pickupAddress }: { pickupAddress: string }) {
  const preferredMethod = useDeliveryMethod();
  const methodLabelId = useId();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<DeliveryMethod>("home");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const rider = isRiderDelivery(method);

  function changeOpen(next: boolean) {
    if (next) {
      const saved = readCustomerDetails();
      setMethod(preferredMethod);
      setCity(saved.city);
      setAddress(saved.address);
    }
    setOpen(next);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (method !== "pickup") {
      if (!address.trim() || (!rider && !city.trim())) return;
      saveCustomerDetails({ city: rider ? LAHORE : city.trim(), address: address.trim() });
    }
    setDeliveryMethod(method);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Delivery options" aria-describedby={methodLabelId}
          className="dm-delivery-trigger">
          <MapPin size={17} aria-hidden="true" />
          <strong id={methodLabelId}>{deliveryOptions[preferredMethod].label}</strong>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full max-w-md overflow-y-auto bg-brand-canvas text-brand-ink sm:max-w-md"
      >
        <SheetHeader className="mb-5 pr-10 text-left">
          <SheetTitle>Delivery options</SheetTitle>
          <SheetDescription>Choose how you want to receive your order.</SheetDescription>
        </SheetHeader>
        <form className="grid gap-4" onSubmit={save}>
          <DeliveryOptions method={method} onChange={setMethod} />
          {method === "pickup" ? (
            <p className="border border-brand-line bg-brand-paper px-3 py-2 text-sm">
              {pickupAddress}
            </p>
          ) : (
            <>
              {rider ? (
                <p className="text-sm font-semibold">Delivery city is Lahore.</p>
              ) : (
                <label className="text-sm font-medium">
                  City
                  <input
                    className={fieldStyle}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    autoComplete="address-level2"
                    required
                  />
                </label>
              )}
              <label className="text-sm font-medium">
                Delivery address
                <textarea
                  className={fieldStyle}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  autoComplete="street-address"
                  rows={2}
                  required
                />
              </label>
            </>
          )}
          <button
            type="submit"
            className="min-h-11 bg-brand-primary px-4 font-semibold text-white hover:bg-brand-primary-hover"
          >
            Save delivery option
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
