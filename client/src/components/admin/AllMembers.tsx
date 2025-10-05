import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Trash2, Search, Mail, Phone, Users, UserCog, ShieldCheck } from "lucide-react";
import type { User } from "@shared/schema";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { format } from "date-fns";
import { getAuthUser } from "@/lib/auth";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmedQuery = query.trim();
  
  if (!trimmedQuery) {
    return <span>{text}</span>;
  }

  const escapedQuery = escapeRegExp(trimmedQuery);
  const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));
  
  return (
    <span>
      {parts.map((part, index) => 
        part.toLowerCase() === trimmedQuery.toLowerCase() ? (
          <mark key={index} className="bg-yellow-200 dark:bg-yellow-700 px-0.5 rounded">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </span>
  );
}

export function AllMembers() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [roleChangeAction, setRoleChangeAction] = useState<{ userId: string; newRole: string; userName: string } | null>(null);
  const currentUser = getAuthUser();

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => apiRequest("DELETE", `/api/users/${userId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/pending"] });
      toast({
        title: "User deleted",
        description: "The user has been removed from the system.",
      });
      setDeleteUserId(null);
    },
    onError: () => {
      toast({
        title: "Failed to delete user",
        variant: "destructive",
      });
      setDeleteUserId(null);
    },
  });

  const roleChangeMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => 
      apiRequest("PUT", `/api/users/${userId}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Role updated",
        description: "User role has been updated successfully.",
      });
      setRoleChangeAction(null);
    },
    onError: () => {
      toast({
        title: "Failed to update role",
        variant: "destructive",
      });
      setRoleChangeAction(null);
    },
  });

  function handleDelete() {
    if (deleteUserId) {
      deleteMutation.mutate(deleteUserId);
    }
  }

  function handleRoleChange() {
    if (roleChangeAction) {
      roleChangeMutation.mutate({ userId: roleChangeAction.userId, role: roleChangeAction.newRole });
    }
  }

  const filteredUsers = users?.filter(
    (user) => {
      const trimmedQuery = searchQuery.trim();
      return user.fullName.toLowerCase().includes(trimmedQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(trimmedQuery.toLowerCase()) ||
        user.whatsappNumber.includes(trimmedQuery);
    }
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-11 bg-muted rounded animate-pulse" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-muted rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or WhatsApp number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11"
              data-testid="input-search-members"
            />
          </div>
        </div>

        {!filteredUsers || filteredUsers.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {searchQuery ? "No members found" : "No members yet"}
              </h3>
              <p className="text-muted-foreground">
                {searchQuery
                  ? "Try adjusting your search terms"
                  : "Members will appear here once they register"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <Card
                key={user.id}
                className="hover:shadow-md transition-shadow duration-200"
                data-testid={`card-member-${user.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-lg">
                          <HighlightedText text={user.fullName} query={searchQuery} />
                        </h3>
                        <StatusBadge status={user.status as "pending" | "approved" | "rejected"} />
                        {user.isOwner && (
                          <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full font-medium">
                            Owner
                          </span>
                        )}
                        {user.role === "admin" && !user.isOwner && (
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-muted-foreground break-all">
                            <HighlightedText text={user.email} query={searchQuery} />
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-muted-foreground">
                            <HighlightedText text={user.whatsappNumber} query={searchQuery} />
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Registered: {format(new Date(user.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {currentUser?.isOwner && !user.isOwner && (
                        <>
                          {user.role === "member" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRoleChangeAction({ userId: user.id, newRole: "admin", userName: user.fullName })}
                              data-testid={`button-promote-${user.id}`}
                              className="gap-2 bg-green-600 hover:bg-green-700 text-white border-green-600"
                            >
                              <ShieldCheck className="w-4 h-4" />
                              Make Admin
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRoleChangeAction({ userId: user.id, newRole: "member", userName: user.fullName })}
                              data-testid={`button-demote-${user.id}`}
                              className="gap-2 bg-red-600 hover:bg-red-700 text-white border-red-600"
                            >
                              <UserCog className="w-4 h-4" />
                              Remove Admin
                            </Button>
                          )}
                        </>
                      )}
                      {!user.isOwner && user.role !== "admin" && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setDeleteUserId(user.id)}
                          data-testid={`button-delete-member-${user.id}`}
                          className="bg-red-600 hover:bg-red-700 text-white border-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteUserId}
        onOpenChange={(open) => !open && setDeleteUserId(null)}
        onConfirm={handleDelete}
        title="Delete User"
        description="Are you sure you want to delete this user? All their tasks will also be deleted. This action cannot be undone."
        confirmText="Delete"
        confirmButtonClassName="bg-red-600 hover:bg-red-700 text-white border-red-600"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        open={!!roleChangeAction}
        onOpenChange={(open) => !open && setRoleChangeAction(null)}
        onConfirm={handleRoleChange}
        title={roleChangeAction?.newRole === "admin" ? "Promote to Admin" : "Remove Admin Role"}
        description={
          roleChangeAction?.newRole === "admin"
            ? `Are you sure you want to promote ${roleChangeAction?.userName} to admin? They will have full access to the admin dashboard.`
            : `Are you sure you want to remove admin role from ${roleChangeAction?.userName}? They will only have member access.`
        }
        confirmText={roleChangeAction?.newRole === "admin" ? "Promote" : "Demote"}
        confirmButtonClassName={
          roleChangeAction?.newRole === "admin"
            ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
            : "bg-red-600 hover:bg-red-700 text-white border-red-600"
        }
        isLoading={roleChangeMutation.isPending}
      />
    </>
  );
}
