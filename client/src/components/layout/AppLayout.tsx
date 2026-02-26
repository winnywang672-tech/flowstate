import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Home, Settings, Users, Calendar } from "lucide-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const isWizardOrWorkout = location.startsWith('/wizard') || location.startsWith('/session') || location.startsWith('/history/');

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {!isWizardOrWorkout && (
        <header className="sticky top-0 z-50 glass">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="font-display font-bold text-xl tracking-tight flex items-center gap-2 transition-transform hover:scale-105 active:scale-95">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <Activity className="w-4 h-4 text-primary-foreground" />
              </div>
              FlowState
            </Link>
            
            <nav className="flex items-center gap-6">
              <Link href="/" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${location === '/' ? 'text-primary' : 'text-muted-foreground'}`}>
                <Home className="w-4 h-4" />
                Dashboard
              </Link>
              <Link href="/social" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${location === '/social' ? 'text-primary' : 'text-muted-foreground'}`}>
                <Users className="w-4 h-4" />
                社交圈
              </Link>
              <Link href="/plan" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${location === '/plan' ? 'text-primary' : 'text-muted-foreground'}`}>
                <Calendar className="w-4 h-4" />
                我的计划
              </Link>
              <Link href="/settings" className={`p-2 rounded-full transition-colors hover:bg-secondary ${location === '/settings' ? 'bg-secondary text-primary' : 'text-muted-foreground'}`}>
                <Settings className="w-5 h-5" />
              </Link>
            </nav>
          </div>
        </header>
      )}
      
      <main className="flex-1 flex flex-col relative">
        {children}
      </main>
    </div>
  );
}
