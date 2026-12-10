"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookMarked, GraduationCap, Library, Menu, Search, Settings, X } from "lucide-react";
import { openPalette } from "@/components/command-palette";
import { modules } from "@/content/registry";
import { cn } from "@/lib/utils";

const links = [
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/playground", label: "Playground", icon: Library },
  { href: "/glossary", label: "Glossary", icon: BookMarked },
  { href: "/progress", label: "Progress", icon: GraduationCap },
  { href: "/bookmarks", label: "Bookmarks", icon: BookMarked },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (full: boolean) => (
    <nav className="grid gap-1" aria-label="Primary">
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
              active ? "bg-surface-active text-text-primary" : "text-text-secondary hover:bg-surface-hover",
            )}
          >
            <Icon size={16} aria-hidden />
            <span className={full ? undefined : "max-lg:sr-only"}>{link.label}</span>
          </Link>
        );
      })}
      <p className={cn("mt-4 px-2 text-[11px] tracking-wide text-text-muted uppercase", full ? undefined : "hidden lg:block")}>
        Modules
      </p>
      {modules.map((module) => (
        <Link
          key={module.id}
          href={`/learn/${module.id}`}
          onClick={() => setOpen(false)}
          title={module.title}
          className={cn(
            "rounded-md px-2 py-1.5 text-[13px]",
            pathname.startsWith(`/learn/${module.id}`)
              ? "bg-surface-active text-text-primary"
              : "text-text-secondary hover:bg-surface-hover",
          )}
        >
          {full ? (
            module.title
          ) : (
            <>
              <span className="lg:hidden" aria-hidden>
                {module.title.slice(0, 1)}
              </span>
              <span className="hidden lg:inline">{module.title}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur">
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border md:hidden"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={16} />
        </button>
        <Link href="/" className="text-sm font-medium tracking-[-0.02em]">
          AI Atlas
        </Link>
        <button
          type="button"
          data-testid="command-trigger"
          onClick={openPalette}
          className="ml-auto inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-[13px] text-text-secondary"
        >
          <Search size={14} aria-hidden />
          Search
          <span className="numeric hidden text-text-muted sm:inline">⌘K</span>
        </button>
      </header>
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-12 hidden h-[calc(100vh-48px)] w-14 shrink-0 overflow-auto border-r border-border bg-sidebar p-2 md:block lg:w-[248px] lg:p-4">
          {nav(false)}
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute top-0 left-0 h-full w-[248px] overflow-auto bg-sidebar p-4 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-medium">Menu</p>
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
            {nav(true)}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
