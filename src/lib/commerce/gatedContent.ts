import type { GatedContent } from "./types";

export function getStoreManagerStarterPack(): GatedContent {
  return {
    title: "Store Manager Starter Pack",
    description:
      "Your verified Hedera payment unlocked the local digital delivery package.",
    modules: [
      {
        title: "Product setup worksheet",
        summary:
          "Define offer, fulfillment owner, delivery promise, and customer proof.",
      },
      {
        title: "Order operations checklist",
        summary:
          "Review payment, fulfillment, exception handling, and receipt evidence.",
      },
      {
        title: "Receipt and proof template",
        summary:
          "Record transaction identity, delivery state, and customer-facing proof.",
      },
    ],
    nextAction:
      "Download or adapt these starter materials in the real fulfillment system.",
  };
}
