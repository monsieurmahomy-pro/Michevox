"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  CalendarClock,
  Store,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  Search,
  ChevronsLeft,
  Megaphone,
  Workflow,
  Sparkles,
  Shield,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PlatformAccessBanner from "@/components/dashboard/PlatformAccessBanner";
import NotificationBell from "@/components/dashboard/NotificationBell";
import UserMenu from "@/components/dashboard/UserMenu";
import BrandLogo from "@/components/brand/BrandLogo";

const menuSections = [
  {
    label: "Principal",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: MessageSquare, label: "Messages", href: "/dashboard/messages" },
      { icon: Users, label: "Contacts", href: "/dashboard/contacts" },
      { icon: CalendarClock, label: "Planification", href: "/dashboard/schedule" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { icon: Megaphone, label: "Campagnes", href: "/dashboard/campaigns" },
      { icon: Workflow, label: "Automatisation", href: "/dashboard/automation" },
      { icon: Sparkles, label: "IA", href: "/dashboard/ai" },
      { icon: Users, label: "Équipe", href: "/dashboard/team" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { icon: Store, label: "Boutique", href: "/dashboard/shop" },
      { icon: Wallet, label: "Wallet", href: "/dashboard/wallet" },
      { icon: BarChart3, label: "Analytics", href: "/dashboard/stats" },
    ],
  },
  {
    label: "Système",
    items: [
      { icon: Settings, label: "Paramètres", href: "/dashboard/settings" },
    ],
  },
];

type SearchResult = {
  id: string;
  type: "contact" | "product" | "order";
  title: string;
  subtitle: string;
  href: string;
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    void fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { user?: { role: string } }) => setIsAdmin(d.user?.role === "admin"));
  }, []);

  useEffect(() => {
    void fetch("/api/messages/unread-count", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { unread: 0 }))
      .then((d: { unread?: number }) => setUnreadCount(d.unread ?? 0))
      .catch(() => setUnreadCount(0));
  }, [pathname]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      setSearchOpen(false);
      return;
    }

    const timeout = window.setTimeout(() => {
      void fetch(`/api/search?q=${encodeURIComponent(query)}`, { credentials: "include" })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d: { results?: SearchResult[] }) => {
          setSearchResults(d.results ?? []);
          setSearchOpen(true);
        })
        .catch(() => {
          setSearchResults([]);
          setSearchOpen(false);
        });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    const saved = localStorage.getItem("michevox-sidebar-collapsed");
    if (saved === "true") setCollapsed(true);
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("michevox-sidebar-collapsed", String(next));
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }

  function openSearchResult(result: SearchResult) {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(result.href);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r transition-all duration-300 ease-in-out",
          collapsed ? "w-[70px]" : "w-[280px]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className={cn("flex items-center h-16 border-b px-4", collapsed ? "justify-center" : "justify-between")}>
          <BrandLogo
            href="/dashboard"
            showName={!collapsed}
            className="min-w-0"
            nameClassName="text-lg truncate"
          />
          {!collapsed && (
            <button
              onClick={toggleCollapsed}
              className="hidden lg:flex p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {isAdmin && (
            <div>
              {!collapsed && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-2">
                  Administration
                </p>
              )}
              <div className="space-y-1">
                {[
                  { icon: Shield, label: "Centre admin", href: "/kp-admin" },
                  { icon: Lock, label: "Escrow ventes", href: "/kp-admin/escrow" },
                  { icon: Wallet, label: "Retraits", href: "/kp-admin/withdrawals" },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                        collapsed && "justify-center px-2",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className="h-5 w-5 flex-shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
          {menuSections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-2">
                  {section.label}
                </p>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href));
                  const badge =
                    item.href === "/dashboard/messages" && unreadCount > 0
                      ? unreadCount
                      : null;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                        collapsed && "justify-center px-2",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "drop-shadow-sm")} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && badge && (
                        <span className="ml-auto bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full h-5 min-w-5 flex items-center justify-center px-1.5">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div className="border-t p-3 space-y-2">
          <button
            onClick={toggleTheme}
            className={cn(
              "flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all",
              collapsed && "justify-center px-2"
            )}
            title={resolvedTheme === "dark" ? "Mode clair" : "Mode sombre"}
          >
            {resolvedTheme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            {!collapsed && <span>{resolvedTheme === "dark" ? "Mode clair" : "Mode sombre"}</span>}
          </button>

          {collapsed && (
            <button
              onClick={toggleCollapsed}
              className="flex items-center justify-center w-full rounded-xl px-2 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              title="Déplier la sidebar"
            >
              <ChevronsLeft className="h-5 w-5 rotate-180" />
            </button>
          )}

          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all",
              collapsed && "justify-center px-2"
            )}
            title="Déconnexion"
          >
            <LogOut className="h-5 w-5" />
            {!collapsed && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div
        className={cn(
          "transition-all duration-300",
          collapsed ? "lg:pl-[70px]" : "lg:pl-[280px]"
        )}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-40 h-16 glass border-b">
          <div className="flex items-center justify-between h-full px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="relative hidden md:block">
                <Input
                  icon={<Search className="h-4 w-4" />}
                  placeholder="Rechercher contacts, produits, commandes..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  className="w-72 h-9 bg-muted/50 border-0 focus-visible:ring-1"
                />
                {searchOpen && (
                  <div className="absolute left-0 top-11 w-96 max-w-[calc(100vw-2rem)] rounded-xl border bg-card shadow-lg overflow-hidden">
                    {searchResults.length > 0 ? (
                      <div className="py-2">
                        {searchResults.map((result) => (
                          <button
                            key={`${result.type}-${result.id}`}
                            onClick={() => openSearchResult(result)}
                            className="w-full text-left px-4 py-3 hover:bg-muted transition-colors"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-medium truncate">{result.title}</p>
                              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                {result.type}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-sm text-muted-foreground">
                        Aucun résultat trouvé.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <NotificationBell />
              <Button variant="ghost" size="icon-sm" className="md:hidden text-muted-foreground">
                <Search className="h-5 w-5" />
              </Button>
              <div className="h-6 w-px bg-border mx-1" />
              <UserMenu />
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-4 lg:p-6 animate-fade-in">
          <PlatformAccessBanner />
          {children}
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
