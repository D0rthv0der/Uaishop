import Link from "next/link";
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
    <div className="flex-grow flex flex-col bg-earth-50">
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto bg-white p-4 sm:p-6 lg:p-8 rounded-xl shadow-sm border border-earth-200">
          {children}
        </div>
      </main>
    </div>
  );
}
