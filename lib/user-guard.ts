import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireUser() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  const rawId = (session?.user as { id?: number | string } | undefined)?.id;
  const parsed =
    typeof rawId === "number"
      ? rawId
      : typeof rawId === "string"
        ? parseInt(rawId, 10)
        : NaN;
  const id =
    typeof parsed === "number" && !isNaN(parsed) && Number.isInteger(parsed)
      ? parsed
      : null;
  if (!email && id === null) redirect("/login");

  const user = await prisma.user.findUnique({
    where: id !== null ? { id } : { email: email! },
    select: { id: true, email: true, name: true, plan: true, status: true },
  });
  if (!user) redirect("/login");

  return { session, user };
}

