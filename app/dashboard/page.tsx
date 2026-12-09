"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { UserActivityRow } from "@/lib/user-activity";
import Sidebar from "@/components/layout/Sidebar";
import IssueLifecycle from "@/components/issues/IssueLifecycle";
import {
  LogOut,
  Search,
  Filter,
  TrendingUp,
  AlertTriangle,
  FileText,
  BarChart3,
  MapPinned,
  Activity,
  MessageSquare,
  RefreshCw,
  ThumbsUp,
  MessageCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  HeartHandshake,
  Vote,
  MapPin,
  Share2,
  Copy,
  Check,
  Mail,
  Video,
} from "lucide-react";
import {
  loadPublishedPolicyPulseSurveys,
  PolicyPulseSurvey,
} from "@/lib/policy-pulse";

type Issue = {
  id: string;
  title: string;
  description: string;
  status: string | null;
  category: string | null;
  district: string | null;
  created_at: string | null;
  user_id: string;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  district: string | null;
};

type DiscussionRow = {
  id: string;
  title: string;
  topic: string | null;
  district: string | null;
  status: string;
};

type PostRow = {
  id: string;
  discussion_id: string;
  parent_post_id: string | null;
  author_id: string | null;
  content: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type FeedItem = {
  id: string;
  kind: "issue" | "post";
  title: string;
  description: string;
  status: string | null;
  category: string | null;
  district: string | null;
  created_at: string | null;
  href: string;
};

type MyCommentRow = {
  id: string;
  comment_text: string;
  story_title: string | null;
  created_at: string;
};

type MyUpvoteRow = {
  id: string;
  story_title: string | null;
  story_link: string | null;
  created_at: string;
};

type DistrictBriefing = {
  headline: string;
  summary: string;
  recommendedAction: string;
  actionHref: string;
  actionLabel: string;
  proofPoints: string[];
};

function getDistrictMappingFromEmail(email?: string | null) {
  const normalized = (email || "").trim().toLowerCase();

  if (normalized === "protim1907@gmail.com") {
    return {
      state: "Texas",
      district: "TX-35",
      district_id: "TX-35",
    };
  }

  return null;
}

function normalizeStatus(status?: string | null) {
  return (status || "").trim().toLowerCase();
}

function normalizeDistrict(value?: string | null) {
  return (value || "").trim().toLowerCase();
}

function formatDistrictLabel(value?: string | null) {
  const normalized = (value || "").trim().toUpperCase();

  switch (normalized) {
    case "TX-35":
      return "TX-35";
    default:
      return value || "No district assigned";
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [dashboardReady, setDashboardReady] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [issues, setIssues] = useState<Issue[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionRow[]>([]);
  const [policyPulseSurveys, setPolicyPulseSurveys] = useState<PolicyPulseSurvey[]>([]);
  const [userName, setUserName] = useState("Citizen");
  const [isGuest, setIsGuest] = useState(false);
  const [showGuestGate, setShowGuestGate] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [currentDistrict, setCurrentDistrict] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [referralCopied, setReferralCopied] = useState(false);

  const [myComments, setMyComments] = useState<MyCommentRow[]>([]);
  const [myUpvotes, setMyUpvotes] = useState<MyUpvoteRow[]>([]);
  const [myActivity, setMyActivity] = useState<UserActivityRow[]>([]);
  const [donorTier, setDonorTier] = useState<{
    hasDonated: boolean;
    total: number;
    tier: string;
    badgeClass: string;
    sustaining: boolean;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/my-donor-tier");
        if (!res.ok) return;
        const data = await res.json();
        if (mounted) setDonorTier(data);
      } catch {
        // non-fatal
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function loadMyActivity(userId: string) {
    const [commentsRes, upvotesRes, activityRes] = await Promise.all([
      supabase
        .from("news_comments")
        .select("id, comment_text, story_title, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(5),

      supabase
        .from("news_interactions")
        .select("id, story_title, story_link, created_at")
        .eq("user_id", userId)
        .eq("interaction_type", "upvote")
        .order("created_at", { ascending: false })
        .limit(5),

      supabase
        .from("user_activity")
        .select("id, type, title, detail, link, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

    if (commentsRes.error) {
      console.error("My comments load error:", commentsRes.error);
    }

    if (upvotesRes.error) {
      console.error("My upvotes load error:", upvotesRes.error);
    }

    // user_activity may not exist yet (migration not applied) — fail soft.
    if (activityRes.error) {
      console.error("My activity load error:", activityRes.error);
    }

    setMyComments((commentsRes.data as MyCommentRow[]) || []);
    setMyUpvotes((upvotesRes.data as MyUpvoteRow[]) || []);
    setMyActivity((activityRes.data as UserActivityRow[]) || []);
  }

  async function syncDistrictFromEmail() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const user = session?.user;
    if (!user?.email) return false;

    const mapped = getDistrictMappingFromEmail(user.email);
    if (!mapped) return false;

    const currentDistrictValue =
      user.user_metadata?.district_id || user.user_metadata?.district || "";

    const currentStateValue = user.user_metadata?.state || "";

    const needsUpdate =
      currentDistrictValue !== mapped.district_id ||
      currentStateValue !== mapped.state;

    if (!needsUpdate) return false;

    const { error } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        state: mapped.state,
        district: mapped.district,
        district_id: mapped.district_id,
      },
    });

    if (error) {
      console.error("Failed to sync district from email:", error);
      return false;
    }

    return true;
  }

  async function loadDashboard(mode: "initial" | "refresh" = "initial") {
    if (mode === "initial") {
      setLoading(true);
      setDashboardReady(false);
      setRedirecting(false);
    }

    if (mode === "refresh") {
      setRefreshing(true);
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const guestUser =
        typeof window !== "undefined" ? localStorage.getItem("guest_user") : null;

      if (!session?.user && !guestUser) {
        setRedirecting(true);
        setDashboardReady(true);
        router.replace("/login");
        return;
      }

      if (session?.user) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("guest_user");
        }

        await syncDistrictFromEmail();
      }

      if (!session?.user && guestUser) {
        setIsGuest(true);
        try {
          const parsedGuest = JSON.parse(guestUser);

          const guestName =
            parsedGuest?.name || parsedGuest?.full_name || "Guest Citizen";

          const guestDistrict =
            parsedGuest?.district ||
            parsedGuest?.district_name ||
            parsedGuest?.district_id ||
            "";

          setUserName(guestName);
          setCurrentDistrict(guestDistrict);
          setMyComments([]);
          setMyUpvotes([]);
          setMyActivity([]);

          if (!guestDistrict) {
            setIssues([]);
            setPosts([]);
            setDiscussions([]);
            setPolicyPulseSurveys([]);
            setDashboardReady(true);
            return;
          }

          const [issuesRes, discussionsRes, surveys] = await Promise.all([
            supabase
              .from("issues")
              .select(
                "id, title, description, status, category, district, created_at, user_id"
              )
              .eq("district", guestDistrict)
              .neq("status", "removed")
              .order("created_at", { ascending: false }),

            supabase
              .from("discussions")
              .select("id, title, topic, district, status")
              .eq("district", guestDistrict)
              .eq("status", "active"),

            loadPublishedPolicyPulseSurveys(supabase),
          ]);

          if (issuesRes.error) {
            console.error("Dashboard issue load error:", issuesRes.error);
          }
          if (discussionsRes.error) {
            console.error("Dashboard discussion load error:", discussionsRes.error);
          }

          const discussionRows = (discussionsRes.data || []) as DiscussionRow[];
          setDiscussions(discussionRows);
          setPolicyPulseSurveys(
            surveys.filter(
              (survey) =>
                normalizeDistrict(survey.district) === normalizeDistrict(guestDistrict)
            )
          );

          const discussionIds = discussionRows.map((d) => d.id);

          let postRows: PostRow[] = [];
          if (discussionIds.length > 0) {
            const { data: guestPosts, error: guestPostsError } = await supabase
              .from("posts")
              .select(
                "id, discussion_id, parent_post_id, author_id, content, status, created_at, updated_at"
              )
              .in("discussion_id", discussionIds)
              .eq("status", "active")
              .order("created_at", { ascending: false });

            if (guestPostsError) {
              console.error("Dashboard post load error:", guestPostsError);
            } else {
              postRows = (guestPosts as PostRow[]) || [];
            }
          }

          setIssues((issuesRes.data as Issue[]) || []);
          setPosts(postRows);
          setDashboardReady(true);
          return;
        } catch (error) {
          console.error("Guest parse error:", error);

          if (typeof window !== "undefined") {
            localStorage.removeItem("guest_user");
          }

          setRedirecting(true);
          setDashboardReady(true);
          router.replace("/login");
          return;
        }
      }

      const user = session!.user;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, district")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Profile load error:", profileError);
      }

      const typedProfile = profile as ProfileRow | null;

      if (typedProfile?.role === "admin") {
        setRedirecting(true);
        setDashboardReady(true);
        window.location.href = "/admin";
        return;
      }

      if (typedProfile?.role === "moderator") {
        setRedirecting(true);
        setDashboardReady(true);
        window.location.href = "/moderator";
        return;
      }

      const displayName =
        typedProfile?.full_name ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Citizen";

      setUserName(displayName);

      const resolvedDistrict =
        typedProfile?.district ||
        user.user_metadata?.district ||
        user.user_metadata?.district_name ||
        user.user_metadata?.district_id ||
        "";

      setCurrentDistrict(resolvedDistrict);
      setCurrentUserId(user.id);

      // Google/OAuth citizens arrive without an address, so they can reach the
      // dashboard with no district. Send them to finish district completion
      // (the callback handles the sign-in moment; this covers direct visits and
      // sessions that never completed it). Privileged roles are exempt.
      if ((typedProfile?.role ?? "citizen") === "citizen" && !resolvedDistrict) {
        setRedirecting(true);
        setDashboardReady(true);
        router.replace("/complete-registration");
        return;
      }

      await loadMyActivity(user.id);

      if (!resolvedDistrict) {
        setIssues([]);
        setPosts([]);
        setDiscussions([]);
        setPolicyPulseSurveys([]);
        setDashboardReady(true);
        return;
      }

      const [issuesRes, discussionsRes, surveys] = await Promise.all([
        supabase
          .from("issues")
          .select(
            "id, title, description, status, category, district, created_at, user_id"
          )
          .eq("district", resolvedDistrict)
          .neq("status", "removed")
          .order("created_at", { ascending: false }),

        supabase
          .from("discussions")
          .select("id, title, topic, district, status")
          .eq("district", resolvedDistrict)
          .eq("status", "active"),

        loadPublishedPolicyPulseSurveys(supabase),
      ]);

      if (issuesRes.error) {
        console.error("Dashboard issue load error:", issuesRes.error);
      }
      if (discussionsRes.error) {
        console.error("Dashboard discussion load error:", discussionsRes.error);
      }

      const discussionRows = (discussionsRes.data || []) as DiscussionRow[];
      setDiscussions(discussionRows);
      setPolicyPulseSurveys(
        surveys.filter(
          (survey) =>
            normalizeDistrict(survey.district) === normalizeDistrict(resolvedDistrict)
        )
      );

      const discussionIds = discussionRows.map((d) => d.id);

      let postRows: PostRow[] = [];
      if (discussionIds.length > 0) {
        const { data: districtPosts, error: postsError } = await supabase
          .from("posts")
          .select(
            "id, discussion_id, parent_post_id, author_id, content, status, created_at, updated_at"
          )
          .in("discussion_id", discussionIds)
          .eq("status", "active")
          .order("created_at", { ascending: false });

        if (postsError) {
          console.error("Dashboard post load error:", postsError);
        } else {
          postRows = (districtPosts as PostRow[]) || [];
        }
      }

      setIssues((issuesRes.data as Issue[]) || []);
      setPosts(postRows);
      setDashboardReady(true);
    } catch (err) {
      console.error("Dashboard load error:", err);
      setRedirecting(true);
      setDashboardReady(true);
      router.replace("/login");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboard("initial");

    const channel = supabase
      .channel("dashboard-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issues" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "discussions" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "news_comments" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "news_interactions" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "policy_pulse_surveys" },
        async () => {
          await loadDashboard("refresh");
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      if (typeof window !== "undefined") {
        localStorage.removeItem("guest_user");
      }

      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  const referralLink = useMemo(() => {
    if (!currentUserId) return "";
    const districtSlug = currentDistrict
      ? currentDistrict.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")
      : "";
    const path = districtSlug ? `/representatives/${districtSlug}` : "/signup";
    return `https://civix250.ai${path}?ref=${currentUserId}`;
  }, [currentUserId, currentDistrict]);

  const referralShareText = `I just joined Civix250 to message my representatives and weigh in on local issues in ${formatDistrictLabel(
    currentDistrict
  )}. Check your own district and make your voice count:`;

  const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    referralShareText
  )}&url=${encodeURIComponent(referralLink)}`;

  async function handleCopyReferralLink() {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setReferralCopied(true);
      setTimeout(() => setReferralCopied(false), 2000);
    } catch (error) {
      console.error("Copy referral link error:", error);
    }
  }

  const discussionMap = useMemo(() => {
    const map = new Map<string, DiscussionRow>();
    discussions.forEach((discussion) => {
      map.set(discussion.id, discussion);
    });
    return map;
  }, [discussions]);

  const feedItems = useMemo<FeedItem[]>(() => {
    const issueItems: FeedItem[] = issues
      .filter((issue) => normalizeStatus(issue.status) !== "removed")
      .map((issue) => ({
        id: issue.id,
        kind: "issue",
        title: issue.title,
        description: issue.description,
        status: issue.status,
        category: issue.category || "Infrastructure",
        district: issue.district,
        created_at: issue.created_at,
        href: `/issues/${issue.id}`,
      }));

    const postItems: FeedItem[] = posts
      .filter((post) => normalizeStatus(post.status) === "active")
      .map((post) => {
        const discussion = discussionMap.get(post.discussion_id);
        const rawContent = post.content || "";
        const parts = rawContent.split("\n\n");
        const extractedTitle =
          parts[0]?.trim() || discussion?.title || "Discussion Post";
        const extractedDescription =
          parts.slice(1).join("\n\n").trim() || rawContent;

        return {
          id: post.id,
          kind: "post",
          title: discussion?.title || extractedTitle,
          description: extractedDescription,
          status: post.status,
          category: discussion?.topic || "Community Discussion",
          district: discussion?.district || currentDistrict,
          created_at: post.created_at,
          href: "/feed",
        };
      });

    return [...issueItems, ...postItems];
  }, [issues, posts, discussionMap, currentDistrict]);

  const filteredFeed = useMemo(() => {
    let result = [...feedItems];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== "all") {
      result = result.filter(
        (item) => normalizeStatus(item.status) === statusFilter
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((item) => {
        const normalizedCategory = (item.category || "").toLowerCase();

        if (categoryFilter === "community discussion") {
          return item.kind === "post" || normalizedCategory === categoryFilter;
        }

        return normalizedCategory === categoryFilter;
      });
    }

    if (sortBy === "oldest") {
      result.sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return aTime - bTime;
      });
    } else {
      result.sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });
    }

    return result;
  }, [feedItems, search, statusFilter, categoryFilter, sortBy]);

  const openCount = issues.filter(
    (i) =>
      normalizeStatus(i.status) === "open" ||
      normalizeStatus(i.status) === "active" ||
      normalizeStatus(i.status) === "approved"
  ).length;

  const underReviewCount = issues.filter(
    (i) => normalizeStatus(i.status) === "under_review"
  ).length;

  const totalCount =
    issues.length +
    posts.filter((p) => normalizeStatus(p.status) === "active").length;

  function formatStatus(status: string | null) {
    if (!status) return "Open";
    if (status === "under_review") return "Under Review";
    if (status === "resolved") return "Resolved";
    if (status === "escalated") return "Escalated";
    if (status === "active") return "Active";
    if (status === "approved") return "Approved";
    if (status === "removed") return "Removed";
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  function formatDate(dateString: string | null) {
    if (!dateString) return "Recently";
    return new Date(dateString).toLocaleDateString();
  }

  function formatActivityDate(dateString: string) {
    return new Date(dateString).toLocaleDateString();
  }

  function activityLabel(a: UserActivityRow): string {
    switch (a.type) {
      case "rep_email":
        return `Emailed ${a.title || "a representative"}`;
      case "survey_response":
        return `Responded to survey: ${a.title || "a survey"}`;
      case "post_created":
        return `Created a post: ${a.title || "Untitled"}`;
      case "issue_upvote":
        return `Upvoted issue: ${a.title || "an issue"}`;
      case "meeting_request":
        return `Requested a meeting with ${a.title || "a representative"}`;
      default:
        return a.title || "Activity";
    }
  }

  function activityIcon(type: UserActivityRow["type"]) {
    switch (type) {
      case "rep_email":
        return Mail;
      case "survey_response":
        return Vote;
      case "post_created":
        return FileText;
      case "issue_upvote":
        return ThumbsUp;
      case "meeting_request":
        return Video;
      default:
        return Activity;
    }
  }

  function getTopValue(values: string[]) {
    if (!values.length) return "N/A";

    const counts: Record<string, number> = {};
    values.forEach((value) => {
      counts[value] = (counts[value] || 0) + 1;
    });

    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  const topIssueCategory = useMemo(() => {
    const categories = feedItems
      .map((i) => i.category || "General")
      .filter(Boolean);
    return getTopValue(categories);
  }, [feedItems]);

  const mostActiveDistrict = useMemo(() => {
    const districts = feedItems
      .map((i) => i.district || currentDistrict || "")
      .filter(Boolean);
    return getTopValue(districts);
  }, [feedItems, currentDistrict]);

  const riskTrend = useMemo(() => {
    if (!issues.length) return 0;

    const risky = issues.filter((issue) => {
      const status = normalizeStatus(issue.status);
      return status === "under_review" || status === "escalated";
    }).length;

    return Math.round((risky / issues.length) * 100);
  }, [issues]);

  const districtFeed = useMemo(() => {
    return feedItems.filter(
      (item) =>
        normalizeDistrict(item.district) === normalizeDistrict(currentDistrict)
    );
  }, [feedItems, currentDistrict]);

  const trendingIssues = useMemo(() => {
    const titleCounts: Record<string, number> = {};

    districtFeed.forEach((item) => {
      const normalized = item.title?.trim() || "Untitled";
      titleCounts[normalized] = (titleCounts[normalized] || 0) + 1;
    });

    return Object.entries(titleCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [districtFeed]);

  const latestPolicyPulseSurvey = useMemo(() => {
    return policyPulseSurveys[0] || null;
  }, [policyPulseSurveys]);

  const districtBriefing = useMemo<DistrictBriefing>(() => {
    const districtLabel = formatDistrictLabel(currentDistrict);
    const topTrendTitle = trendingIssues[0]?.[0] || "";
    const topTrendMentions = trendingIssues[0]?.[1] || 0;
    const activeFeedCount = districtFeed.length;
    const activeSurveyVotes = latestPolicyPulseSurvey
      ? Object.values(latestPolicyPulseSurvey.votes).reduce((sum, count) => sum + count, 0)
      : 0;

    const proofPoints = [
      `${activeFeedCount} district item${activeFeedCount === 1 ? "" : "s"} in view`,
      `${underReviewCount} under review`,
      latestPolicyPulseSurvey
        ? `${activeSurveyVotes} survey vote${activeSurveyVotes === 1 ? "" : "s"}`
        : "No active survey",
    ];

    if (latestPolicyPulseSurvey && activeSurveyVotes === 0) {
      return {
        headline: `${latestPolicyPulseSurvey.title} is waiting for first signal`,
        summary: `A live survey is open for ${districtLabel}. Be one of the first people to shape the outcome before the issue gets stale.`,
        recommendedAction: "Submit your support level, concern, and recommendation.",
        actionHref: `/policy-pulse?survey=${encodeURIComponent(latestPolicyPulseSurvey.id)}`,
        actionLabel: "Take survey",
        proofPoints,
      };
    }

    if (underReviewCount > 0) {
      return {
        headline: `${districtLabel} has ${underReviewCount} item${
          underReviewCount === 1 ? "" : "s"
        } under review`,
        summary: topTrendTitle
          ? `${topTrendTitle} is the clearest signal to inspect right now. Your comment can help clarify what residents need from officials.`
          : "There are active review signals in your district. Adding context now can help moderators and officials prioritize the right next step.",
        recommendedAction: "Review the district feed and add context where it matters.",
        actionHref: topTrendTitle ? `/feed?issue=${encodeURIComponent(topTrendTitle)}` : "/feed",
        actionLabel: "Review feed",
        proofPoints,
      };
    }

    if (topTrendTitle) {
      return {
        headline: `${topTrendTitle} is gaining attention`,
        summary: `${topTrendMentions} mention${
          topTrendMentions === 1 ? "" : "s"
        } make this the strongest district signal today. A quick vote or comment helps separate noise from real priority.`,
        recommendedAction: "Add your perspective while the issue is still moving.",
        actionHref: `/feed?issue=${encodeURIComponent(topTrendTitle)}`,
        actionLabel: "Join discussion",
        proofPoints,
      };
    }

    if (latestPolicyPulseSurvey) {
      return {
        headline: "Your district has a live survey",
        summary: `${latestPolicyPulseSurvey.title} has ${activeSurveyVotes} vote${
          activeSurveyVotes === 1 ? "" : "s"
        }. Add your response to make the snapshot more representative.`,
        recommendedAction: "Contribute to the live survey.",
        actionHref: `/policy-pulse?survey=${encodeURIComponent(latestPolicyPulseSurvey.id)}`,
        actionLabel: "Open survey",
        proofPoints,
      };
    }

    return {
      headline: `Help ${districtLabel} find its next priority`,
      summary:
        "There is not enough activity yet to identify a strong trend. Creating or supporting the first useful post gives the district a signal to organize around.",
      recommendedAction: "Start with a concrete local issue residents can respond to.",
      actionHref: "/create-post",
      actionLabel: "Create post",
      proofPoints,
    };
  }, [
    currentDistrict,
    districtFeed,
    latestPolicyPulseSurvey,
    trendingIssues,
    underReviewCount,
  ]);

  if (redirecting || loading || !dashboardReady) {
    return (
      <main className="min-h-screen bg-slate-100">
        <div className="flex min-h-screen items-center justify-center">
          <div className="rounded-3xl border border-slate-200 bg-white px-8 py-10 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">
              {redirecting ? "Redirecting..." : "Loading dashboard..."}
            </h2>
            <p className="mt-2 text-slate-500">
              {redirecting
                ? "Sending you to the right page."
                : "Preparing your district view."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <Sidebar />

        <div className="flex min-w-0 flex-1">
          <div className="w-full p-4 md:p-6 xl:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

              {isGuest && (
                <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      You&apos;re previewing {currentDistrict || "your district"} as a guest
                    </p>
                    <p className="mt-0.5 text-sm text-amber-700">
                      You can browse issues, discussions, and official updates — but posting, voting, and commenting require a free account.
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <a
                      href="/signup"
                      className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
                    >
                      Create free account
                    </a>
                    <a
                      href="/login"
                      className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
                    >
                      Log in
                    </a>
                  </div>
                </div>
              )}

              <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 px-6 py-6 md:px-8">
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-100/80">
                        Citizen Dashboard
                      </p>
                      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
                        Welcome back, {userName}
                      </h1>
                      <p className="mt-3 max-w-3xl text-sm leading-6 text-blue-100/80 md:text-base">
                        Explore district activity, community issues, and civic
                        progress updates in {formatDistrictLabel(currentDistrict)}.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white backdrop-blur">
                        <span className="font-semibold">Current district:</span>{" "}
                        {formatDistrictLabel(currentDistrict)}
                      </div>

                      <button
                        onClick={() => loadDashboard("refresh")}
                        disabled={refreshing}
                        className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                        />
                        Refresh
                      </button>

                      <button
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <LogOut className="h-4 w-4" />
                        {loggingOut ? "Logging out..." : "Logout"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3 md:p-6">
                  <div className="rounded-3xl bg-gradient-to-br from-green-500 to-emerald-400 p-5 text-white shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white/85">
                        Active Posts
                      </p>
                      <AlertTriangle className="h-5 w-5 text-white/85" />
                    </div>
                    <p className="mt-4 text-3xl font-bold">{openCount}</p>
                  </div>

                  <div className="rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 p-5 text-white shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white/85">
                        Under Review
                      </p>
                      <Activity className="h-5 w-5 text-white/85" />
                    </div>
                    <p className="mt-4 text-3xl font-bold">{underReviewCount}</p>
                  </div>

                  <div className="rounded-3xl bg-gradient-to-br from-amber-400 to-orange-400 p-5 text-white shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white/85">
                        Total Posts
                      </p>
                      <FileText className="h-5 w-5 text-white/85" />
                    </div>
                    <p className="mt-4 text-3xl font-bold">{totalCount}</p>
                  </div>
                </div>
              </section>

              <section className="overflow-hidden rounded-[28px] border border-blue-200 bg-white shadow-sm">
                <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-6 md:p-7">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                        <Sparkles className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-blue-700">
                          Your District Briefing
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                          {districtBriefing.headline}
                        </h2>
                        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 md:text-base">
                          {districtBriefing.summary}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                      {isGuest ? (
                        <button
                          onClick={() => setShowGuestGate(true)}
                          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                        >
                          {districtBriefing.actionLabel}
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      ) : (
                      <Link
                        href={districtBriefing.actionHref}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                      >
                        {districtBriefing.actionLabel}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      )}

                      <Link
                        href="/policy-pulse"
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Survey
                      </Link>
                    </div>
                  </div>

                  <div className="border-t border-blue-100 bg-slate-950 p-6 text-white lg:border-l lg:border-t-0 md:p-7">
                    <p className="text-sm font-semibold text-blue-200">
                      Recommended Action
                    </p>
                    <p className="mt-3 text-xl font-bold leading-8">
                      {districtBriefing.recommendedAction}
                    </p>

                    <div className="mt-6 space-y-3">
                      {districtBriefing.proofPoints.map((point) => (
                        <div
                          key={point}
                          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100"
                        >
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Personalized engagement</p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">
                      My Activity
                    </h2>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
                    <div className="mb-4 flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-slate-900">
                        My Comments
                      </h3>
                    </div>

                    {myComments.length === 0 ? (
                      <p className="text-sm text-slate-500">No comments yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {myComments.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <p className="text-sm font-semibold text-slate-800">
                              {c.story_title || "Untitled Story"}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                              {c.comment_text}
                            </p>
                            <p className="mt-2 text-xs text-slate-400">
                              {formatActivityDate(c.created_at)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
                    <div className="mb-4 flex items-center gap-2">
                      <ThumbsUp className="h-5 w-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-slate-900">
                        My Upvotes
                      </h3>
                    </div>

                    {myUpvotes.length === 0 ? (
                      <p className="text-sm text-slate-500">No upvotes yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {myUpvotes.map((u) => (
                          <a
                            key={u.id}
                            href={u.story_link || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="block rounded-xl border border-slate-200 bg-white p-3 transition hover:bg-slate-100"
                          >
                            <p className="text-sm font-semibold text-slate-800">
                              {u.story_title || "Untitled Story"}
                            </p>
                            <p className="mt-2 text-xs text-slate-400">
                              {formatActivityDate(u.created_at)}
                            </p>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
                  <div className="mb-4 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-slate-900">
                      Recent Interactions
                    </h3>
                  </div>

                  {myActivity.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No interactions yet. Email a representative, respond to a
                      survey, or upvote an issue and it will show up here.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {myActivity.map((a) => {
                        const Icon = activityIcon(a.type);
                        const body = (
                          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:bg-slate-100">
                            <span className="mt-0.5 rounded-lg bg-blue-50 p-1.5 text-blue-600">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-800">
                                {activityLabel(a)}
                              </p>
                              {a.detail ? (
                                <p className="mt-0.5 truncate text-sm text-slate-600">
                                  {a.detail}
                                </p>
                              ) : null}
                              <p className="mt-1 text-xs text-slate-400">
                                {formatActivityDate(a.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                        return a.link ? (
                          <Link key={a.id} href={a.link} className="block">
                            {body}
                          </Link>
                        ) : (
                          <div key={a.id}>{body}</div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm md:p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/feed"
                    className="rounded-2xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 active:scale-[0.98]"
                  >
                    All Posts
                  </Link>

                  <Link
                    href="/feed?tab=community"
                    className="rounded-2xl bg-yellow-400 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-yellow-500 active:scale-[0.98]"
                  >
                    Community Issues
                  </Link>

                  <Link
                    href="/trending-posts"
                    className="rounded-2xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 active:scale-[0.98]"
                  >
                    Trending Posts
                  </Link>
                </div>
              </section>

              <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 pl-8 shadow-sm before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-emerald-500">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <HeartHandshake className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-emerald-700">
                        Support Civix250
                      </p>
                      <h2 className="mt-1 text-xl font-bold text-slate-900">
                        Help keep civic tools free and independent.
                      </h2>
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                        Platform donations support transparency tools, district data, and resident engagement workflows.
                      </p>

                      {donorTier?.hasDonated ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            Your supporter tier:
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${donorTier.badgeClass}`}
                            title={`Lifetime giving: $${donorTier.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                          >
                            {donorTier.tier}
                          </span>
                          {donorTier.sustaining && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                              ★ Sustaining Member
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            ${donorTier.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} given
                          </span>
                        </div>
                      ) : donorTier ? (
                        <p className="mt-3 text-xs font-medium text-slate-500">
                          Make your first donation to unlock the{" "}
                          <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            Citizen
                          </span>{" "}
                          supporter tier.
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href="/donate"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                  >
                    Donate
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </section>

              <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 pl-8 shadow-sm before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-blue-500">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                      <Vote className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-blue-700">
                        Make Sure You Can Vote
                      </p>
                      <h2 className="mt-1 text-xl font-bold text-slate-900">
                        Check your registration and find your polling place.
                      </h2>
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                        Confirm you&apos;re registered and know where to vote — covers all 50 states.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href="https://www.vote.org/am-i-registered-to-vote/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:scale-[0.98]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Check Registration
                    </a>
                    <a
                      href="https://www.vote.org/polling-place-locator/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                    >
                      <MapPin className="h-4 w-4" />
                      Find Polling Place
                    </a>
                  </div>
                </div>
              </section>

              {currentUserId && !isGuest ? (
                <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 pl-8 shadow-sm before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-indigo-500">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                        <Share2 className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-indigo-700">
                          Invite Your Neighbors
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-slate-900">
                          Bring more voices from {formatDistrictLabel(currentDistrict)} to Civix250.
                        </h2>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                          Share your personal link — anyone who joins through it helps grow your
                          district&apos;s voice.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleCopyReferralLink}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:scale-[0.98]"
                      >
                        {referralCopied ? (
                          <>
                            <Check className="h-4 w-4 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            Copy Link
                          </>
                        )}
                      </button>
                      <a
                        href={twitterShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                      >
                        <Share2 className="h-4 w-4" />
                        Share on X
                      </a>
                    </div>
                  </div>
                </section>
              ) : null}

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="space-y-6 xl:col-span-8">
                  <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <p className="text-sm text-slate-500">District Insights</p>
                        <h2 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
                          Insights for {formatDistrictLabel(currentDistrict)}
                        </h2>
                        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 md:text-base">
                          Real-time signals based on issue activity, category
                          patterns, and risk indicators in this district.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                        <div className="flex items-center gap-2 text-slate-500">
                          <BarChart3 className="h-4 w-4" />
                          <p className="text-sm">Top Issue Category</p>
                        </div>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {topIssueCategory}
                        </p>
                      </div>

                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                        <div className="flex items-center gap-2 text-slate-500">
                          <MapPinned className="h-4 w-4" />
                          <p className="text-sm">Most Active District</p>
                        </div>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {formatDistrictLabel(mostActiveDistrict)}
                        </p>
                      </div>

                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                        <div className="flex items-center gap-2 text-slate-500">
                          <TrendingUp className="h-4 w-4" />
                          <p className="text-sm">Risk Trend</p>
                        </div>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {riskTrend}%
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          Based on issues marked under review or escalated
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
                      <div>
                        <p className="text-sm text-slate-500">Trending Issues</p>
                        <h3 className="mt-1 text-xl font-bold text-slate-900 md:text-2xl">
                          What’s trending in {formatDistrictLabel(currentDistrict)}
                        </h3>
                      </div>

                      <div className="mt-5 space-y-3">
                        {trendingIssues.length === 0 ? (
                          <p className="text-slate-500">
                            No trending issues yet for this district.
                          </p>
                        ) : (
                          trendingIssues.map(([title, count], index) => (
                            <Link
                              key={title}
                              href={`/feed?issue=${encodeURIComponent(title)}`}
                              className="block"
                            >
                              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-4 transition hover:border-slate-300 hover:bg-slate-50">
                                <div className="flex items-center gap-4">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-600">
                                    {index + 1}
                                  </div>
                                  <div>
                                    <p className="text-base font-semibold text-slate-900">
                                      {title}
                                    </p>
                                    <p className="text-sm text-slate-500">
                                      Recurring item in {formatDistrictLabel(currentDistrict)}
                                    </p>
                                  </div>
                                </div>

                                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                                  {count} mention{count > 1 ? "s" : ""}
                                </span>
                              </div>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <p className="text-base text-slate-600 md:text-lg">
                        {loading
                          ? "Loading posts..."
                          : `${filteredFeed.length} posts found`}
                      </p>

                      <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-500 md:text-base">
                          Sort by:
                        </span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none"
                        >
                          <option value="newest">Newest</option>
                          <option value="oldest">Oldest</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-6">
                      {loading ? (
                        <div className="rounded-3xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
                          <h3 className="text-3xl font-bold text-slate-900">
                            Loading...
                          </h3>
                          <p className="mt-4 text-lg text-slate-500">
                            Fetching your district feed.
                          </p>
                        </div>
                      ) : filteredFeed.length === 0 ? (
                        <div className="rounded-3xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
                          <h3 className="text-3xl font-bold text-slate-900">
                            No posts found
                          </h3>
                          <p className="mt-4 text-lg text-slate-500">
                            Try changing filters or create the first post for this
                            district.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {filteredFeed.map((item) => (
                            <Link
                              key={`${item.kind}-${item.id}`}
                              href={item.href}
                              className="block"
                            >
                              <div className="rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-slate-300 hover:bg-slate-50">
                                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                                  <div>
                                    <div className="mb-3 flex flex-wrap items-center gap-2">
                                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                                        {item.kind === "post" ? "Post" : "Issue"}
                                      </span>
                                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                        {item.category || "General"}
                                      </span>
                                      {item.kind === "post" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                                          <MessageSquare className="h-3 w-3" />
                                          Community Discussion
                                        </span>
                                      ) : null}
                                    </div>

                                    <h3 className="text-xl font-bold text-slate-900 md:text-2xl">
                                      {item.title}
                                    </h3>
                                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
                                      {item.description}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap gap-2">
                                    <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                                      {formatStatus(item.status)}
                                    </span>
                                  </div>
                                </div>

                                <div className="mt-4 text-sm text-slate-500">
                                  Created on {formatDate(item.created_at)}
                                </div>

                                {item.kind === "issue" && (
                                  <div className="mt-5">
                                    <IssueLifecycle status={item.status} compact />
                                  </div>
                                )}
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <aside className="xl:col-span-4">
                  <div className="sticky top-6 space-y-6">
                    <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex items-center gap-2">
                        <Search className="h-5 w-5 text-slate-400" />
                        <h2 className="text-xl font-semibold text-slate-900">
                          Search
                        </h2>
                      </div>

                      <input
                        type="text"
                        placeholder="Search posts..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="mt-4 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-slate-400"
                      />
                    </section>

                    <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex items-center gap-2">
                        <Filter className="h-5 w-5 text-slate-400" />
                        <h3 className="text-xl font-semibold text-slate-900">
                          Filters
                        </h3>
                      </div>

                      <div className="mt-6">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                          Status
                        </h4>
                        <div className="mt-4 space-y-4 text-slate-700">
                          {[
                            ["all", "All"],
                            ["open", "Open"],
                            ["under_review", "Under Review"],
                            ["resolved", "Resolved"],
                            ["escalated", "Escalated"],
                            ["active", "Active"],
                          ].map(([value, label]) => (
                            <label key={value} className="flex items-center gap-3">
                              <input
                                type="radio"
                                name="status"
                                checked={statusFilter === value}
                                onChange={() => setStatusFilter(value)}
                                className="h-4 w-4"
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="mt-8">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                          Category
                        </h4>
                        <div className="mt-4 space-y-4 text-slate-700">
                          {[
                            ["all", "All"],
                            ["infrastructure", "Infrastructure"],
                            ["safety", "Safety"],
                            ["transportation", "Transportation"],
                            ["environment", "Environment"],
                            ["drainage and flooding", "Drainage and flooding"],
                            ["general civic discussion", "General civic discussion"],
                            ["community discussion", "Community discussion"],
                          ].map(([value, label]) => (
                            <label key={value} className="flex items-center gap-3">
                              <input
                                type="radio"
                                name="category"
                                checked={categoryFilter === value}
                                onChange={() => setCategoryFilter(value)}
                                className="h-4 w-4"
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </aside>
              </section>
            </div>
          </div>
        </div>
      </div>

      {showGuestGate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
            <h2 className="text-2xl font-bold text-slate-900">Join the conversation</h2>
            <p className="mt-2 text-slate-500">
              You&apos;re viewing as a guest. Create a free account to post issues, vote, comment, and engage with your district representatives.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {[
                "Post and track local issues",
                "Vote on community priorities",
                "Comment on district discussions",
                "Get official responses to your concerns",
                "Participate in surveys",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3">
              <a
                href="/signup"
                className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                Create free account
              </a>
              <a
                href="/login"
                className="w-full rounded-2xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Log in to existing account
              </a>
              <button
                onClick={() => setShowGuestGate(false)}
                className="text-sm text-slate-400 hover:text-slate-600 transition"
              >
                Continue browsing as guest
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
