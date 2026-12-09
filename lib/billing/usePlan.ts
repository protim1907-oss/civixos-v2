"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { canUsePremium, hasPremium, isBillingEnabled } from "@/lib/billing/plans";

// Loads the signed-in user's plan for client-side feature-gating.
export function usePlan() {
  const [plan, setPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (mounted) {
          setPlan(null);
          setLoading(false);
        }
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("plan")
        .eq("id", user.id)
        .maybeSingle();

      if (mounted) {
        setPlan((data?.plan as string) ?? "free");
        setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    plan,
    loading,
    isPremium: hasPremium(plan),
    // true when the user may use premium features (enforcement off, or paid).
    allowed: canUsePremium(plan),
    billingEnabled: isBillingEnabled(),
  };
}
