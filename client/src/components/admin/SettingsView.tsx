import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AppSettings } from "@shared/schema";
import { Settings as SettingsIcon } from "lucide-react";

export function SettingsView() {
  const { toast } = useToast();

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
    </div>
  );
}
