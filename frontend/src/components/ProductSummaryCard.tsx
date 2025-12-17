import { FileText, Upload, MessageSquare, Search, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProductSummaryCardProps {
  isLoading?: boolean;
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

const ProductSummaryCard = ({ isLoading = false }: ProductSummaryCardProps) => {
  return (
    <Card className="shadow-medium border-border/50 animate-fade-in">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Product Summary
          </CardTitle>
          {!isLoading && (
            <span className="text-xs bg-accent/20 text-accent px-2.5 py-1 rounded-full font-medium">
              Analysis Complete
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* About */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">About</h3>
          {isLoading ? (
            <SkeletonBlock />
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              Know Your Product is an AI-powered tool that helps teams quickly understand, explore, and ask questions about a product using their existing documents and designs.
            </p>
          )}
        </div>

        {/* How It Works */}
        <div>
          <h3 className="text-sm font-medium text-foreground mb-2">How It Works</h3>
          {isLoading ? (
            <SkeletonBlock />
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
            <h4 className="text-sm font-medium text-foreground mb-1">Confidence: High</h4>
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
