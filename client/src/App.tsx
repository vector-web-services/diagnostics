import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/Login";
import { ParentOverview } from "@/roles/parent";
import { SpecialistPatients } from "@/roles/specialist";
import { AdminOverview } from "@/roles/admin";
import { ConciergeOverview } from "@/roles/concierge";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/dashboard" component={ParentOverview} />
      <Route path="/dashboard/*" component={ParentOverview} />
      <Route path="/specialist" component={SpecialistPatients} />
      <Route path="/specialist/*" component={SpecialistPatients} />
      <Route path="/admin" component={AdminOverview} />
      <Route path="/admin/*" component={AdminOverview} />
      <Route path="/concierge" component={ConciergeOverview} />
      <Route path="/concierge/*" component={ConciergeOverview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
