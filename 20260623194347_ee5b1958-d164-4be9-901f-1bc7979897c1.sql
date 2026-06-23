import { createFileRoute, Outlet, redirect, Link, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, Scissors, Users, CalendarDays, ArrowLeft } from "lucide-react";
import type { ComponentType } from "react";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw redirect({ to: "/auth" });
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!data) throw redirect({ to: "/dashboard" });
  },
  component: AdminLayout,
});

type IconType = ComponentType<{ className?: string }>;
const items: { to: string; label: string; icon: IconType }[] = [
  { to: "/admin", label: "Visão geral", icon: LayoutDashboard },
  { to: "/admin/services", label: "Serviços", icon: Scissors },
  { to: "/admin/appointments", label: "Agendamentos", icon: CalendarDays },
  { to: "/admin/clients", label: "Clientes", icon: Users },
];

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <aside className="md:w-64 md:min-h-screen bg-sidebar text-sidebar-foreground border-b md:border-b-0 md:border-r border-sidebar-border">
        <div className="p-6 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-2 text-sidebar-foreground/70 hover:text-gold text-xs mb-3">
            <ArrowLeft className="h-3 w-3" /> Área do cliente
          </Link>
          <div className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-gold" />
            <div>
              <div className="font-display text-lg">BarberPro</div>
              <div className="text-[10px] uppercase tracking-widest text-gold">Admin</div>
            </div>
          </div>
        </div>
        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
          {items.map((it) => {
            const active = pathname === it.to || (it.to !== "/admin" && pathname.startsWith(it.to));
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm whitespace-nowrap transition ${
                  active ? "bg-sidebar-accent text-gold" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <it.icon className="h-4 w-4" />{it.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="flex-1 p-4 md:p-10"><Outlet /></main>
    </div>
  );
}