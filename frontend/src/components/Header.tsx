import { Package } from "lucide-react";

const Header = () => {
  return (
    <header className="border-b border-border bg-card shadow-soft">
      <div className="container mx-auto px-4 py-4 flex items-center gap-3">
        <div className="p-2 rounded-lg gradient-primary shadow-glow">
          <Package className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground tracking-tight">
            Know Your Product
          </h1>
          <p className="text-sm text-muted-foreground">
            AI-powered product analysis
          </p>
        </div>
      </div>
    </header>
  );
};

export default Header;
