import { FileText, Upload, MessageSquare, Search, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api, type SummaryResponse } from "@/utils/api";

interface ProductSummaryCardProps {
  isLoading?: boolean;
  jobId?: string; // Pass the job_id to fetch summary
}

const SkeletonLine = ({ width = "100%" }: { width?: string }) => (
  <div 
    className="h-4 bg-muted rounded animate-skeleton" 
    style={{ width }} 
  />
);

const SkeletonBlock = () => (
  <div className="space-y-3">
    <SkeletonLine width="90%" />
    <SkeletonLine width="100%" />
    <SkeletonLine width="75%" />
    <SkeletonLine width="85%" />
  </div>
);

const ProductSummaryCard = ({ isLoading: externalLoading, jobId }: ProductSummaryCardProps) => {
  // Fetch summary if jobId is provided
  const { data: summary, isLoading: isSummaryLoading, error } = useQuery({
    queryKey: ['summary', jobId],
    queryFn: () => api.getSummary(jobId!),
    enabled: !!jobId,
    refetchInterval: (query) => {
      // Keep polling if summary is not ready yet
      const data = query.state.data as SummaryResponse | undefined;
      return data ? false : 5000; // Poll every 5 seconds until summary is ready
    },
  });

  // Only show loading if we have a jobId and are actually loading, or if externalLoading is explicitly true
  const isLoading = (externalLoading === true) || (!!jobId && isSummaryLoading);

  return (
    <Card className="shadow-medium border-border/50 animate-fade-in">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {summary?.title || "Product Summary"}
          </CardTitle>
          {summary && (
            <span className="text-xs bg-accent/20 text-accent px-2.5 py-1 rounded-full font-medium">
              Confidence: {Math.round(summary.confidence * 100)}%
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* About Section - Show summary if available */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">About</h3>
          {isLoading ? (
            <SkeletonBlock />
          ) : summary ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {summary.summary}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              Upload a document to generate a product summary.
            </p>
          )}
        </div>

        {/* Tags Section */}
        {summary?.tags && summary.tags.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-foreground mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {summary.tags.map((tag, index) => (
                <span
                  key={index}
                  className="text-xs bg-secondary px-2 py-1 rounded-full text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* How It Works */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">How It Works</h3>
          {isLoading ? (
            <SkeletonBlock />
          ) : summary ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {summary.summary}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              Users can upload product-related materials such as PRDs, design files, screenshots, or Figma exports. The system processes these files by extracting relevant text and visual information, organizing it into a searchable knowledge base, and generating a concise, structured product summary.
            </p>
          )}
        </div>

        {/* Key Features */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">Key Features</h3>
          {isLoading ? (
            <SkeletonBlock />
          ) : (
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-2 flex-shrink-0" />
                View an auto-generated product overview highlighting the product's purpose, key features, target users, and core functionality.
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-2 flex-shrink-0" />
                Ask questions in natural language through a chat interface and receive accurate, context-aware answers grounded in the uploaded documents.
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-2 flex-shrink-0" />
                Search across uploaded content to retrieve specific details without manually reading long files.
              </li>
            </ul>
          )}
        </div>

        {/* Benefits */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">Benefits</h3>
          {isLoading ? (
            <SkeletonBlock />
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              This enables faster onboarding, clearer product understanding, and better alignment across product, design, and engineering teams.
            </p>
          )}
        </div>

        {/* What You Upload / What You Get */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Upload className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-medium text-foreground">What you upload</h4>
            </div>
            {isLoading ? (
              <SkeletonLine width="80%" />
            ) : (
              <p className="text-sm text-muted-foreground">
                PRDs, documentation files, design exports, and screenshots.
              </p>
            )}
          </div>
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-medium text-foreground">What you get back</h4>
            </div>
            {isLoading ? (
              <SkeletonLine width="85%" />
            ) : (
              <p className="text-sm text-muted-foreground">
                A structured product summary, searchable insights, and an AI assistant that answers questions using your uploaded product knowledge.
              </p>
            )}
          </div>
        </div>

        {/* Confidence */}
        <div className="flex items-start gap-3 p-4 bg-accent/10 rounded-lg border border-accent/20">
          <CheckCircle className="h-5 w-5 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-foreground mb-1">
              Confidence: {summary ? `${Math.round(summary.confidence * 100)}%` : 'High'}
            </h4>
            {isLoading ? (
              <SkeletonLine width="90%" />
            ) : (
              <p className="text-sm text-muted-foreground">
                Responses are generated using retrieval-augmented generation (RAG) to ensure answers are based on your actual documents.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductSummaryCard;