import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getTenant } from "@/lib/tenant-context";
import { reorderExperiences } from "@/modules/admin/queries";

const bodySchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Expected { orderedIds: string[] }." }, { status: 400 });
  }

  const tenant = await getTenant();
  await reorderExperiences(tenant.id, parsed.data.orderedIds);
  return NextResponse.json({ ok: true });
}
