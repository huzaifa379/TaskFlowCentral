import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { insertTaskSchema, type InsertTask, type AppSettings, type PdfSection } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Upload, X, Plus } from "lucide-react";
import { getAuthUser, setAuthUser } from "@/lib/auth";

interface AddTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SectionWithFiles {
  heading: string;
  files: File[];
}

export function AddTaskDialog({ open, onOpenChange }: AddTaskDialogProps) {
  const { toast } = useToast();
  const [sections, setSections] = useState<SectionWithFiles[]>([
    { heading: "Day 1", files: [] }
  ]);

  const { data: settings, isLoading: isLoadingSettings } = useQuery<AppSettings>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<InsertTask>({
    resolver: zodResolver(insertTaskSchema),
    defaultValues: {
      fullName: "",
      whatsappNumber: "",
      gmail: "",
      note: "",
    },
  });

  const createTask = useMutation({
    mutationFn: async (data: InsertTask) => {
      const formData = new FormData();
      formData.append("fullName", data.fullName);
      formData.append("whatsappNumber", data.whatsappNumber);
      formData.append("gmail", data.gmail);
      if (data.note) formData.append("note", data.note);
      
      const pdfSectionsMetadata = sections.map(section => ({
        heading: section.heading,
      }));
      formData.append("pdfSections", JSON.stringify(pdfSectionsMetadata));
      
      sections.forEach((section, sectionIndex) => {
        section.files.forEach((file) => {
          formData.append(`section_${sectionIndex}`, file);
        });
      });

      const response = await fetch("/api/tasks", {
        method: "POST",
        body: formData,
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create task");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], (old: any) => {
        if (old) {
          const updated = { ...old, hasSubmittedTask: true };
          setAuthUser(updated);
          return updated;
        }
        return old;
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/my-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      
      toast({
        title: "Task submitted",
        description: "Your task has been submitted successfully.",
      });
      form.reset();
      setSections([{ heading: "Day 1", files: [] }]);
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to submit task",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  function addSection() {
    const nextDayNumber = sections.length + 1;
    setSections((prev) => [...prev, { heading: `Day ${nextDayNumber}`, files: [] }]);
  }

  function removeSection(sectionIndex: number) {
    setSections((prev) => prev.filter((_, i) => i !== sectionIndex));
  }

  function updateSectionHeading(sectionIndex: number, heading: string) {
    setSections((prev) => prev.map((section, i) => 
      i === sectionIndex ? { ...section, heading } : section
    ));
  }

  function addFilesToSection(sectionIndex: number, e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const allFiles = sections.flatMap(s => s.files);
      const totalSize = [...allFiles, ...newFiles].reduce((sum, file) => sum + file.size, 0);
      const maxSize = 20 * 1024 * 1024; // 20MB

      if (totalSize > maxSize) {
        toast({
          title: "File size limit exceeded",
          description: "Total file size must not exceed 20MB",
          variant: "destructive",
        });
        return;
      }

      setSections((prev) => prev.map((section, i) => 
        i === sectionIndex ? { ...section, files: [...section.files, ...newFiles] } : section
      ));
    }
  }

  function removeFileFromSection(sectionIndex: number, fileIndex: number) {
    setSections((prev) => prev.map((section, i) => 
      i === sectionIndex 
        ? { ...section, files: section.files.filter((_, j) => j !== fileIndex) } 
        : section
    ));
  }

  function onSubmit(data: InsertTask) {
    if (!settings?.noteFeatureEnabled && data.note) {
      delete data.note;
    }
    createTask.mutate(data);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Add New Task</DialogTitle>
          <DialogDescription>
            Fill in the details below to submit a new task
          </DialogDescription>
        </DialogHeader>
        {settings && !settings.taskSubmissionEnabled ? (
          <div className="py-8 text-center">
            <div className="mx-auto w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mb-4">
              <X className="w-8 h-8 text-amber-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Task Submission Disabled</h3>
            <p className="text-muted-foreground mb-6">
              Task submission is currently disabled by the administrator. Please try again later.
            </p>
            <Button
              onClick={() => onOpenChange(false)}
              data-testid="button-close-disabled"
            >
              Close
            </Button>
          </div>
        ) : (
          <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="John Doe"
                      data-testid="input-task-fullname"
                      className="h-11"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="whatsappNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>WhatsApp Number</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="+1234567890"
                      data-testid="input-task-whatsapp"
                      className="h-11"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gmail</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="you@gmail.com"
                      data-testid="input-task-gmail"
                      className="h-11"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {settings?.noteFeatureEnabled && (
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Note (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Add any additional information..."
                        data-testid="input-task-note"
                        className="resize-none min-h-24"
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">
                  PDF Sections (Max 20MB total)
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addSection}
                  data-testid="button-add-section"
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Section
                </Button>
              </div>
              
              <div className="space-y-4">
                {sections.map((section, sectionIndex) => (
                  <div
                    key={sectionIndex}
                    className="border border-border rounded-lg p-4 space-y-3 bg-muted/20"
                    data-testid={`section-${sectionIndex}`}
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={section.heading}
                        onChange={(e) => updateSectionHeading(sectionIndex, e.target.value)}
                        placeholder="Section heading (e.g., Day 1)"
                        data-testid={`input-section-heading-${sectionIndex}`}
                        className="flex-1 h-9 font-medium"
                      />
                      {sections.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeSection(sectionIndex)}
                          data-testid={`button-remove-section-${sectionIndex}`}
                          className="flex-shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-border rounded-md p-4 text-center bg-background/50">
                      <Input
                        type="file"
                        accept=".pdf"
                        multiple
                        onChange={(e) => addFilesToSection(sectionIndex, e)}
                        data-testid={`input-section-files-${sectionIndex}`}
                        className="hidden"
                        id={`file-upload-${sectionIndex}`}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById(`file-upload-${sectionIndex}`)?.click()}
                        data-testid={`button-add-pdf-${sectionIndex}`}
                        className="gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        Add PDF
                      </Button>
                    </div>

                    {section.files.length > 0 && (
                      <div className="space-y-2">
                        {section.files.map((file, fileIndex) => (
                          <div
                            key={fileIndex}
                            className="flex items-center justify-between p-2 bg-background rounded-md border border-border"
                            data-testid={`file-item-${sectionIndex}-${fileIndex}`}
                          >
                            <span className="text-sm truncate flex-1">{file.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {(file.size / 1024 / 1024).toFixed(2)} MB
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFileFromSection(sectionIndex, fileIndex)}
                                data-testid={`button-remove-file-${sectionIndex}-${fileIndex}`}
                                className="h-8 w-8 p-0"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel-task"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTask.isPending}
                data-testid="button-submit-task"
                className="h-11"
              >
                {createTask.isPending ? "Submitting..." : "Submit Task"}
              </Button>
            </div>
          </form>
        </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
