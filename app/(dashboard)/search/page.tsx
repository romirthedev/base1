import { Header } from "@/components/layout/Header";
import { AISearchChat } from "@/components/search/AISearchChat";

export default function SearchPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="AI Search" />
      <div className="flex-1 overflow-hidden">
        <AISearchChat />
      </div>
    </div>
  );
}
