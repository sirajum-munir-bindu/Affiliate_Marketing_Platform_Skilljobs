import { sendMail } from "./mailer";

export const HOTLINE_NUMBER = "+880 1847-334785";

function wrapEmailLayout(title: string, badge: string, badgeBg: string, bodyHtml: string): string {
  return `
  <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #0f172a;">
    <div style="background: #ffffff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
      <div style="display: inline-block; background: ${badgeBg}; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: bold; margin-bottom: 14px;">
        ${badge}
      </div>
      <h2 style="margin: 0 0 12px; color: #172033; font-size: 20px;">${title}</h2>
      ${bodyHtml}
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 22px 0 14px;" />
      <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.6;">
        সহায়তার জন্য আমাদের হটলাইনে কল করুন: <strong style="color: #172033;">${HOTLINE_NUMBER}</strong><br/>
        Skilljobs Affiliate Platform
      </p>
    </div>
  </div>`;
}

export async function sendAffiliatePendingEmail(params: {
  to: string;
  userName: string;
}): Promise<{ sentViaEmail: boolean }> {
  const subject = "Skilljobs অ্যাফিলিয়েট আবেদন গৃহীত হয়েছে (Status: Pending)";
  const html = wrapEmailLayout(
    "আপনার অ্যাফিলিয়েট আবেদন পর্যালোচনাধীন (Pending)",
    "Status: PENDING REVIEW",
    "#FEF3C7; color: #92400E",
    `<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.7; color: #334155;">
      প্রিয় ${params.userName},<br/>
      Skilljobs অ্যাফিলিয়েট প্রোগ্রামে আবেদন করার জন্য ধন্যবাদ। আপনার আবেদন এবং প্রদত্ত তথ্য/ডকুমেন্ট বর্তমানে <strong>Pending (অ্যাডমিন পর্যালোচনাধীন)</strong> অবস্থায় রয়েছে।
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #475569;">
      আমাদের অ্যাডমিন টিম আপনার আবেদন যাচাই করে অনুমোদন দেওয়ার পর আপনি একটি কনফার্মেশন ইমেইল পাবেন এবং আপনার বর্তমান ইমেইল ও পাসওয়ার্ড দিয়েই মার্কেটার ড্যাশবোর্ডে লগইন করতে পারবেন।
    </p>`
  );
  const text = `প্রিয় ${params.userName}, আপনার Skilljobs অ্যাফিলিয়েট আবেদন গৃহীত হয়েছে এবং বর্তমানে Status: Pending অবস্থায় আছে। অ্যাডমিন অনুমোদনের পর আপনি একই ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করতে পারবেন। হটলাইন: ${HOTLINE_NUMBER}`;

  return sendMail({ to: params.to, toName: params.userName, subject, html, text }).catch(() => ({
    sentViaEmail: false,
  }));
}

export async function sendAffiliateApprovedEmail(params: {
  to: string;
  userName: string;
  referralCode?: string;
  loginUrl: string;
}): Promise<{ sentViaEmail: boolean }> {
  const subject = "অভিনন্দন! আপনার Skilljobs অ্যাফিলিয়েট ভেরিফিকেশন ও আবেদন অনুমোদিত হয়েছে";
  const html = wrapEmailLayout(
    "ভেরিফিকেশন সম্পন্ন — আপনি এখন আমাদের অনুমোদিত পার্টনার!",
    "Status: APPROVED & VERIFIED",
    "#DCFCE7; color: #166534",
    `<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.7; color: #334155;">
      প্রিয় ${params.userName},<br/>
      অভিনন্দন! আমাদের অ্যাডমিন টিম আপনার তথ্য ও ডকুমেন্ট যাচাই সম্পন্ন করেছে এবং আপনি এখন Skilljobs-এর একজন <strong>অনুমোদিত ও বৈধ অ্যাফিলিয়েট পার্টনার (Valid Partner)</strong>।
    </p>
    ${
      params.referralCode
        ? `<p style="margin: 0 0 14px; font-size: 13px; color: #172033; background: #f1f5f9; padding: 10px 14px; border-radius: 10px;">
            আপনার রেফারেল কোড: <strong>${params.referralCode}</strong>
          </p>`
        : ""
    }
    <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.7; color: #475569;">
      এখন আপনার রেজিস্টার্ড ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করে মার্কেটার ড্যাশবোর্ডে প্রবেশ করতে পারবেন এবং কোর্স ও প্রোডাক্ট শেয়ার করে কমিশন আয় শুরু করতে পারবেন।
    </p>
    <a href="${params.loginUrl}" style="display: inline-block; background: #16A34A; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 24px; border-radius: 10px; font-size: 14px;">
      ড্যাশবোর্ডে লগইন করুন
    </a>`
  );
  const text = `অভিনন্দন ${params.userName}! আপনার ভেরিফিকেশন সম্পন্ন হয়েছে এবং আপনি এখন Skilljobs-এর অনুমোদিত অ্যাফিলিয়েট পার্টনার।${
    params.referralCode ? ` রেফারেল কোড: ${params.referralCode}।` : ""
  } একই লগইন তথ্য দিয়ে লগইন করুন: ${params.loginUrl}`;

  return sendMail({ to: params.to, toName: params.userName, subject, html, text }).catch(() => ({
    sentViaEmail: false,
  }));
}

export async function sendAffiliateRejectedEmail(params: {
  to: string;
  userName: string;
  reason?: string;
}): Promise<{ sentViaEmail: boolean }> {
  const subject = "Skilljobs অ্যাফিলিয়েট আবেদন সংক্রান্ত আপডেট (Application Rejected)";
  const html = wrapEmailLayout(
    "আপনার অ্যাফিলিয়েট আবেদনটি বাতিল করা হয়েছে",
    "Status: REJECTED",
    "#FEE2E2; color: #991B1B",
    `<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.7; color: #334155;">
      প্রিয় ${params.userName},<br/>
      দুঃখিত, অ্যাডমিন পর্যালোচনার পর আপনার Skilljobs অ্যাফিলিয়েট আবেদনটি বাতিল (Reject) করা হয়েছে।
    </p>
    ${
      params.reason
        ? `<div style="margin: 0 0 14px; padding: 12px 14px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; font-size: 13px; color: #991b1b;">
            <strong>কারণ:</strong> ${params.reason}
          </div>`
        : ""
    }
    <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #475569;">
      বিস্তারিত তথ্যের জন্য অনুগ্রহ করে আমাদের হটলাইনে কল করুন (For more info call hotline): <strong style="color: #E53945;">${HOTLINE_NUMBER}</strong>
    </p>`
  );
  const text = `প্রিয় ${params.userName}, দুঃখিত—অ্যাডমিন আপনার Skilljobs অ্যাফিলিয়েট আবেদনটি বাতিল করেছেন।${
    params.reason ? ` কারণ: ${params.reason}।` : ""
  } For more info call hotline: ${HOTLINE_NUMBER}`;

  return sendMail({ to: params.to, toName: params.userName, subject, html, text }).catch(() => ({
    sentViaEmail: false,
  }));
}
