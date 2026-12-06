"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Layers, PanelLeft } from "lucide-react";
import { Brand } from "./brand";
import { guideLink, workspaceLinks } from "./navigation";

type NavItem = (typeof workspaceLinks)[number] | typeof guideLink;

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className="nav-link"
    >
      <Icon size={17} aria-hidden="true" />
      {item.label}
    </Link>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const current = [...workspaceLinks, guideLink].find(
    (item) => item.href === pathname,
  );
  return (
    <div className="workspace">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Workspace" className="sidebar-nav">
          <p className="nav-label">Workspace</p>
          {workspaceLinks.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={item.href === pathname}
            />
          ))}
          <p className="nav-label resource-label">Resources</p>
          <NavLink item={guideLink} active={pathname === guideLink.href} />
        </nav>
        <div className="workspace-identity">
          <span className="identity-icon">
            <Layers size={18} />
          </span>
          <div>
            <strong>Personal workspace</strong>
            <span>Local environment</span>
          </div>
        </div>
      </aside>
      <div className="work-area">
        <header className="topbar">
          <div className="crumb">
            <PanelLeft size={16} aria-hidden="true" />
            <span>Workspace</span>
            <ChevronRight size={13} aria-hidden="true" />
            <strong>{current?.label ?? "Page"}</strong>
          </div>
          <span className="preview-tag">
            <i aria-hidden="true" />
            Local preview
          </span>
        </header>
        <main id="main" tabIndex={-1} className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}
