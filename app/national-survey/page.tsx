import type { Metadata } from "next";
import { Suspense } from "react";
import SurveyLanding from "./SurveyLanding";

const title = "Your District. Your Voice. Your America. — Civix250";
const description =
  "Join the National Congressional District Survey Program. 435 districts, 50 states, one national survey. Verify your district, take the survey, and help shape policy. Free for verified voters.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://www.civix250.ai/national-survey" },
  openGraph: {
    title,
    description,
    url: "https://www.civix250.ai/national-survey",
    siteName: "Civix250",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function NationalSurveyPage() {
  return (
    <Suspense fallback={null}>
      <SurveyLanding />
    </Suspense>
  );
}
