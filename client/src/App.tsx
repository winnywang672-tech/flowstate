import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AppLayout } from "@/components/layout/AppLayout";
import Home from "@/pages/Home";
import Wizard from "@/pages/Wizard";
import WorkoutSession from "@/pages/WorkoutSession";
import WorkoutComplete from "@/pages/WorkoutComplete";
import WorkoutDetail from "@/pages/WorkoutDetail";
import Settings from "@/pages/Settings";
import Social from "@/pages/Social";
import Plan from "@/pages/Plan";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/social" component={Social} />
      <Route path="/plan" component={Plan} />
      <Route path="/wizard" component={Wizard} />
      <Route path="/session" component={WorkoutSession} />
      <Route path="/complete" component={WorkoutComplete} />
      <Route path="/history/:id" component={WorkoutDetail} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppLayout>
          <Router />
        </AppLayout>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
