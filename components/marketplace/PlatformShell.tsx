import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function PlatformShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar variant="solid" />
      <main className="flex-1 pt-20">{children}</main>
      <Footer />
    </div>
  );
}
