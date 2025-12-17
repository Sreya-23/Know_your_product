import { useState, useEffect } from "react";
import Header from "@/components/Header";
import ProductSummaryCard from "@/components/ProductSummaryCard";
import FileUploadCard from "@/components/FileUploadCard";
import ChatSidebar, { ChatToggleButton } from "@/components/ChatSidebar";

const Index = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="flex">
        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Product Summary */}
            <ProductSummaryCard isLoading={isLoading} />
            
            {/* File Upload */}
            <FileUploadCard />
          </div>
        </main>

        {/* Chat Sidebar - Always visible on desktop */}
        <ChatSidebar 
          isOpen={isChatOpen} 
          onClose={() => setIsChatOpen(false)} 
        />
      </div>

      {/* Mobile Chat Toggle */}
      <ChatToggleButton onClick={() => setIsChatOpen(true)} />
    </div>
  );
};

export default Index;
