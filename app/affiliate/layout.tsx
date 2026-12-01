import type { Metadata } from "next";
import { headers } from "next/headers";
import { AffiliateLayoutClient } from "@/components/affiliate/AffiliateLayoutClient";
import { AffiliateStatusGate } from "@/components/affiliate/AffiliateStatusGate";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { DataService } from "@/lib/services/data-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/icon.png?v=5", type: "image/png" },
      { url: "/favicon.ico?v=5", type: "image/x-icon" },
    ],
    shortcut: "/favicon.ico?v=5",
    apple: "/apple-touch-icon.png?v=5",
  },
};

export default async function AffiliateLayout({ children }: { children: React.ReactNode }) {
  const headersList = headers();
  const pathname = headersList.get("x-pathname") || "";

  // /affiliate/apply is a standalone public application form, do not wrap with dashboard sidebar
  if (pathname.includes("/affiliate/apply")) {
    return <>{children}</>;
  }

  const session = await getSession();
  if (!session) {
    redirect("/login?redirect=/affiliate/dashboard");
  }

  // Check if role is AFFILIATE or ADMIN
  if (session.role !== "AFFILIATE" && session.role !== "ADMIN") {
    redirect("/affiliate/apply");
  }

  const user = await DataService.findUserById(session.userId);
  let marketer = await DataService.getMarketerByUserId(session.userId);

  // Auto-provision preview marketer profile ONLY for ADMIN accounts
  if (!marketer && session.role === "ADMIN") {
    marketer = await DataService.createMarketer({
      name: session.name || "Admin Affiliate Preview",
      email: session.email,
      phone: "01700000000",
      status: "APPROVED",
    });
  }

  // For AFFILIATE users: block dashboard & show clean status-only UI unless APPROVED
  if (session.role !== "ADMIN") {
    if (user?.status === "SUSPENDED") {
      return (
        <AffiliateStatusGate
          status="SUSPENDED"
          fullName={session.name}
          email={session.email}
        />
      );
    }

    const application = await DataService.getAffiliateApplicationByUserId(session.userId);
    const effectiveStatus = marketer?.status || application?.status || "PENDING";

    if (effectiveStatus !== "APPROVED") {
      return (
        <AffiliateStatusGate
          status={
            effectiveStatus === "REJECTED"
              ? "REJECTED"
              : effectiveStatus === "SUSPENDED"
              ? "SUSPENDED"
              : "PENDING"
          }
          fullName={session.name}
          email={session.email}
          rejectionReason={marketer?.rejectionReason || application?.rejectionReason}
        />
      );
    }
  }

  const [payouts, commissions] = await Promise.all([
    DataService.getMarketerPayouts(marketer?.id || ""),
    DataService.getMarketerCommissions(marketer?.id || ""),
  ]);
  const pendingPayoutsCount = payouts.filter((p) => p.status === "REQUESTED").length;

  return (
    <AffiliateLayoutClient
      referralCode={marketer?.referralCode || session.referralCode}
      userName={session.name}
      userEmail={session.email}
      currentBalance={marketer?.currentBalance || 0}
      pendingPayoutsCount={pendingPayoutsCount}
      commissionsCount={commissions.length}
    >
      {children}
    </AffiliateLayoutClient>
  );
}
