import { useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isAuthenticated, isAdmin } from "@/lib/auth";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import MemberPortal from "@/pages/MemberPortal";
import AdminDashboard from "@/pages/AdminDashboard";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, adminOnly = false }: { component: any; adminOnly?: boolean }) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAuthenticated()) {
      setLocation("/login");
    } else if (adminOnly && !isAdmin()) {
      setLocation("/member");
    } else if (!adminOnly && isAdmin()) {
      setLocation("/admin");
    }
  }, [setLocation, adminOnly]);

  if (!isAuthenticated()) {
    return null;
  }

  if (adminOnly && !isAdmin()) {
    return null;
  }

  if (!adminOnly && isAdmin()) {
    return null;
  }

  return <Component />;
}

function Router() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (window.location.pathname === "/") {
      if (isAuthenticated()) {
        if (isAdmin()) {
          setLocation("/admin");
        } else {
          setLocation("/member");
        }
      } else {
        setLocation("/login");
      }
    }
  }, [setLocation]);

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/member">
        {() => <ProtectedRoute component={MemberPortal} />}
      </Route>
      <Route path="/admin">
        {() => <ProtectedRoute component={AdminDashboard} adminOnly />}
      </Route>
      <Route path="/">
        {() => {
          if (isAuthenticated()) {
            if (isAdmin()) {
              return <ProtectedRoute component={AdminDashboard} adminOnly />;
            } else {
              return <ProtectedRoute component={MemberPortal} />;
            }
          }
          return <Login />;
        }}
      </Route>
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
