import { Link } from "@tanstack/react-router";
import { Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export function SiteHeader() {
  const { session, loading } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <Scissors className="h-5 w-5 text-gold" />
          <span className="font-display text-xl font-semibold tracking-wide">BarberPro</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="/#servicos" className="hover:text-foreground transition">Serviços</a>
          <a href="/#servicos" className="hover:text-foreground transition">Contato</a>
        </nav>
        <div className="flex items-center gap-2">
          {!loading && session ? (
            <Button asChild variant="gold" size="sm">
              <Link to="/dashboard">Minha área</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth">Entrar</Link>
              </Button>
              <Button asChild variant="gold" size="sm">
                <Link to="/auth" search={{ tab: "signup" }}>Cadastrar</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}