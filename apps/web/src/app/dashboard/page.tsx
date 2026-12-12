import DocumentsPanel from "@/components/DocumentsPanel";

export default function DashboardPage() {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold">Your documents</h1>
      <DocumentsPanel />
    </section>
  );
}