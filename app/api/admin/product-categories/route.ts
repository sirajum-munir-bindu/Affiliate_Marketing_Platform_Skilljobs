import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { DataService } from "@/lib/services/data-service";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const categories = await DataService.getProductCategories();
    return NextResponse.json({ success: true, data: categories });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Unauthorized" },
      { status: 401 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await req.json();

    if (!body.nameBn?.trim()) {
      return NextResponse.json(
        { success: false, message: "ক্যাটাগরির বাংলা নাম আবশ্যক" },
        { status: 400 }
      );
    }

    const category = await DataService.createProductCategory(
      { name: body.name, nameBn: body.nameBn, slug: body.slug },
      session.email
    );
    return NextResponse.json({
      success: true,
      message: "নতুন প্রোডাক্ট ক্যাটাগরি তৈরি হয়েছে!",
      data: category,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "ক্যাটাগরি তৈরি করতে ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await req.json();

    if (!body.id || !body.nameBn?.trim()) {
      return NextResponse.json(
        { success: false, message: "ক্যাটাগরি আইডি এবং নাম আবশ্যক" },
        { status: 400 }
      );
    }

    const updated = await DataService.updateProductCategory(
      body.id,
      { name: body.name, nameBn: body.nameBn },
      session.email
    );
    return NextResponse.json({
      success: true,
      message: "ক্যাটাগরি আপডেট হয়েছে!",
      data: updated,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "ক্যাটাগরি আপডেট ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ক্যাটাগরি আইডি প্রদান করুন" },
        { status: 400 }
      );
    }

    const deleted = await DataService.deleteProductCategory(id, session.email);
    return NextResponse.json({
      success: true,
      message: "ক্যাটাগরি ডিলিট করা হয়েছে!",
      data: deleted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "ক্যাটাগরি ডিলিট ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}
