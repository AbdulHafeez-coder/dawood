import { useSyncExternalStore } from "react";
import { computeShipping } from "@/lib/constants";
import { formatPKR } from "@/lib/format";

export const deliveryOptions = {
  home: { label: "Home Delivery", description: "Standard shipping to your address." },
  pickup: {
    label: "Self Pickup",
    description: "Collect from our Walton Road store. No delivery charge.",
  },
  indrive: {
    label: "inDrive Delivery",
    description: "Lahore only. Rider fare confirmed on WhatsApp.",
  },
  yango: { label: "Yango Delivery", description: "Lahore only. Rider fare confirmed on WhatsApp." },
} as const;

export type DeliveryMethod = keyof typeof deliveryOptions;
export const LAHORE = "Lahore";
const preferenceKey = "dm-delivery-method";
const customerKey = "dm-customer-info";
const preferenceEvent = "dm-delivery-method-change";
let currentPreference: DeliveryMethod = "home";

export function isRiderDelivery(method: DeliveryMethod) {
  return method === "indrive" || method === "yango";
}

export function deliverySummary(method: DeliveryMethod, discountedSubtotal: number) {
  const shipping = method === "home" ? computeShipping(discountedSubtotal) : 0;
  return {
    shipping,
    shippingLabel:
      method === "pickup"
        ? "Free pickup"
        : isRiderDelivery(method)
          ? "Rider fare confirmed separately"
          : shipping === 0
            ? "Free"
            : formatPKR(shipping),
    totalLabel: isRiderDelivery(method) ? "Items total" : "Total",
    payment:
      method === "pickup"
        ? "Pay at pickup"
        : isRiderDelivery(method)
          ? "Confirm payment on WhatsApp"
          : "Cash on Delivery (COD)",
  };
}

function readPreference(): DeliveryMethod {
  try {
    const value = window.localStorage.getItem(preferenceKey);
    return value && Object.hasOwn(deliveryOptions, value)
      ? (value as DeliveryMethod)
      : currentPreference;
  } catch {
    return currentPreference;
  }
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === preferenceKey || event.key === null) {
      currentPreference = "home";
      listener();
    }
  };
  window.addEventListener(preferenceEvent, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(preferenceEvent, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setDeliveryMethod(method: DeliveryMethod) {
  currentPreference = method;
  try {
    window.localStorage.setItem(preferenceKey, method);
  } catch {
    // The selected option still applies in this tab.
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function useDeliveryMethod() {
  return useSyncExternalStore(subscribe, readPreference, () => "home" as const);
}

type CustomerDetails = { name: string; phone: string; city: string; address: string };
let lastCustomer: CustomerDetails = { name: "", phone: "", city: "", address: "" };

export function readCustomerDetails() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(customerKey) || "null");
    if (saved) {
      return {
        name: typeof saved.name === "string" ? saved.name : "",
        phone: typeof saved.phone === "string" ? saved.phone : "",
        city: typeof saved.city === "string" ? saved.city : "",
        address: typeof saved.address === "string" ? saved.address : "",
      };
    }
  } catch {
    // Reuse details held in this tab when storage is unavailable.
  }
  return lastCustomer;
}

export function saveCustomerDetails(details: Partial<CustomerDetails>) {
  lastCustomer = { ...readCustomerDetails(), ...details };
  try {
    window.localStorage.setItem(customerKey, JSON.stringify(lastCustomer));
  } catch {
    // The current checkout can continue without persistent storage.
  }
}
