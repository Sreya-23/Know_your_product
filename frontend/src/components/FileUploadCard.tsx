import { useState, useCallback, useEffect, useRef } from "react";
import { Upload, File, X, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { api, type UploadResponse, type JobStatus } from "@/utils/api";
import { useQuery } from "@tanstack/react-query";

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "uploading" | "processing" | "complete" | "error";
  jobId?: string;
  error?: string;
}

interface FileUploadCardProps {
  onJobComplete?: (jobId: string) => void;
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileUploadCard = ({ onJobComplete }: FileUploadCardProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll job status for files that are processing
  const activeJobIds = files
    .filter(f => f.jobId && (f.status === "uploading" || f.status === "processing"))
    .map(f => f.jobId!);

  // Use a single query with multiple job IDs or handle individually
  // For simplicity, we'll use useEffect to poll manually
  useEffect(() => {
    if (activeJobIds.length === 0) return;

    const pollInterval = setInterval(async () => {
      for (const jobId of activeJobIds) {
        try {
          const status = await api.getJobStatus(jobId);
          
          // Check if job completed before updating state
          let shouldNotifyParent = false;
          
          setFiles(prev => {
            const file = prev.find(f => f.jobId === jobId);
            const wasComplete = file?.status === 'complete';
            const isNowComplete = status.status === 'completed';
            
            // Only notify if transitioning to completed
            if (isNowComplete && !wasComplete && onJobComplete) {
              shouldNotifyParent = true;
            }
            
            return prev.map(f => {
              if (f.jobId === jobId) {
                const newStatus = status.status === 'completed' ? 'complete' : 
                                 status.status === 'failed' ? 'error' : 
                                 status.status === 'processing' ? 'processing' : 'uploading';
                
                return {
                  ...f,
                  status: newStatus,
                  progress: status.status === 'completed' ? 100 : 
                           status.status === 'processing' ? 50 : f.progress,
                  error: status.error,
                };
              }
              return f;
            });
          });
          
          // Notify parent after state update (outside of setState)
          if (shouldNotifyParent && onJobComplete) {
            setTimeout(() => {
              onJobComplete(jobId);
            }, 0);
          }
        } catch (error) {
          console.error(`Error polling job ${jobId}:`, error);
        }
      }
    }, 2000);

    return () => clearInterval(pollInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJobIds.join(',')]);

  const handleFileUpload = useCallback(async (file: File) => {
    console.log("📤 Starting file upload:", file.name);
    const uploadedFile: UploadedFile = {
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: file.size,
      progress: 0,
      status: "uploading",
    };

    setFiles((prev) => [...prev, uploadedFile]);

    try {
      console.log("📡 Calling API to upload file...");
      // Upload file
      const response: UploadResponse = await api.uploadFile(file);
      console.log("✅ Upload response received:", response);
      
      // Update file with job_id
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id
            ? { ...f, jobId: response.job_id, status: "processing", progress: 30 }
            : f
        )
      );

      toast({
        title: "File uploaded",
        description: "Processing started. This may take a few moments.",
      });
    } catch (error) {
      console.error("❌ Upload error:", error);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id
            ? { ...f, status: "error", error: (error as Error).message }
            : f
        )
      );

      toast({
        title: "Upload failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFiles = useCallback((fileList: FileList) => {
    console.log("📁 Files selected:", fileList.length);
    Array.from(fileList).forEach(handleFileUpload);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("🖱️ File input changed event fired");
    console.log("📋 Event:", e);
    console.log("📋 Event target:", e.target);
    console.log("📋 Files:", e.target.files);
    console.log("📋 Files length:", e.target.files?.length);
    
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      console.log("📂 Processing", fileList.length, "file(s)");
      const fileArray = Array.from(fileList);
      console.log("📂 File names:", fileArray.map(f => f.name));
      console.log("📂 File sizes:", fileArray.map(f => f.size));
      
      // Call handleFiles
      handleFiles(fileList);
      
      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } else {
      console.log("⚠️ No files in input - fileList is empty or null");
    }
  }, [handleFiles]);

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <Card className="shadow-medium border-border/50 animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Upload className="h-5 w-5 text-primary" />
          Upload Files
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => {
            console.log("🖱️ Drop zone clicked");
            fileInputRef.current?.click();
          }}
          className={`
            relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
            ${isDragging 
              ? "border-primary bg-primary/5 shadow-glow" 
              : "border-border hover:border-primary/50 hover:bg-secondary/30"
            }
          `}
        >
          <input
            ref={fileInputRef}
            id="file-input"
            type="file"
            multiple
            accept=".pdf,.docx,.md,.png,.jpg,.jpeg"
            onChange={handleInputChange}
            className="hidden"
          />
          <div className="space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Upload className={`h-6 w-6 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Drag and drop your files here
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                or click to browse
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                console.log("🔘 Select Files button clicked");
                fileInputRef.current?.click();
              }}
            >
              Select Files
            </Button>
          </div>
        </div>
        
        {/* File List */}
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg animate-fade-in"
              >
                <div className="p-2 bg-card rounded-lg shadow-soft">
                  <File className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium text-foreground truncate">
                      {file.name}
                    </p>
                    <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                  
                  {/* Status indicators */}
                  {(file.status === "uploading" || file.status === "processing") && (
                    <Progress value={file.progress} className="h-1.5" />
                  )}
                  
                  {file.status === "complete" && (
                    <div className="flex items-center gap-1 text-accent">
                      <CheckCircle className="h-3 w-3" />
                      <span className="text-xs font-medium">Complete</span>
                    </div>
                  )}
                  
                  {file.status === "error" && (
                    <div className="flex items-center gap-1 text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      <span className="text-xs font-medium">{file.error || "Error"}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removeFile(file.id)}
                  className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FileUploadCard;