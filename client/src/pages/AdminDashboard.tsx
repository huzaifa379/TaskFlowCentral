import { useState } from "react";
import { useLocation } from "wouter";
import { clearAuth, getAuthUser } from "@/lib/auth";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Users, FileText, Settings as SettingsIcon, LogOut, Clock } from "lucide-react";
import { PendingRequests } from "@/components/admin/PendingRequests";
import { AllMembers } from "@/components/admin/AllMembers";
import { AllTasks } from "@/components/admin/AllTasks";
import { SettingsView } from "@/components/admin/SettingsView";

type View = "pending" | "members" | "tasks" | "settings";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [activeView, setActiveView] = useState<View>("pending");
  const user = getAuthUser();

  function handleLogout() {
    clearAuth();
    setLocation("/login");
  }

  const menuItems = [
    { id: "pending" as View, label: "Pending Requests", icon: Clock },
    { id: "members" as View, label: "All Members", icon: Users },
    { id: "tasks" as View, label: "All Tasks", icon: FileText },
    { id: "settings" as View, label: "Settings", icon: SettingsIcon },
  ];

  const style = {
    "--sidebar-width": "16rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <Sidebar>
          <SidebarContent>
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">Admin Dashboard</h2>
              <p className="text-xs text-muted-foreground mt-1">{user?.fullName}</p>
            </div>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        onClick={() => setActiveView(item.id)}
                        isActive={activeView === item.id}
                        data-testid={`nav-${item.id}`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <div className="mt-auto p-4 border-t">
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col flex-1">
          <header className="h-16 border-b bg-card flex items-center px-4 gap-4">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <h1 className="text-xl font-semibold">
              {menuItems.find((item) => item.id === activeView)?.label}
            </h1>
          </header>
          <main className="flex-1 overflow-auto p-6">
            {activeView === "pending" && <PendingRequests />}
            {activeView === "members" && <AllMembers />}
            {activeView === "tasks" && <AllTasks />}
            {activeView === "settings" && <SettingsView />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
