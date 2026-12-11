import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifySuperAdminToken } from "@/lib/auth";
import { revokeAllSessionsForUser } from "@/lib/auth-sessions";
import { deleteMemberAccount } from "@/server/services/user-handover";

async function isAuthed(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("super_admin_session")?.value ?? cookieStore.get("admin_session")?.value;
  return Boolean(token && verifySuperAdminToken(token));
}

// ─── GET /api/super-admin/doctors ───────────────────────────────────────────
export async function GET() {
  if (!(await isAuthed()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await prisma.user.findMany({
      where: { role: "doctor" },
      include: {
        profile: true,
        doctorProfile: {
          include: { clinic: { select: { clinicName: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = rows.map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.profile?.fullName ?? "",
      clinicName: row.doctorProfile?.clinic?.clinicName ?? "—",
      tenantId: row.profile?.tenantId ?? null,
      createdAt: row.createdAt.toISOString(),
    }));

    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[SuperAdmin Doctors GET]", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// ─── DELETE /api/super-admin/doctors — Delete a doctor user ─────────────────
export async function DELETE(req: NextRequest) {
  if (!(await isAuthed()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = (await req.json()) as { id?: string };
    if (!id) return NextResponse.json({ error: "Missing user id" }, { status: 400 });

    // Verify the target is actually a doctor before deleting.
    const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    if (user.role !== "doctor")
      return NextResponse.json({ error: "User is not a doctor" }, { status: 400 });

    // Revoke all sessions first, then delete. Profile and DoctorProfile
    // cascade automatically via the schema's onDelete: Cascade rules.
    // The doctor's patients are handed to the clinic owner, not deleted with them.
    await revokeAllSessionsForUser(id);
    await deleteMemberAccount(id);

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[SuperAdmin Doctors DELETE]", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// ─── PATCH /api/super-admin/doctors — Update a doctor user ──────────────────
export async function PATCH(req: NextRequest) {
  if (!(await isAuthed()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as { id?: string; email?: string; fullName?: string; password?: string };
    const { id, email, fullName, password } = body;
    if (!id) return NextResponse.json({ error: "Missing user id" }, { status: 400 });

    if (email) {
      await prisma.user.update({ where: { id }, data: { email } });
      const profileData: { email: string; fullName?: string } = { email };
      if (fullName) profileData.fullName = fullName;
      await prisma.profile.updateMany({ where: { userId: id }, data: profileData });
    } else if (fullName) {
      await prisma.profile.updateMany({ where: { userId: id }, data: { fullName } });
    }

    if (password) {
      const passwordHash = await hashPassword(password);
      await prisma.user.update({ where: { id }, data: { passwordHash } });
      await revokeAllSessionsForUser(id);
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[SuperAdmin Doctors PATCH]", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
