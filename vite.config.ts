import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, addMinutes, isBefore, isSameDay, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { Scissors, Clock, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/book")({
  head: () => ({ meta: [{ title: "Novo agendamento — BarberPro" }] }),
  component: BookPage,
});

const OPEN_HOUR = 9;
const CLOSE_HOUR = 19;
const SLOT_MIN = 30;

function buildSlots(day: Date) {
  const out: Date[] = [];
  const base = startOfDay(day);
  for (let h = OPEN_HOUR * 60; h < CLOSE_HOUR * 60; h += SLOT_MIN) {
    out.push(addMinutes(base, h));
  }
  return out;
}

function BookPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [day, setDay] = useState<Date | undefined>(new Date());
  const [slot, setSlot] = useState<Date | null>(null);

  const { data: services } = useQuery({
    queryKey: ["services-active"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").eq("active", true).order("price");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: taken } = useQuery({
    queryKey: ["taken-slots", day?.toDateString()],
    enabled: !!day,
    queryFn: async () => {
      if (!day) return [] as number[];
      const start = startOfDay(day).toISOString();
      const end = addMinutes(startOfDay(day), 24 * 60).toISOString();
      const { data, error } = await supabase
        .from("appointments")
        .select("scheduled_at")
        .eq("status", "scheduled")
        .gte("scheduled_at", start)
        .lt("scheduled_at", end);
      if (error) throw error;
      return (data ?? []).map((r) => new Date(r.scheduled_at).getTime());
    },
  });

  const slots = useMemo(() => (day ? buildSlots(day) : []), [day]);
  const now = new Date();

  const book = useMutation({
    mutationFn: async () => {
      if (!user || !serviceId || !slot) throw new Error("Selecione serviço, data e horário");
      const { error } = await supabase.from("appointments").insert({
        client_id: user.id,
        service_id: serviceId,
        scheduled_at: slot.toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Agendamento confirmado!");
      qc.invalidateQueries({ queryKey: ["my-appointments"] });
      navigate({ to: "/dashboard" });
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase().includes("duplicate") ? "Esse horário acabou de ser reservado. Escolha outro." : e.message;
      toast.error(msg);
    },
  });

  return (
    <AppShell title="Novo agendamento">
      <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/dashboard" })} className="mb-6">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-display text-xl mb-4">1. Escolha o serviço</h3>
            <div className="grid gap-3">
              {(services ?? []).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setServiceId(s.id)}
                  className={cn(
                    "text-left rounded-xl border p-4 transition",
                    serviceId === s.id ? "border-gold bg-gold/5 shadow-gold" : "border-border hover:border-gold/50",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Scissors className="h-5 w-5 text-gold" />
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-muted-foreground">{s.duration_minutes} min</div>
                      </div>
                    </div>
                    <span className="font-display text-gold">R$ {Number(s.price).toFixed(2).replace(".", ",")}</span>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="font-display text-xl mb-4">2. Escolha a data</h3>
              <CalendarUI
                mode="single"
                selected={day}
                onSelect={(d) => { setDay(d); setSlot(null); }}
                disabled={(d) => isBefore(d, startOfDay(new Date()))}
                locale={ptBR}
                className={cn("rounded-md border pointer-events-auto")}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="font-display text-xl mb-4">3. Escolha o horário</h3>
              {!day ? <p className="text-sm text-muted-foreground">Selecione uma data.</p> : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {slots.map((s) => {
                    const isTaken = (taken ?? []).includes(s.getTime());
                    const isPast = isSameDay(s, now) && isBefore(s, now);
                    const disabled = isTaken || isPast;
                    const selected = slot?.getTime() === s.getTime();
                    return (
                      <button
                        key={s.toISOString()}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSlot(s)}
                        className={cn(
                          "rounded-md border py-2 text-sm transition",
                          selected ? "bg-gold text-gold-foreground border-gold" :
                          disabled ? "opacity-30 line-through cursor-not-allowed" :
                          "border-border hover:border-gold",
                        )}
                      >
                        <Clock className="inline h-3 w-3 mr-1" />{format(s, "HH:mm")}
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Button
            size="lg"
            variant="gold"
            className="w-full"
            disabled={!serviceId || !slot || book.isPending}
            onClick={() => book.mutate()}
          >
            {book.isPending ? "Agendando..." : "Confirmar agendamento"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}