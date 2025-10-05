import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Trash2, Search, Mail, Phone, Calendar, FileText, Download, Eye, Loader2 } from "lucide-react";
import type { Task } from "@shared/schema";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { format } from "date-fns";
import { getAuthToken } from "@/lib/auth";

export function AllTasks() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
  const [viewingPdf, setViewingPdf] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  const { data: tasks, isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => apiRequest("DELETE", `/api/tasks/${taskId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Task deleted",
        description: "The task has been removed from the system.",
      });
      setDeleteTaskId(null);
    },
    onError: () => {
      toast({
        title: "Failed to delete task",
        variant: "destructive",
      });
      setDeleteTaskId(null);
    },
  });

  useEffect(() => {
    if (viewingPdf) {
      setLoadingPdf(true);
      const token = getAuthToken();
      
      fetch(`/api/files/${viewingPdf}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error('Failed to fetch PDF');
          }
          return response.blob();
        })
        .then((blob) => {
          const pdfBlob = new Blob([blob], { type: 'application/pdf' });
          const url = window.URL.createObjectURL(pdfBlob);
          setPdfBlobUrl(url);
          setLoadingPdf(false);
        })
        .catch(() => {
          toast({
            title: "Failed to load PDF",
            variant: "destructive",
          });
          setViewingPdf(null);
          setLoadingPdf(false);
        });
    } else {
      if (pdfBlobUrl) {
        window.URL.revokeObjectURL(pdfBlobUrl);
        setPdfBlobUrl(null);
      }
    }

    return () => {
      if (pdfBlobUrl) {
        window.URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [viewingPdf]);

  function handleDelete() {
    if (deleteTaskId) {
      deleteMutation.mutate(deleteTaskId);
    }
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

  const filteredTasks = tasks?.filter(
    (task) =>
      task.whatsappNumber.includes(searchQuery) ||
      task.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.gmail.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-11 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-muted rounded animate-pulse" />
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
              placeholder="Search by WhatsApp number, name, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11"
              data-testid="input-search-tasks"
            />
          </div>
        </div>

        {!filteredTasks || filteredTasks.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {searchQuery ? "No tasks found" : "No tasks yet"}
              </h3>
              <p className="text-muted-foreground">
                {searchQuery
                  ? "Try adjusting your search terms"
                  : "Tasks submitted by members will appear here"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTasks.map((task) => (
              <Card
                key={task.id}
                className="hover:shadow-md transition-shadow duration-200"
                data-testid={`card-task-${task.id}`}
              >
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{task.fullName}</CardTitle>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(task.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setDeleteTaskId(task.id)}
                    data-testid={`button-delete-task-${task.id}`}
                    className="flex-shrink-0 h-9 w-9"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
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
                      <p className="text-xs font-medium text-muted-foreground mb-1">Note:</p>
                      <p className="text-sm text-muted-foreground line-clamp-3">{task.note}</p>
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
                                {section.files.map((file, fileIdx) => (
                                  <div key={fileIdx} className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setViewingPdf(file)}
                                      data-testid={`button-view-file-${sectionIdx}-${fileIdx}`}
                                      className="justify-start gap-2 h-auto py-2 text-xs flex-1 bg-green-600 hover:bg-green-700 text-white border-green-600"
                                    >
                                      <Eye className="w-3 h-3 flex-shrink-0" />
                                      <span className="truncate">View</span>
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDownloadFile(file)}
                                      data-testid={`button-download-file-${sectionIdx}-${fileIdx}`}
                                      className="justify-start gap-2 h-auto py-2 text-xs flex-1"
                                    >
                                      <Download className="w-3 h-3 flex-shrink-0" />
                                      <span className="truncate">Download</span>
                                    </Button>
                                  </div>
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
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTaskId}
        onOpenChange={(open) => !open && setDeleteTaskId(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        description="Are you sure you want to delete this task? This action cannot be undone."
        confirmText="Delete"
        confirmButtonClassName="bg-red-600 hover:bg-red-700 text-white border-red-600"
        isLoading={deleteMutation.isPending}
      />

      <Dialog open={!!viewingPdf} onOpenChange={(open) => !open && setViewingPdf(null)}>
        <DialogContent className="max-w-4xl h-[90vh]">
          <DialogHeader>
            <DialogTitle>PDF Viewer</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden flex items-center justify-center">
            {loadingPdf ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>Loading PDF...</span>
              </div>
            ) : pdfBlobUrl ? (
              <iframe
                src={`${pdfBlobUrl}#toolbar=0`}
                className="w-full h-full border rounded"
                title="PDF Viewer"
                data-testid="pdf-viewer"
                allow="fullscreen"
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
