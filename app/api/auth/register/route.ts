import { NextResponse } from "next/server";
import { RegisterSchema } from "@/lib/validations";
import { DataService } from "@/lib/services/data-service";
import { signToken } from "@/lib/auth/jwt";
import { AUTH_COOKIE_NAME } from "@/lib/auth/session";
import { sendAffiliatePendingEmail } from "@/lib/auth/affiliate-status-mail";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "সঠিক তথ্য প্রদান করুন";
      return NextResponse.json(
        { success: false, message: firstError, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const isAffiliate = parsed.data.role === "affiliate";
    let user: any;
    let marketer: any = null;

    if (isAffiliate) {
      const identityEvidence =
        parsed.data.identityType && parsed.data.identityNumber && parsed.data.identityFrontImage
          ? {
              type: parsed.data.identityType,
              number: parsed.data.identityNumber.trim(),
              info: parsed.data.identityInfo?.trim() || undefined,
              frontImage: parsed.data.identityFrontImage,
              backImage:
                parsed.data.identityType === "NATIONAL_ID" && parsed.data.identityBackImage
                  ? parsed.data.identityBackImage
                  : undefined,
            }
          : undefined;

      marketer = await DataService.createMarketer({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password,
        occupation: parsed.data.occupation || "ডিজিটাল মার্কেটার",
        channels: parsed.data.channels || "সোশ্যাল মিডিয়া",
        experience: parsed.data.experience || "নতুন/অভিজ্ঞ",
        whyJoin: parsed.data.whyJoin || "স্কিলজবস প্ল্যাটফর্মে অ্যাফিলিয়েট পার্টনারশিপ",
        identityEvidence,
        status: "PENDING",
      });
      user = await DataService.findUserById(marketer.userId);
    } else {
      user = await DataService.registerUser({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password,
      });
    }

    if (!user) throw new Error("ব্যবহারকারী তৈরি করা সম্ভব হয়নি।");

    if (isAffiliate) {
      await sendAffiliatePendingEmail({
        to: user.email,
        userName: user.name,
      });
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      marketerId: marketer?.id,
      referralCode: marketer?.referralCode,
    });

    const redirectUrl = isAffiliate ? "/affiliate/dashboard" : "/student/dashboard";

    const response = NextResponse.json({
      success: true,
      message: isAffiliate
        ? "অ্যাফিলিয়েট হিসেবে সফলভাবে অ্যাকাউন্ট তৈরি হয়েছে!"
        : "রেজিস্ট্রেশন সফল হয়েছে!",
      redirectUrl,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        referralCode: marketer?.referralCode,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}
