import type { Metadata } from "next";

// Click destination for the ad → the campaign landing page. Carries Facebook
// UTMs; the landing page forwards them through to /signup for conversion
// attribution, so the whole funnel reports as the Facebook campaign.
const AD_HREF =
  "https://www.civix250.ai/national-survey?utm_source=facebook&utm_medium=paid_social&utm_campaign=national_survey&utm_content=clickable_ad";
const AD_IMG = "/ads/national-survey.webp";

const title = "Your District. Your Voice. Your America. — Civix250";
const description =
  "Join the National Congressional District Survey Program. Verify your district, take the survey, and help shape policy.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://www.civix250.ai/ad/national-survey" },
  openGraph: {
    title,
    description,
    url: "https://www.civix250.ai/ad/national-survey",
    siteName: "Civix250",
    type: "website",
    images: [{ url: AD_IMG, width: 1280, height: 853, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: [AD_IMG] },
};

export default function ClickableAd() {
  return (
    <main
      style={{
        minHeight: "100vh",
        margin: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b1220",
        padding: "16px",
      }}
    >
      {/* The whole ad is one click target → the campaign landing page. */}
      <a
        href={AD_HREF}
        aria-label="Join the National Congressional District Survey Program — register on Civix250"
        style={{
          display: "block",
          width: "100%",
          maxWidth: "1280px",
          lineHeight: 0,
          borderRadius: "14px",
          overflow: "hidden",
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={AD_IMG}
          alt="Your District. Your Voice. Your America. Join the National Congressional District Survey Program at Civix250.ai"
          width={1280}
          height={853}
          style={{ display: "block", width: "100%", height: "auto" }}
        />
      </a>
    </main>
  );
}
