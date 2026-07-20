"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/debts", label: "Debts" },
  { href: "/income", label: "Income & Budget" },
  { href: "/import", label: "Import Statements" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/savings", label: "Savings Goals" },
  { href: "/plan", label: "Payoff Plan" },
];

export default function Nav() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  if (pathname === "/login") return null;

  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-3">
        <span className="mr-4 font-semibold tracking-tight">Debt to Zero</span>
        {LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
        {user && (
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-black/50 dark:text-white/50">{user.email}</span>
            <button onClick={() => signOut()} className="rounded-md px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/10">
              Sign out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
