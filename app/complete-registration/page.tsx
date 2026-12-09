"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type DistrictOption = {
  value: string;
  label: string;
};

// Keep this list in sync with app/signup/page.tsx. OAuth (Google) sign-ups never
// collect an address, so this page lets an already-authenticated citizen confirm
// their district before they can use the app. /api/resolve-district enforces the
// state service-area gate on the ACTUAL geocoded state.
const STATE_OPTIONS = [
  "Texas",
  "California",
  "Illinois",
  "Maryland",
  "Colorado",
  "Nevada",
  "Ohio",
  "Georgia",
  "Michigan",
  "New York",
  "Virginia",
  "North Carolina",
  "Pennsylvania",
  "Florida",
  "District of Columbia",
  "New Jersey",
  "Arizona",
  "Washington",
  "Wisconsin",
  "Massachusetts",
  "Tennessee",
  "Indiana",
  "Minnesota",
  "Missouri",
  "South Carolina",
  "Alabama",
  "Louisiana",
  "Kentucky",
  "Oregon",
  "Connecticut",
  "Oklahoma",
  "Utah",
  "Iowa",
  "Arkansas",
  "Mississippi",
  "Kansas",
  "New Mexico",
  "West Virginia",
  "Idaho",
  "Hawaii",
  "Nebraska",
  "Maine",
  "New Hampshire",
  "Rhode Island",
  "Montana",
  "Alaska",
  "Delaware",
  "North Dakota",
  "South Dakota",
  "Vermont",
  "Wyoming",
];

function padDistrict(code: string) {
  const match = code.match(
    /^(MD|CO|NV|GA|MI|NY|VA|NC|PA|FL|DC|NJ|AZ|WA|WI|MA|TN|IN|MN|MO|SC|AL|LA|KY|OR|CT|OK|UT|IA|AR|MS|KS|NM|WV|ID|HI|NE|ME|NH|RI|MT|AK|DE|ND|SD|VT|WY)-(\d{1,2})$/
  );
  return match ? `${match[1]}-${match[2].padStart(2, "0")}` : code;
}

function normalizeDistrictValue(value: string | null | undefined) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const upper = raw.toUpperCase();

  if (upper === "UNKNOWN" || upper === "UNMAPPED" || upper === "N/A" || upper === "NA") {
    return "";
  }

  const compactMatch = upper.match(/^([A-Z]{2})(\d{1,2})$/);
  if (compactMatch) {
    return padDistrict(`${compactMatch[1]}-${Number(compactMatch[2])}`);
  }

  const spacedMatch = upper.match(/^([A-Z]{2})[\s-]?(\d{1,2})$/);
  if (spacedMatch) {
    return padDistrict(`${spacedMatch[1]}-${Number(spacedMatch[2])}`);
  }

  return padDistrict(upper);
}

function isValidResolvedDistrict(value: string | null | undefined) {
  return Boolean(normalizeDistrictValue(value));
}

export default function CompleteRegistrationPage() {
  const supabase = createClient();
  const router = useRouter();

  const [checkingSession, setCheckingSession] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [existingRole, setExistingRole] = useState<string | null>(null);

  const [state, setState] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");

  const [districtOptions, setDistrictOptions] = useState<DistrictOption[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [matchedAddress, setMatchedAddress] = useState("");
  const [districtResolved, setDistrictResolved] = useState(false);
  const [isVoterCertified, setIsVoterCertified] = useState(false);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resolvingDistrict, setResolvingDistrict] = useState(false);

  // Gate the page: must be signed in, and must not already have a district.
  useEffect(() => {
    let active = true;

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (!session?.user) {
        router.replace("/login");
        return;
      }

      const user = session.user;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email, role, district")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      // Already has a district — nothing to complete.
      if (profile?.district) {
        const role = profile.role;
        if (role === "admin") router.replace("/admin");
        else if (role === "moderator") router.replace("/moderator");
        else if (role === "official") router.replace("/official-dashboard");
        else router.replace("/dashboard");
        return;
      }

      // Privileged accounts legitimately have no district — don't trap them here.
      if (
        profile?.role === "admin" ||
        profile?.role === "moderator" ||
        profile?.role === "official"
      ) {
        if (profile.role === "admin") router.replace("/admin");
        else if (profile.role === "moderator") router.replace("/moderator");
        else router.replace("/official-dashboard");
        return;
      }

      setUserId(user.id);
      setExistingRole(profile?.role ?? "citizen");
      setFullName(
        profile?.full_name ||
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          ""
      );
      setEmail(profile?.email || user.email || "");
      setCheckingSession(false);
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showDistrictConfirmation = useMemo(() => {
    return (
      Boolean(state.trim()) &&
      Boolean(streetAddress.trim()) &&
      Boolean(city.trim()) &&
      /^\d{5}$/.test(zipCode.trim())
    );
  }, [state, streetAddress, city, zipCode]);

  function clearMessages() {
    setError("");
    setInfo("");
  }

  function resetDistrictState() {
    setDistrictOptions([]);
    setSelectedDistrict("");
    setMatchedAddress("");
    setDistrictResolved(false);
  }

  function handleAddressChange(updater: () => void) {
    updater();
    clearMessages();
    resetDistrictState();
  }

  async function handleResolveDistrict() {
    clearMessages();
    resetDistrictState();

    const normalizedState = state.trim();
    const normalizedStreet = streetAddress.trim();
    const normalizedCity = city.trim();
    const normalizedZip = zipCode.trim();

    if (!normalizedState) {
      setError("Please select your state.");
      return;
    }
    if (!normalizedStreet) {
      setError("Please enter your street address.");
      return;
    }
    if (!normalizedCity) {
      setError("Please enter your city.");
      return;
    }
    if (!/^\d{5}$/.test(normalizedZip)) {
      setError("Please enter a valid 5-digit ZIP code.");
      return;
    }

    try {
      setResolvingDistrict(true);

      const response = await fetch("/api/resolve-district", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          street: normalizedStreet,
          city: normalizedCity,
          state: normalizedState,
          zipCode: normalizedZip,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(
          result?.error ||
            "We could not confirm your district from this address. Please verify your address and try again."
        );
        return;
      }

      const resolvedDistrict = normalizeDistrictValue(result?.district?.value);
      const resolvedLabel = String(result?.district?.label || "").trim();

      if (!resolvedDistrict || !resolvedLabel) {
        setError(
          "We could not confirm your district from this address. Please verify your address and try again."
        );
        return;
      }

      setDistrictOptions([{ value: resolvedDistrict, label: resolvedLabel }]);
      setSelectedDistrict(resolvedDistrict);
      setMatchedAddress(String(result?.matchedAddress || "").trim());
      setDistrictResolved(true);
      setInfo(`District confirmed: ${resolvedLabel}`);
    } catch (err) {
      console.error("District resolve error:", err);
      setError("Unable to resolve district right now. Please try again.");
    } finally {
      setResolvingDistrict(false);
    }
  }

  async function handleSave() {
    clearMessages();

    if (!userId) {
      setError("Your session expired. Please sign in again.");
      return;
    }

    const normalizedState = state.trim();
    const normalizedStreetAddress = streetAddress.trim();
    const normalizedCity = city.trim();
    const normalizedZip = zipCode.trim();
    const normalizedDistrict = normalizeDistrictValue(selectedDistrict);

    if (!normalizedState) {
      setError("Please select your state.");
      return;
    }
    if (!normalizedStreetAddress) {
      setError("Please enter your street address.");
      return;
    }
    if (!normalizedCity) {
      setError("Please enter your city.");
      return;
    }
    if (!/^\d{5}$/.test(normalizedZip)) {
      setError("Please enter a valid 5-digit ZIP code.");
      return;
    }
    if (!districtResolved || districtOptions.length === 0) {
      setError("Please resolve and confirm your district before continuing.");
      return;
    }
    if (!isValidResolvedDistrict(normalizedDistrict)) {
      setError("Your district could not be confirmed. Please resolve it again.");
      return;
    }
    if (!isVoterCertified) {
      setError(
        "Please certify that you are at least 18 years of age and legally eligible to vote in your jurisdiction."
      );
      return;
    }

    setLoading(true);

    try {
      // Keep auth metadata in step with the profile (used as a fallback source
      // of district in a few places).
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName || null,
          state: normalizedState,
          street_address: normalizedStreetAddress,
          city: normalizedCity,
          zip_code: normalizedZip,
          district: normalizedDistrict,
          matched_address: matchedAddress || null,
        },
      });

      if (metadataError) {
        console.error("Metadata update error:", metadataError);
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            full_name: fullName || null,
            email: email || null,
            role: existingRole || "citizen",
            district: normalizedDistrict,
            state: normalizedState,
            street_address: normalizedStreetAddress,
            city: normalizedCity,
            zip_code: normalizedZip,
          },
          { onConflict: "id" }
        );

      if (profileError) {
        console.error("Profile save error:", profileError);
        setError(`We couldn't save your district: ${profileError.message}`);
        setLoading(false);
        return;
      }

      setInfo(`District confirmed as ${normalizedDistrict}. Taking you to your dashboard…`);
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 900);
    } catch (err) {
      console.error("Unexpected save error:", err);
      setError("Something went wrong while saving your district.");
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border bg-white p-6 text-center text-gray-500 shadow">
        Loading…
      </div>
    );
  }

  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border bg-white p-6 shadow">
      <h1 className="mb-2 text-3xl font-bold">Confirm your district</h1>
      <p className="mb-6 text-gray-600">
        {fullName ? `Welcome, ${fullName}! ` : ""}One last step — confirm your congressional
        district from your address so we can show your local feed, surveys, and representatives.
      </p>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium">State</label>
        <select
          value={state}
          onChange={(e) =>
            handleAddressChange(() => {
              setState(e.target.value);
              setStreetAddress("");
              setCity("");
              setZipCode("");
            })
          }
          className="w-full rounded-lg border px-3 py-2"
        >
          <option value="">Select State</option>
          {STATE_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium">Street address</label>
        <input
          type="text"
          value={streetAddress}
          onChange={(e) => handleAddressChange(() => setStreetAddress(e.target.value))}
          className="w-full rounded-lg border px-3 py-2"
          placeholder={state ? "Enter your street address" : "Select state first"}
          disabled={!state}
        />
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium">City</label>
        <input
          type="text"
          value={city}
          onChange={(e) => handleAddressChange(() => setCity(e.target.value))}
          className="w-full rounded-lg border px-3 py-2"
          placeholder={state ? "Enter your city" : "Select state first"}
          disabled={!state}
        />
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium">ZIP code</label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={5}
          value={zipCode}
          onChange={(e) =>
            handleAddressChange(() => setZipCode(e.target.value.replace(/\D/g, "")))
          }
          className="w-full rounded-lg border px-3 py-2"
          placeholder={state ? "Enter your ZIP code" : "Select state first"}
          disabled={!state}
        />
        <p className="mt-2 text-xs text-gray-500">
          We’ll confirm your district from your street address, city, state, and ZIP code.
        </p>
      </div>

      {showDistrictConfirmation ? (
        <div className="mb-4 rounded-lg border bg-slate-50 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <label className="block text-sm font-medium">Confirm your district</label>
            <button
              type="button"
              onClick={handleResolveDistrict}
              disabled={resolvingDistrict}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60"
            >
              {resolvingDistrict ? "Resolving..." : "Confirm your District"}
            </button>
          </div>

          {districtOptions.length > 0 ? (
            <div className="mt-3">
              <select
                value={selectedDistrict}
                onChange={(e) => {
                  setSelectedDistrict(normalizeDistrictValue(e.target.value));
                  clearMessages();
                }}
                className="w-full rounded-lg border bg-white px-3 py-2"
              >
                <option value="">Select your district</option>
                {districtOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              {matchedAddress ? (
                <p className="mt-2 text-xs text-gray-500">Matched address: {matchedAddress}</p>
              ) : null}
            </div>
          ) : (
            <div className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Resolve your district to continue. We don’t enable accounts with an unknown district.
            </div>
          )}
        </div>
      ) : null}

      <label className="mb-4 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isVoterCertified}
          onChange={(e) => {
            setIsVoterCertified(e.target.checked);
            clearMessages();
          }}
          className="mt-0.5 h-4 w-4 rounded border-slate-300"
        />
        <span>
          I certify that I am at least 18 years of age and legally eligible to vote in my
          jurisdiction.{" "}
          <span className="text-slate-500">
            Providing false certification is a violation of Civix250 Terms of Service and may
            constitute a legal offense under applicable state and federal law.
          </span>
        </span>
      </label>

      <button
        onClick={handleSave}
        disabled={loading}
        className="w-full rounded-lg bg-black py-3 text-white disabled:opacity-60"
      >
        {loading ? "Saving..." : "Confirm district & continue"}
      </button>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {info && (
        <div className="mt-4 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-700">{info}</div>
      )}

      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 leading-5">
        🔒 <strong>Your data is safe with us.</strong> Your address is used solely to confirm your
        congressional district — it is never shared with campaigns, candidates, or third parties.
      </div>
    </div>
  );
}
