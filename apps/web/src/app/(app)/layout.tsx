import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Simple check for auth cookie presence
  // In a real app, middleware would be better, but this works for basic protection
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token");

  if (!token) {
    redirect("/login");
  }

  return (
    <div>
      <nav className="bg-white border-b px-8 py-4 flex justify-between items-center">
        <span className="font-bold text-xl">Task Manager</span>
        <form
          action={async () => {
            "use server";
            const cookieStore = await cookies();
            cookieStore.delete("access_token");
            redirect("/login");
          }}
        >
          <button className="text-sm text-red-600 hover:underline">
            Sign Out
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
