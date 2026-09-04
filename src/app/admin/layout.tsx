import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session || !session.isAdmin) {
    redirect("/");
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 mx-auto w-full max-w-4xl">
      <div className="bg-white rounded-xl shadow-sm border border-earth-200 p-4 sm:p-8">
        {children}
      </div>
    </div>
  );
}
