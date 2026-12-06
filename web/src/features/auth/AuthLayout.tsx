import { Navigate, Outlet, useLocation } from "react-router";
import { useToken } from "@/lib/session";
import { BrandLockup } from "@/components/BrandMark";

function Showcase() {
  const columns = [
    { name: "To do", tone: "#64748b", cards: ["Draft onboarding emails", "Audit API rate limits"] },
    { name: "In progress", tone: "#2f5bea", cards: ["Calendar drag to reschedule", "Webhook retries"] },
    { name: "Review", tone: "#f5a524", cards: ["Two-factor recovery codes"] },
  ];

  return (
    <div className="relative hidden flex-1 flex-col justify-between p-10 text-sidebar-foreground lg:flex">
      <BrandLockup size={36} variant="inverse" textClassName="text-white" />

      <div className="grid grid-cols-3 gap-3 opacity-95">
        {columns.map((column) => (
          <div key={column.name} className="space-y-2 rounded-xl bg-white/[0.07] p-2.5 backdrop-blur-sm">
            <p className="flex items-center gap-1.5 px-1 text-xs font-medium text-white/80">
              <span className="size-2 rounded-full" style={{ backgroundColor: column.tone }} />
              {column.name}
            </p>
            {column.cards.map((card) => (
              <div key={card} className="rounded-lg bg-white/[0.12] px-2.5 py-2 text-[12px] text-white shadow-sm">
                {card}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="max-w-md space-y-2">
        <p className="text-2xl leading-tight font-semibold text-white">Plan the week together, ship it together.</p>
        <p className="text-sm text-white/75">Boards, weekly plans and goals for small teams, with every change live for everyone.</p>
      </div>
    </div>
  );
}

export function AuthLayout() {
  const token = useToken();
  const { pathname } = useLocation();

  // Resetting a password is reached from an email, so it works even in a browser that is signed in.
  if (token && !["/reset-password", "/forgot-password", "/verify-email"].includes(pathname)) return <Navigate to="/week" replace />;

  return (
    <div className="relative flex min-h-dvh bg-sidebar">
      <div aria-hidden className="absolute inset-0 bg-[url(/login-bg.svg)] bg-cover bg-center" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#2f5bea]/[0.88] via-[#1f3aa8]/[0.86] to-[#131a3a]/[0.9]" />
      <div className="relative flex w-full">
        <Showcase />
        <div className="flex flex-1 items-center justify-center p-4 sm:p-6 lg:max-w-xl lg:flex-none lg:basis-[38rem]">
          <div className="w-full max-w-sm animate-enter rounded-2xl bg-card p-6 shadow-2xl ring-1 ring-black/5 sm:p-8">
            <BrandLockup size={30} variant="light" className="mb-6 lg:hidden" />
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
