import { Navigate, Outlet } from "react-router";
import { useToken } from "@/lib/session";
import { BridgeMark } from "@/components/BridgeMark";

function Showcase() {
  const columns = [
    { name: "To do", tone: "#64748b", cards: ["Draft onboarding emails", "Audit API rate limits"] },
    { name: "In progress", tone: "#2f5bea", cards: ["Calendar drag to reschedule", "Webhook retries"] },
    { name: "Review", tone: "#f5a524", cards: ["Two-factor recovery codes"] },
  ];

  return (
    <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
      <div className="flex items-center gap-2.5 text-white">
        <BridgeMark className="size-8" />
        <span className="text-lg font-semibold tracking-tight">BridgeBoard</span>
      </div>

      <div className="grid grid-cols-3 gap-3 opacity-95">
        {columns.map((column) => (
          <div key={column.name} className="space-y-2 rounded-xl bg-white/[0.04] p-2.5">
            <p className="flex items-center gap-1.5 px-1 text-xs font-medium text-white/80">
              <span className="size-2 rounded-full" style={{ backgroundColor: column.tone }} />
              {column.name}
            </p>
            {column.cards.map((card) => (
              <div key={card} className="rounded-lg bg-white/[0.07] px-2.5 py-2 text-[12px] text-white/90 shadow-sm">
                {card}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="max-w-md space-y-2">
        <p className="text-2xl leading-tight font-semibold text-white">Plan the week together, ship it together.</p>
        <p className="text-sm text-sidebar-muted">Boards, weekly plans and goals for small teams, with every change live for everyone.</p>
      </div>
    </div>
  );
}

export function AuthLayout() {
  const token = useToken();

  if (token) return <Navigate to="/week" replace />;

  return (
    <div className="flex min-h-dvh">
      <Showcase />
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
