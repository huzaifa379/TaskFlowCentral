import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { clearAuth, getAuthUser, getAuthToken, setAuthUser } from "@/lib/auth";
import { LogOut, Plus, FileText, Mail, Phone, Calendar, Download } from "lucide-react";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import type { Task, User } from "@shared/schema";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function MemberPortal() {
  const [, setLocation] = useLocation();
  const [showAddTask, setShowAddTask] = useState(false);
  const { toast } = useToast();

  const { data: currentUser, isLoading: isLoadingUser } = useQuery<Omit<User, "password">>({
    queryKey: ["/api/auth/me"],
    refetchOnWindowFocus: true,
    initialData: () => {
      const cachedUser = getAuthUser();
      return cachedUser ? cachedUser as Omit<User, "password"> : undefined;
    },
  });

  const { data: tasks, isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks/my-tasks"],
  });

  useEffect(() => {
    if (currentUser) {
      setAuthUser(currentUser as User);
    }
  }, [currentUser]);

  const shouldShowAddButton = currentUser && !currentUser.hasSubmittedTask;

  function handleLogout() {
    clearAuth();
    setLocation("/login");
  }

  function handleDownloadFile(filename: string) {
    const token = getAuthToken();
    const url = `/api/files/${filename}`;
    
    fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      })
      .catch(() => {
        toast({
          title: "Failed to download file",
          variant: "destructive",
        });
      });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Member Portal</h1>
              <p className="text-xs text-muted-foreground">{currentUser?.fullName}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            data-testid="button-logout"
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-foreground mb-2">My Tasks</h2>
            <p className="text-muted-foreground">
              View and manage your submitted tasks
            </p>
          </div>
          {shouldShowAddButton && (
            <Button
              onClick={() => setShowAddTask(true)}
              data-testid="button-add-task"
              size="lg"
              className="gap-2 h-11"
            >
              <Plus className="w-5 h-5" />
              Add Task
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded" />
                    <div className="h-4 bg-muted rounded w-5/6" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : tasks && tasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.map((task) => (
              <Card
                key={task.id}
                className="hover:shadow-md transition-shadow duration-200"
                data-testid={`card-task-${task.id}`}
              >
                <CardHeader className="space-y-1 pb-4">
                  <CardTitle className="text-lg">{task.fullName}</CardTitle>
                  <CardDescription className="flex items-center gap-1 text-xs">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(task.createdAt), "MMM d, yyyy")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">{task.whatsappNumber}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <Mail className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground break-all">{task.gmail}</span>
                  </div>
                  {task.note && (
                    <div className="pt-2 border-t">
                      <p className="text-sm text-muted-foreground line-clamp-2">{task.note}</p>
                    </div>
                  )}
                  {task.pdfSections && task.pdfSections.length > 0 && (
                    <div className="pt-2 border-t">
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        PDF Sections
                      </p>
                      <div className="space-y-3">
                        {task.pdfSections.map((section, sectionIdx) => (
                          <div key={sectionIdx} className="space-y-2">
                            <h4 className="text-sm font-semibold text-foreground">
                              {section.heading}
                            </h4>
                            {section.files.length > 0 && (
                              <div className="flex flex-col gap-2 pl-2">
                                {section.files.map((file: string, fileIdx: number) => (
                                  <Button
                                    key={fileIdx}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDownloadFile(file)}
                                    data-testid={`button-download-file-${sectionIdx}-${fileIdx}`}
                                    className="justify-start gap-2 h-auto py-2 text-xs"
                                  >
                                    <Download className="w-3 h-3 flex-shrink-0" />
                                    <span className="truncate">{file}</span>
                                  </Button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No tasks yet</h3>
              <p className="text-muted-foreground mb-6">
                {shouldShowAddButton 
                  ? "Click the \"Add Task\" button to submit your first task"
                  : "Your submitted tasks will appear here"}
              </p>
              {shouldShowAddButton && (
                <Button
                  onClick={() => setShowAddTask(true)}
                  data-testid="button-add-first-task"
                  className="gap-2 h-11"
                >
                  <Plus className="w-5 h-5" />
                  Add Your First Task
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      <AddTaskDialog open={showAddTask} onOpenChange={setShowAddTask} />
    </div>
  );
}
