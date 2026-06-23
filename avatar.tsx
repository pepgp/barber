import { Scissors } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-foreground text-background">
      <div className="mx-auto max-w-6xl px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Scissors className="h-4 w-4 text-gold" />
          <span className="font-display text-lg">BarberPro</span>
        </div>
        <p className="text-xs opacity-70">© {new Date().getFullYear()} BarberPro. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}