import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { DataService } from "@/lib/services/data-service";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const session = await requireRole(["ADMIN"]);

    await DataService.cleanAllData(session.email);

    return NextResponse.json({
      success: true,
      message: "ডাটাবেজের সকল পরীক্ষামূলক ডাটা সফলভাবে মুছে ফেলা হয়েছে এবং রিসেট সম্পন্ন হয়েছে।",
      superAdmin: {
        email: session.email,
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
