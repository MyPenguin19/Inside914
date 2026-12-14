import { signOut } from "@/app/admin/actions";
import "./admin.css";
import { AdminIcon } from "@/components/admin/icon";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/site-header";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata = { title: "Admin · Inside914", robots: { index: false, follow: false } };

// The shell renders only after the server confirms an admin session. Pages check again themselves.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>{children}</AdminShell>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  const account = (
    <div className="min-w-0 px-3">
      <p className="truncate text-xs text-muted" title={user.email ?? undefined}>{user.email}</p>
      <form action={signOut}>
        <button type="submit" className="flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-accent">
          <AdminIcon name="logout" className="size-4" /> Sign out
        </button>
      </form>
    </div>
  );
  return (
    <div className="admin-shell flex min-h-screen flex-1 flex-col lg:flex-row">
      <aside className="sticky top-0 z-40 border-b border-line bg-surface lg:z-auto lg:h-dvh lg:w-56 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0 xl:w-60">
        <div className="flex min-h-full items-center justify-between gap-3 px-4 py-2 lg:flex-col lg:items-stretch lg:justify-start lg:gap-7 lg:py-6">
          <div className="flex min-w-0 items-center gap-2 lg:px-3">
            <Logo />
            <span className="rounded bg-background-soft px-1.5 py-1 text-xs font-medium text-muted whitespace-nowrap max-[360px]:hidden lg:hidden">Admin</span>
          </div>
          <AdminNav account={account} />
          <div className="mt-auto hidden border-t border-line pt-4 lg:block">{account}</div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-8 xl:px-10 xl:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
