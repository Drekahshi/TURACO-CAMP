import { NextResponse } from "next/server";
import { getTenant } from "@/lib/tenant-context";
import { productSubmissionSchema, submitSellerProduct } from "@/modules/products/submit";

export async function POST(request: Request) {
  const tenant = await getTenant();
  if (!tenant.config.modules.products) {
    return NextResponse.json({ error: "Products marketplace is not enabled for this site." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = productSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = await submitSellerProduct(tenant.id, parsed.data, tenant.config.booking.currency);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ product: result.product }, { status: 201 });
}
