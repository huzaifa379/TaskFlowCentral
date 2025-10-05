import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AppSettings } from "@shared/schema";
import { Settings as SettingsIcon, Trash2, AlertTriangle } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { getAuthUser } from "@/lib/auth";

export function SettingsView() {
  const { toast } = useToast();
  const currentUser = getAuthUser();
  const [clearAction, setClearAction] = useState<"member" | "all" | null>(null);

  const { data: settings, isLoading } = useQuery<AppSettings>({
    queryKey: ["/api/settings"],
  });

  const updateSettings = useMutation({
    mutationFn: (updatedSettings: Partial<AppSettings>) =>
      apiRequest("PUT", "/api/settings", updatedSettings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings updated",
        description: "Settings have been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update settings",
        description: error.message || "An error occurred while updating settings.",
        variant: "destructive",
      });
    },
  });

  const clearMemberTasks = useMutation({
    mutationFn: () => apiRequest("POST", "/api/tasks/clear-member-tasks", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/my-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Member tasks cleared",
        description: "All member tasks have been cleared successfully. Members can now submit new tasks.",
      });
      setClearAction(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to clear member tasks",
        description: error.message || "An error occurred while clearing member tasks.",
        variant: "destructive",
      });
      setClearAction(null);
    },
  });

  const clearAllTasks = useMutation({
    mutationFn: () => apiRequest("POST", "/api/tasks/clear-all-tasks", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/my-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "All tasks cleared",
        description: "All tasks have been cleared successfully from the system.",
      });
      setClearAction(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to clear all tasks",
        description: error.message || "An error occurred while clearing all tasks.",
        variant: "destructive",
      });
      setClearAction(null);
    },
  });

  function handleClearConfirm() {
    if (clearAction === "member") {
      clearMemberTasks.mutate();
    } else if (clearAction === "all") {
      clearAllTasks.mutate();
    }
  }

  if (isLoading) {
    return (
      <Card className="max-w-2xl animate-pulse">
        <CardHeader>
          <div className="h-6 bg-muted rounded w-1/3 mb-2" />
          <div className="h-4 bg-muted rounded w-2/3" />
        </CardHeader>
        <CardContent>
          <div className="h-12 bg-muted rounded" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl">Application Settings</CardTitle>
              <CardDescription className="text-base mt-1">
                Configure global features for the task submission platform
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
            <div className="space-y-1 flex-1">
              <Label htmlFor="task-submission" className="text-base font-medium cursor-pointer">
                Enable Task Submission
              </Label>
              <p className="text-sm text-muted-foreground">
                Allow members to submit new tasks
              </p>
            </div>
            <Switch
              id="task-submission"
              checked={settings?.taskSubmissionEnabled ?? true}
              onCheckedChange={(checked) => updateSettings.mutate({ taskSubmissionEnabled: checked })}
              data-testid="switch-task-submission"
              disabled={updateSettings.isPending}
            />
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
            <div className="space-y-1 flex-1">
              <Label htmlFor="note-feature" className="text-base font-medium cursor-pointer">
                Enable Additional Note Feature
              </Label>
              <p className="text-sm text-muted-foreground">
                Allow members to add optional notes when submitting tasks
              </p>
            </div>
            <Switch
              id="note-feature"
              checked={settings?.noteFeatureEnabled ?? true}
              onCheckedChange={(checked) => updateSettings.mutate({ noteFeatureEnabled: checked })}
              data-testid="switch-note-feature"
              disabled={updateSettings.isPending}
            />
          </div>
        </CardContent>
      </Card>

      {currentUser?.isOwner && (
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <CardTitle className="text-2xl">Danger Zone</CardTitle>
                <CardDescription className="text-base mt-1">
                  Clear tasks and reset member submissions
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 border border-destructive/30 rounded-lg bg-destructive/5">
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-base">Clear Member Dashboard Tasks</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    This will remove all tasks from member dashboards and allow them to submit new tasks. The tasks will still be visible in the admin "All Tasks" view.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setClearAction("member")}
                  data-testid="button-clear-member-tasks"
                  className="bg-red-600 hover:bg-red-700 text-white border-red-600"
                  disabled={clearMemberTasks.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear Member Tasks
                </Button>
              </div>
            </div>

            <div className="p-4 border border-destructive/30 rounded-lg bg-destructive/5">
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-base">Clear All Tasks</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    This will permanently delete all tasks from the system, including the admin "All Tasks" view. This action cannot be undone.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setClearAction("all")}
                  data-testid="button-clear-all-tasks"
                  className="bg-red-600 hover:bg-red-700 text-white border-red-600"
                  disabled={clearAllTasks.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All Tasks
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={!!clearAction}
        onOpenChange={(open) => !open && setClearAction(null)}
        onConfirm={handleClearConfirm}
        title={clearAction === "member" ? "Clear Member Tasks" : "Clear All Tasks"}
        description={
          clearAction === "member"
            ? "Are you sure you want to clear all member tasks? This will allow members to submit new tasks. Tasks will still be visible in the admin view."
            : "Are you sure you want to clear ALL tasks from the system? This action cannot be undone and will permanently delete all tasks."
        }
        confirmText={clearAction === "member" ? "Clear Member Tasks" : "Clear All Tasks"}
        confirmButtonClassName="bg-red-600 hover:bg-red-700 text-white border-red-600"
        isLoading={clearMemberTasks.isPending || clearAllTasks.isPending}
      />
    </div>
  );
}
