import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Check, X, Mail, Phone, Clock } from "lucide-react";
import type { User } from "@shared/schema";
import { format } from "date-fns";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function PendingRequests() {
  const { toast } = useToast();
  const [confirmAction, setConfirmAction] = useState<{ userId: string; action: "approve" | "reject" } | null>(null);

  const { data: pendingUsers, isLoading } = useQuery<User[]>({
    queryKey: ["/api/users/pending"],
  });

  const approveMutation = useMutation({
    mutationFn: (userId: string) => apiRequest("POST", `/api/users/${userId}/approve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "User approved",
        description: "The user can now log in and submit tasks.",
      });
      setConfirmAction(null);
    },
    onError: () => {
      toast({
        title: "Failed to approve user",
        variant: "destructive",
      });
      setConfirmAction(null);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (userId: string) => apiRequest("POST", `/api/users/${userId}/reject`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "User rejected",
        description: "The registration request has been rejected.",
      });
      setConfirmAction(null);
    },
    onError: () => {
      toast({
        title: "Failed to reject user",
        variant: "destructive",
      });
      setConfirmAction(null);
    },
  });

  function handleConfirm() {
    if (!confirmAction) return;
    
    if (confirmAction.action === "approve") {
      approveMutation.mutate(confirmAction.userId);
    } else {
      rejectMutation.mutate(confirmAction.userId);
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-muted rounded w-3/4 mb-2" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded" />
                <div className="h-4 bg-muted rounded w-5/6" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!pendingUsers || pendingUsers.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Clock className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No pending requests</h3>
          <p className="text-muted-foreground">
            All registration requests have been processed
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pendingUsers.map((user) => (
          <Card key={user.id} className="hover:shadow-md transition-shadow duration-200" data-testid={`card-pending-${user.id}`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between gap-2">
                <span>{user.fullName}</span>
                <span className="text-xs font-normal bg-amber-100 text-amber-800 px-2 py-1 rounded-full">
                  Pending
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span className="text-muted-foreground break-all">{user.email}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span className="text-muted-foreground">{user.whatsappNumber}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span className="text-muted-foreground">
                  {format(new Date(user.createdAt), "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>
              <div className="flex gap-2 pt-3">
                <Button
                  onClick={() => setConfirmAction({ userId: user.id, action: "approve" })}
                  className="flex-1 gap-2 bg-green-600 hover:bg-green-700 text-white border-green-600"
                  data-testid={`button-approve-${user.id}`}
                >
                  <Check className="w-4 h-4" />
                  Approve
                </Button>
                <Button
                  onClick={() => setConfirmAction({ userId: user.id, action: "reject" })}
                  className="flex-1 gap-2 bg-red-600 hover:bg-red-700 text-white border-red-600"
                  data-testid={`button-reject-${user.id}`}
                >
                  <X className="w-4 h-4" />
                  Reject
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        onConfirm={handleConfirm}
        title={confirmAction?.action === "approve" ? "Approve User" : "Reject User"}
        description={
          confirmAction?.action === "approve"
            ? "Are you sure you want to approve this user? They will be able to log in and submit tasks."
            : "Are you sure you want to reject this user? This action cannot be undone."
        }
        confirmText={confirmAction?.action === "approve" ? "Approve" : "Reject"}
        confirmButtonClassName={
          confirmAction?.action === "approve"
            ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
            : "bg-red-600 hover:bg-red-700 text-white border-red-600"
        }
        isLoading={approveMutation.isPending || rejectMutation.isPending}
      />
    </>
  );
}
