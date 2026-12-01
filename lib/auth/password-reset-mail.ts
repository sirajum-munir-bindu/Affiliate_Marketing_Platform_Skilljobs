import { hasConfiguredMailProvider, sendMail } from "./mailer";

export { hasConfiguredMailProvider };

interface SendResetEmailParams {
  to: string;
  userName: string;
  resetUrl: string;
}

function buildResetEmailHtml({ userName, resetUrl }: { userName: string; resetUrl: string }): string {
  return `
  <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #0f172a;">
    <div style="background: #ffffff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
      <h2 style="margin: 0 0 12px; color: #172033; font-size: 20px;">পাসওয়ার্ড রিসেট অনুরোধ</h2>
      <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #334155;">
        প্রিয় ${userName || "ব্যবহারকারী"},<br/>
        আপনার Skilljobs অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার জন্য একটি অনুরোধ করা হয়েছে। নিচের বাটনে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন:
      </p>
      <div style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #E53945; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 24px; border-radius: 10px; font-size: 14px;">
          নতুন পাসওয়ার্ড সেট করুন
        </a>
      </div>
      <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.6;">
        এই লিংকটি ৩০ মিনিটের জন্য কার্যকর থাকবে এবং শুধুমাত্র একবার ব্যবহার করা যাবে। আপনি যদি এই অনুরোধ না করে থাকেন, তাহলে এই ইমেইলটি উপেক্ষা করুন।
      </p>
      <p style="margin: 12px 0 0; font-size: 11px; color: #94a3b8; word-break: break-all;">
        লিংক কাজ না করলে ব্রাউজারে পেস্ট করুন: ${resetUrl}
      </p>
    </div>
  </div>`;
}

export async function sendPasswordResetEmail(
  params: SendResetEmailParams
): Promise<{ sentViaEmail: boolean }> {
  return sendMail({
    to: params.to,
    toName: params.userName,
    subject: "Skilljobs পাসওয়ার্ড রিসেট লিংক",
    html: buildResetEmailHtml(params),
    text: `পাসওয়ার্ড রিসেট করতে এই লিংকে যান (৩০ মিনিট কার্যকর): ${params.resetUrl}`,
  });
}
