import { useState, useEffect } from "react";
import Header from "@/components/Header";
import ProductSummaryCard from "@/components/ProductSummaryCard";
import FileUploadCard from "@/components/FileUploadCard";
import ChatSidebar, { ChatToggleButton } from "@/components/ChatSidebar";

const Index = () => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | undefined>();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="flex">
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Pass jobId to ProductSummaryCard */}
            <ProductSummaryCard jobId={currentJobId} />
            
            {/* FileUploadCard - needs to notify when job completes */}
            <FileUploadCard onJobComplete={(jobId) => setCurrentJobId(jobId)} />
          </div>
        </main>

        {/* Pass jobId to ChatSidebar */}
        <ChatSidebar 
          isOpen={isChatOpen} 
          onClose={() => setIsChatOpen(false)}
          jobId={currentJobId}
        />
      </div>

      <ChatToggleButton onClick={() => setIsChatOpen(true)} />
    </div>
  );
};

export default Index;