import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, Scissors, CalendarDays, CalendarCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, addDays, format, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ComponentType } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Admin — BarberPro" }] }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const today = startOfDay(new Date()).toISOString();
      const tomorrow = addDays(startOfDay(new Date()), 1).toISOString();
      const [clients, services, appts, today_appts] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("services").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true }).gte("scheduled_at", today).lt("scheduled_at", tomorrow),
      ]);
      return {
        clients: clients.count ?? 0,
        services: services.count ?? 0,
        appts: appts.count ?? 0,
        today: today_appts.count ?? 0,
      };
    },
  });

  const { data: monthly } = useQuery({
    queryKey: ["admin-monthly"],
    queryFn: async () => {
      const from = startOfDay(subMonths(new Date(), 5)).toISOString();
      const { data } = await supabase
        .from("appointments")
        .select("scheduled_at,status")
        .gte("scheduled_at", from);
      const buckets: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) {
        const d = subMonths(new Date(), i);
        buckets[format(d, "MMM/yy", { locale: ptBR })] = 0;
      }
      (data ?? []).forEach((r) => {
        const k = format(new Date(r.scheduled_at), "MMM/yy", { locale: ptBR });
        if (k in buckets) buckets[k] += 1;
      });
      return Object.entries(buckets).map(([month, total]) => ({ month, total }));
    },
  });

  const { data: top } = useQuery({
    queryKey: ["admin-top-services"],
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("service:services(name)");
      const counts: Record<string, number> = {};
      (data ?? []).forEach((r: { service: { name: string } | null }) => {
        const n = r.service?.name ?? "—";
        counts[n] = (counts[n] ?? 0) + 1;
      });
      return Object.entries(counts).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total).slice(0, 6);
    },
  });

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl mb-8">Visão geral</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-10">
        <Stat icon={Users} label="Clientes" value={stats?.clients ?? 0} />
        <Stat icon={Scissors} label="Serviços" value={stats?.services ?? 0} />
        <Stat icon={CalendarDays} label="Agendamentos" value={stats?.appts ?? 0} />
        <Stat icon={CalendarCheck} label="Hoje" value={stats?.today ?? 0} accent />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-display text-lg mb-4">Atendimentos por mês</h3>
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={monthly ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.01 80)" />
                  <XAxis dataKey="month" stroke="oklch(0.45 0.01 80)" fontSize={12} />
                  <YAxis stroke="oklch(0.45 0.01 80)" fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="oklch(0.78 0.15 80)" strokeWidth={3} dot={{ fill: "oklch(0.78 0.15 80)" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <h3 className="font-display text-lg mb-4">Serviços mais solicitados</h3>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={top ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.01 80)" />
                  <XAxis dataKey="name" stroke="oklch(0.45 0.01 80)" fontSize={11} />
                  <YAxis stroke="oklch(0.45 0.01 80)" fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="oklch(0.78 0.15 80)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

type IconType = ComponentType<{ className?: string }>;
function Stat({ icon: Icon, label, value, accent }: { icon: IconType; label: string; value: number; accent?: boolean }) {
  return (
    <Card className={accent ? "border-gold shadow-gold" : ""}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
          <Icon className={`h-4 w-4 ${accent ? "text-gold" : "text-muted-foreground"}`} />
        </div>
        <div className={`mt-3 font-display text-3xl ${accent ? "text-gold" : ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}