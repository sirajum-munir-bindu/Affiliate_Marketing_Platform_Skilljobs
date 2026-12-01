import assert from "assert";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { mockDb } from "../lib/db/mock-data";
import { DataService } from "../lib/services/data-service";
import { clearRateLimit } from "../lib/auth/rate-limit";
import {
  hasConfiguredMailProvider,
  sendPasswordResetEmail,
} from "../lib/auth/password-reset-mail";
import { POST as forgotPasswordPOST } from "../app/api/auth/forgot-password/route";
import {
  GET as resetPasswordGET,
  POST as resetPasswordPOST,
} from "../app/api/auth/reset-password/route";
import { POST as loginPOST } from "../app/api/auth/login/route";
import { POST as registerPOST } from "../app/api/auth/register/route";

function makeJsonReq(url: string, body: unknown, method = "POST"): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function runTests() {
  console.log("=== RUNNING FORGOT / RESET PASSWORD COMPREHENSIVE TEST SUITE ===\n");
  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void> | void) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      failed++;
    }
  }

  // Ensure clean starting state for rate limiters and mail env vars
  const savedEnv = {
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    BREVO_API_KEY: process.env.BREVO_API_KEY,
    EMAIL_SERVER_HOST: process.env.EMAIL_SERVER_HOST,
    EMAIL_SERVER_USER: process.env.EMAIL_SERVER_USER,
    EMAIL_SERVER_PASSWORD: process.env.EMAIL_SERVER_PASSWORD,
  };

  function clearMailEnv() {
    process.env.GMAIL_USER = "";
    process.env.GMAIL_APP_PASSWORD = "";
    process.env.SMTP_HOST = "";
    process.env.SMTP_USER = "";
    process.env.SMTP_PASS = "";
    process.env.RESEND_API_KEY = "";
    process.env.BREVO_API_KEY = "";
    process.env.EMAIL_SERVER_HOST = "";
    process.env.EMAIL_SERVER_USER = "";
    process.env.EMAIL_SERVER_PASSWORD = "";
  }

  clearMailEnv();

  // 1. Existing login system remains functional
  await test("Existing Admin, Marketer, and Student logins work via bcrypt", async () => {
    clearRateLimit("login", "admin@skilljobs.com", "marketer@skilljobs.com", "student@skilljobs.com");

    const adminRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "admin@skilljobs.com",
        password: "Admin@123456",
      })
    );
    const adminJson = await adminRes.json();
    assert.strictEqual(adminRes.status, 200);
    assert.strictEqual(adminJson.redirectUrl, "/admin/dashboard");

    const marketerRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "marketer@skilljobs.com",
        password: "Password@123456",
      })
    );
    const marketerJson = await marketerRes.json();
    assert.strictEqual(marketerRes.status, 200);
    assert.strictEqual(marketerJson.redirectUrl, "/affiliate/dashboard");

    const studentRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "student@skilljobs.com",
        password: "Password@123456",
      })
    );
    const studentJson = await studentRes.json();
    assert.strictEqual(studentRes.status, 200);
    assert.strictEqual(studentJson.redirectUrl, "/student/dashboard");
  });

  // 2. Invalid / short / unknown email handling (no account enumeration)
  await test("Short identifier rejected with 400; unknown email returns generic 200 without token", async () => {
    const badRes = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", { identifier: "ab" })
    );
    assert.strictEqual(badRes.status, 400);

    const beforeCount = mockDb.passwordResetTokens.length;
    const unknownRes = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
        identifier: "nonexistent@skilljobs.com",
      })
    );
    const unknownJson = await unknownRes.json();
    assert.strictEqual(unknownRes.status, 200);
    assert.strictEqual(unknownJson.success, true);
    assert.strictEqual(unknownJson.previewResetUrl, undefined);
    assert.strictEqual(mockDb.passwordResetTokens.length, beforeCount);
  });

  // 3. Valid token creation, SHA-256 hashing, preview fallback, GET validation, and password reset
  let usedToken = "";
  await test("Valid token flow updates bcrypt hash, invalidates old password, and unlocks login", async () => {
    clearRateLimit("forgot-password", "marketer@skilljobs.com");
    clearRateLimit("login", "marketer@skilljobs.com", "01722000000");

    // Simulate 5 failed logins to lock account
    for (let i = 0; i < 5; i++) {
      await loginPOST(
        makeJsonReq("http://localhost:3000/api/auth/login", {
          identifier: "marketer@skilljobs.com",
          password: "WrongPassword!",
        })
      );
    }
    const lockedRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "marketer@skilljobs.com",
        password: "Password@123456",
      })
    );
    assert.strictEqual(lockedRes.status, 429, "Login should be rate-limited after 5 failures");

    // Request forgot-password (local preview mode)
    const forgotRes = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
        identifier: "marketer@skilljobs.com",
      })
    );
    const forgotJson = await forgotRes.json();
    assert.strictEqual(forgotRes.status, 200);
    assert(forgotJson.previewResetUrl?.startsWith("/reset-password?token="));

    const token = forgotJson.previewResetUrl.split("token=")[1];
    usedToken = token;

    // Verify stored token is SHA-256 hashed, not raw
    const expectedHash = crypto.createHash("sha256").update(token).digest("hex");
    const stored = mockDb.passwordResetTokens.find((t) => t.tokenHash === expectedHash);
    assert(stored, "SHA-256 hashed token stored in mockDb");
    assert.notStrictEqual(stored.tokenHash, token);

    // GET token check
    const checkRes = await resetPasswordGET(
      new Request(`http://localhost:3000/api/auth/reset-password?token=${token}`)
    );
    const checkJson = await checkRes.json();
    assert.strictEqual(checkRes.status, 200);
    assert.strictEqual(checkJson.valid, true);
    assert.strictEqual(checkJson.email, "marketer@skilljobs.com");

    // Validation mismatch rejected
    const mismatchRes = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token,
        password: "NewPassword@2026",
        confirmPassword: "Different@2026",
      })
    );
    assert.strictEqual(mismatchRes.status, 400);

    // Complete password reset
    const resetRes = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token,
        password: "NewPassword@2026",
        confirmPassword: "NewPassword@2026",
      })
    );
    const resetJson = await resetRes.json();
    assert.strictEqual(resetRes.status, 200);
    assert.strictEqual(resetJson.success, true);

    const marketer = await DataService.findUserByEmailOrPhone("marketer@skilljobs.com");
    assert(marketer);
    assert.strictEqual(bcrypt.compareSync("Password@123456", marketer.passwordHash), false);
    assert.strictEqual(bcrypt.compareSync("NewPassword@2026", marketer.passwordHash), true);

    // Old password fails even after rate limit cleared
    const oldLoginRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "marketer@skilljobs.com",
        password: "Password@123456",
      })
    );
    assert.strictEqual(oldLoginRes.status, 401);

    // New password succeeds immediately (rate limit cleared by reset)
    const newLoginRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "marketer@skilljobs.com",
        password: "NewPassword@2026",
      })
    );
    assert.strictEqual(newLoginRes.status, 200);
  });

  // 4. Reused token & bogus token rejected
  await test("Reused token and invalid token are rejected", async () => {
    const reuseGet = await resetPasswordGET(
      new Request(`http://localhost:3000/api/auth/reset-password?token=${usedToken}`)
    );
    assert.strictEqual(reuseGet.status, 400);

    const reusePost = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token: usedToken,
        password: "AnotherPass@2026",
        confirmPassword: "AnotherPass@2026",
      })
    );
    assert.strictEqual(reusePost.status, 400);

    const bogusPost = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token: "0".repeat(64),
        password: "AnotherPass@2026",
        confirmPassword: "AnotherPass@2026",
      })
    );
    assert.strictEqual(bogusPost.status, 400);
  });

  // 5. Superseded token & expired token rejected
  await test("Superseded token and expired token are rejected", async () => {
    clearRateLimit("forgot-password", "student@skilljobs.com");

    const r1 = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
        identifier: "student@skilljobs.com",
      })
    );
    const j1 = await r1.json();
    const token1 = j1.previewResetUrl.split("token=")[1];

    const r2 = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
        identifier: "01833000000", // phone lookup for same student
      })
    );
    const j2 = await r2.json();
    const token2 = j2.previewResetUrl.split("token=")[1];

    // Token 1 must now be invalid
    const check1 = await resetPasswordGET(
      new Request(`http://localhost:3000/api/auth/reset-password?token=${token1}`)
    );
    assert.strictEqual(check1.status, 400);

    // Expire token 2 manually
    const hash2 = crypto.createHash("sha256").update(token2).digest("hex");
    const rec2 = mockDb.passwordResetTokens.find((t) => t.tokenHash === hash2);
    assert(rec2);
    rec2.expiresAt = new Date(Date.now() - 60_000).toISOString();

    const expiredPost = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token: token2,
        password: "StudentNew@2026",
        confirmPassword: "StudentNew@2026",
      })
    );
    assert.strictEqual(expiredPost.status, 400);
  });

  // 6. Rate limiting on forgot-password endpoint
  await test("Forgot-password endpoint enforces 5 requests per 5-minute window (429)", async () => {
    const targetEmail = "ratelimit@skilljobs.com";
    clearRateLimit("forgot-password", targetEmail);

    for (let i = 0; i < 5; i++) {
      const res = await forgotPasswordPOST(
        makeJsonReq("http://localhost:3000/api/auth/forgot-password", { identifier: targetEmail })
      );
      assert.strictEqual(res.status, 200);
    }

    const sixthRes = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", { identifier: targetEmail })
    );
    assert.strictEqual(sixthRes.status, 429);
  });

  // 7. Email delivery adapter tests (Unconfigured, SMTP via nodemailer, and Resend API)
  await test("Email delivery adapter handles unconfigured fallback, SMTP transport, and Resend API", async () => {
    clearMailEnv();
    assert.strictEqual(hasConfiguredMailProvider(), false);
    const noProviderRes = await sendPasswordResetEmail({
      to: "marketer@skilljobs.com",
      userName: "তানভীর আহমেদ",
      resetUrl: "http://localhost:3000/reset-password?token=abc123",
    });
    assert.strictEqual(noProviderRes.sentViaEmail, false);

    // Test SMTP transport via nodemailer stub
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "user@example.com";
    process.env.SMTP_PASS = "secret";
    assert.strictEqual(hasConfiguredMailProvider(), true);

    let capturedMail: any = null;
    const origCreateTransport = nodemailer.createTransport;
    (nodemailer as any).createTransport = () => ({
      sendMail: async (mailOpts: any) => {
        capturedMail = mailOpts;
        return { messageId: "msg_test_1" };
      },
    });

    try {
      const smtpRes = await sendPasswordResetEmail({
        to: "marketer@skilljobs.com",
        userName: "তানভীর আহমেদ",
        resetUrl: "http://localhost:3000/reset-password?token=smtp_tok_999",
      });
      assert.strictEqual(smtpRes.sentViaEmail, true);
      assert.strictEqual(capturedMail.to, "marketer@skilljobs.com");
      assert(capturedMail.html.includes("smtp_tok_999"));

      // Also verify forgot-password API omits previewResetUrl when live email provider sends
      clearRateLimit("forgot-password", "marketer@skilljobs.com");
      const liveForgotRes = await forgotPasswordPOST(
        makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
          identifier: "marketer@skilljobs.com",
        })
      );
      const liveForgotJson = await liveForgotRes.json();
      assert.strictEqual(liveForgotRes.status, 200);
      assert.strictEqual(liveForgotJson.previewResetUrl, undefined);
      assert(capturedMail.html.includes("/reset-password?token="));
    } finally {
      (nodemailer as any).createTransport = origCreateTransport;
      clearMailEnv();
    }

    // Test Resend API path with mocked fetch
    process.env.RESEND_API_KEY = "re_test_live_key_abcdef";
    assert.strictEqual(hasConfiguredMailProvider(), true);
    const origFetch = global.fetch;
    let resendCall: any = null;
    (global as any).fetch = async (url: string, init: any) => {
      resendCall = { url, init };
      return new Response(JSON.stringify({ id: "resend_123" }), { status: 200 });
    };
    try {
      const resendRes = await sendPasswordResetEmail({
        to: "student@skilljobs.com",
        userName: "রাকিবুল",
        resetUrl: "http://localhost:3000/reset-password?token=resend_tok_123",
      });
      assert.strictEqual(resendRes.sentViaEmail, true);
      assert.strictEqual(resendCall.url, "https://api.resend.com/emails");
      assert(resendCall.init.body.includes("resend_tok_123"));
    } finally {
      global.fetch = origFetch;
      clearMailEnv();
    }
  });

  // 8. Registration flow remains intact and new user can reset password
  await test("New user registration works and supports password reset + login", async () => {
    const regRes = await registerPOST(
      makeJsonReq("http://localhost:3000/api/auth/register", {
        name: "টেস্ট ইউজার",
        email: "newuser@skilljobs.com",
        phone: "01911223344",
        password: "InitPass@123",
        confirmPassword: "InitPass@123",
        role: "affiliate",
      })
    );
    const regJson = await regRes.json();
    assert.strictEqual(regRes.status, 200);
    assert.strictEqual(regJson.redirectUrl, "/affiliate/dashboard");

    const forgotRes = await forgotPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/forgot-password", {
        identifier: "newuser@skilljobs.com",
      })
    );
    const forgotJson = await forgotRes.json();
    const token = forgotJson.previewResetUrl.split("token=")[1];

    const resetRes = await resetPasswordPOST(
      makeJsonReq("http://localhost:3000/api/auth/reset-password", {
        token,
        password: "UpdatedPass@456",
        confirmPassword: "UpdatedPass@456",
      })
    );
    assert.strictEqual(resetRes.status, 200);

    const loginRes = await loginPOST(
      makeJsonReq("http://localhost:3000/api/auth/login", {
        identifier: "newuser@skilljobs.com",
        password: "UpdatedPass@456",
      })
    );
    assert.strictEqual(loginRes.status, 200);
  });

  // Restore saved env vars
  Object.assign(process.env, savedEnv);

  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
