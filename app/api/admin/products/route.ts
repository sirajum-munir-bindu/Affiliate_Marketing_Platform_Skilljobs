import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { DataService } from "@/lib/services/data-service";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const products = await DataService.getProducts(false);
    return NextResponse.json({ success: true, data: products });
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

    if (!body.titleBn?.trim() && !body.title?.trim()) {
      return NextResponse.json(
        { success: false, message: "প্রোডাক্টের নাম (Title) আবশ্যক" },
        { status: 400 }
      );
    }

    if (
      body.productType !== "EXTERNAL" &&
      (body.price === undefined || Number(body.price) < 0)
    ) {
      return NextResponse.json(
        { success: false, message: "সঠিক প্রোডাক্ট মূল্য প্রদান করুন" },
        { status: 400 }
      );
    }

    const product = await DataService.createProduct(body, session.email);
    revalidatePath("/");
    revalidatePath("/products");
    return NextResponse.json({
      success: true,
      message: "নতুন প্রোডাক্ট সফলভাবে তৈরি করা হয়েছে!",
      data: product,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "প্রোডাক্ট তৈরি করতে ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "প্রোডাক্ট আইডি প্রদান করুন" },
        { status: 400 }
      );
    }

    const updated = await DataService.updateProduct(id, updateData, session.email);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${updated.slug}`);
    return NextResponse.json({
      success: true,
      message: "প্রোডাক্টের তথ্য সফলভাবে আপডেট করা হয়েছে!",
      data: updated,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "প্রোডাক্ট আপডেট ব্যর্থ হয়েছে" },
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
        { success: false, message: "প্রোডাক্ট আইডি প্রদান করুন" },
        { status: 400 }
      );
    }

    const deleted = await DataService.deleteProduct(id, session.email);
    revalidatePath("/");
    revalidatePath("/products");
    return NextResponse.json({
      success: true,
      message: "প্রোডাক্ট সফলভাবে ডিলিট করা হয়েছে!",
      data: deleted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "প্রোডাক্ট ডিলিট ব্যর্থ হয়েছে" },
      { status: 400 }
    );
  }
}
