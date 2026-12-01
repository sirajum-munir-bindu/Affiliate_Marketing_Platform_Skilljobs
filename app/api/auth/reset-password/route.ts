import { NextResponse } from "next/server";
import { ResetPasswordSchema } from "@/lib/validations";
import { DataService } from "@/lib/services/data-service";
import { clearRateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";

  const result = await DataService.verifyPasswordResetToken(token);
  if (!result.valid) {
    return NextResponse.json(
      { success: false, valid: false, message: result.reason },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    valid: true,
    email: result.user.email,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ResetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "সঠিক তথ্য প্রদান করুন";
      return NextResponse.json(
        { success: false, message: firstError, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;
    const { user } = await DataService.resetPasswordWithToken(token, password);

    // Clear any prior login rate-limit lockouts so the user can sign in immediately
    clearRateLimit("login", user.email, user.phone);

    return NextResponse.json({
      success: true,
      message: "পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "পাসওয়ার্ড রিসেট করা যায়নি।" },
      { status: 400 }
    );
  }
}
