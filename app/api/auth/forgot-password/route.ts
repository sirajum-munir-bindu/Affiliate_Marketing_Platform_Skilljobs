import { NextResponse } from "next/server";
import { ForgotPasswordSchema } from "@/lib/validations";
import { DataService } from "@/lib/services/data-service";
import { sendPasswordResetEmail } from "@/lib/auth/password-reset-mail";
import { checkRateLimit, recordFailedAttempt } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ForgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "সঠিক ইমেইল বা ফোন নম্বর দিন";
      return NextResponse.json(
        { success: false, message: firstError, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { identifier } = parsed.data;
    const rate = checkRateLimit("forgot-password", identifier, 5, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `অতিরিক্ত অনুরোধের কারণে সাময়িকভাবে স্থগিত করা হয়েছে। অনুগ্রহ করে ${rate.remainingSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429 }
      );
    }

    recordFailedAttempt("forgot-password", identifier, 5, 5 * 60 * 1000);

    const result = await DataService.createPasswordResetToken(identifier);

    // Return a generic message if no user exists to prevent account enumeration
    if (!result) {
      return NextResponse.json({
        success: true,
        message: "যদি এই ইমেইল বা ফোন নম্বরে কোনো অ্যাকাউন্ট থাকে, তবে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।",
      });
    }

    const parsedUrl = new URL(req.url);
    const origin =
      parsedUrl.origin && parsedUrl.origin !== "null"
        ? parsedUrl.origin
        : process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "http://localhost:3000";
    const resetUrl = `${origin}/reset-password?token=${result.rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      to: result.user.email,
      userName: result.user.name,
      resetUrl,
    });

    if (mailResult.sentViaEmail) {
      return NextResponse.json({
        success: true,
        message: `আপনার ইমেইল (${result.user.email}) এ পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স বা স্প্যাম ফোল্ডার দেখুন।`,
      });
    }

    // No live email provider configured in environment: return local preview link so reset works end-to-end
    return NextResponse.json({
      success: true,
      message: "পাসওয়ার্ড রিসেট লিংক তৈরি হয়েছে। নিচের লিংকে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন।",
      previewResetUrl: `/reset-password?token=${result.rawToken}`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "পাসওয়ার্ড রিসেট অনুরোধ ব্যর্থ হয়েছে।" },
      { status: 400 }
    );
  }
}
