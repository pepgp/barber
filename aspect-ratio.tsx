import { Link, useNavigate } from "@tanstack/react-router";
import { Scissors, LogOut, LayoutDashboard, CalendarPlus, User as UserIcon, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useIsAdmin } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ReactNode, ComponentType } from "react";

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin(user?.id);
  const qc = useQueryClient();

  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    toast.success("Até logo!");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 md:px-6 py-3 flex items-center justify-between gap-4">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-gold" />
            <span className="font-display text-xl">BarberPro</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <NavLink to="/dashboard" icon={LayoutDashboard}>Painel</NavLink>
            <NavLink to="/book" icon={CalendarPlus}>Agendar</NavLink>
            <NavLink to="/profile" icon={UserIcon}>Perfil</NavLink>
            {isAdmin && <NavLink to="/admin" icon={Shield}>Admin</NavLink>}
          </nav>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        </div>
        <nav className="md:hidden border-t border-border flex items-center justify-around px-2 py-2 text-xs">
          <MobileLink to="/dashboard" icon={LayoutDashboard}>Painel</MobileLink>
          <MobileLink to="/book" icon={CalendarPlus}>Agendar</MobileLink>
          <MobileLink to="/profile" icon={UserIcon}>Perfil</MobileLink>
          {isAdmin && <MobileLink to="/admin" icon={Shield}>Admin</MobileLink>}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 md:px-6 py-8 md:py-12">
        {title && <h1 className="font-display text-3xl md:text-4xl mb-8">{title}</h1>}
        {children}
      </main>
    </div>
  );
}

type IconType = ComponentType<{ className?: string }>;
function NavLink({ to, icon: Icon, children }: { to: string; icon: IconType; children: ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-2 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition" activeProps={{ className: "text-foreground bg-secondary" }}>
      <Icon className="h-4 w-4" />{children}
    </Link>
  );
}
function MobileLink({ to, icon: Icon, children }: { to: string; icon: IconType; children: ReactNode }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1 px-3 py-1 text-muted-foreground" activeProps={{ className: "text-gold" }}>
      <Icon className="h-5 w-5" />{children}
    </Link>
  );
}