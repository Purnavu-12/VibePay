import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { addProject, getProjectsByUser, type Project } from "@/lib/store";
import crypto from "crypto";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId =
    ((session.user as Record<string, unknown>).id as string) ??
    session.user.email ??
    "unknown";
  const projects = getProjectsByUser(userId);
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, url, payoutEmail } = await req.json();

  if (!name || !url || !payoutEmail) {
    return NextResponse.json(
      { error: "Missing required fields: name, url, payoutEmail" },
      { status: 400 },
    );
  }

  const userId =
    ((session.user as Record<string, unknown>).id as string) ??
    session.user.email ??
    "unknown";
  const projectId = `vp_${crypto.randomBytes(8).toString("hex")}`;

  const project: Project = {
    projectId,
    name,
    url,
    payoutEmail,
    userId,
    createdAt: new Date().toISOString(),
  };

  addProject(project);

  return NextResponse.json({ project });
}
