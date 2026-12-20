import type { Metadata } from "next";
import { Suspense } from "react";
import PricingPage from "./PricingPage";

const title = "Membership & Pricing — Civix250";
const description =
  "Every core tool on Civix250 is free, forever. Join as a Civic Member for free, or support independent civic infrastructure with an optional Supporting or Sustaining membership.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://www.civix250.ai/pricing" },
  openGraph: {
    title,
    description,
    url: "https://www.civix250.ai/pricing",
    siteName: "Civix250",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PricingPage />
    </Suspense>
  );
}
