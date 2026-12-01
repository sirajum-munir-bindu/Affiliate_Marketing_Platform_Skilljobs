import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { mockDb } from "@/lib/db/mock-data";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await requireRole(["ADMIN"]);

    // Wipe all data in mockDb
    mockDb.reset();

    return NextResponse.json({
      success: true,
      message: "ডাটাবেজের সকল পরীক্ষামূলক ডাটা সফলভাবে মুছে ফেলা হয়েছে এবং রিসেট সম্পন্ন হয়েছে।",
      superAdmin: {
        email: "admin@skilljobs.com",
        role: "ADMIN",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "ডাটা ডিলিট ব্যর্থ হয়েছে।" },
      { status: 403 }
    );
  }
}
