import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { FaqAccordion } from "@/components/public/FaqAccordion";
import { DataService } from "@/lib/services/data-service";

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const faqs = await DataService.getFaqs();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <FaqAccordion faqs={faqs} />
      </main>
      <Footer />
    </div>
  );
}
