"use client";

import { signOut } from "@/app/sign-in/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Brand } from "./brand";
import { guideLink, workspaceLinks } from "./navigation";

const links = [...workspaceLinks, guideLink];

function WorkspaceNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Workspace" className="sidebar-nav">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          title={label}
          aria-current={href === pathname ? "page" : undefined}
          onClick={onNavigate}
        >
          <Icon size={17} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function ProfileMenu({ name }: { name: string }) {
  return (
    <details
      className="profile-menu"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label="User profile" title="User profile">
        <span className="avatar" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="profile-label">
          <strong>{name}</strong>
          <small>Personal workspace</small>
        </span>
        <ChevronsUpDown
          className="profile-label"
          size={15}
          aria-hidden="true"
        />
      </summary>
      <div
        className="profile-links"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a"))
            event.currentTarget.closest("details")?.removeAttribute("open");
        }}
      >
        <Link href="/settings">
          <Settings size={15} aria-hidden="true" />
          Preferences
        </Link>
        <form action={signOut}>
          <button className="drawer-sign-in" type="submit">
            <LogOut size={16} />
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}

export function WorkspaceShell({
  children,
  name,
}: Readonly<{ children: React.ReactNode; name: string }>) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const current =
    links.find((item) => item.href === pathname)?.label ?? "Workspace";
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="workspace" data-collapsed={collapsed}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar" id="workspace-sidebar">
        <Brand />
        <p className="sidebar-label">Workspace</p>
        <WorkspaceNav pathname={pathname} />
        <ProfileMenu name={name} />
      </aside>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        aria-label="Workspace navigation"
      >
        <div className="drawer-header">
          <Brand />
          <button
            type="button"
            className="icon-button"
            aria-label="Close navigation"
            autoFocus
            onClick={() => drawer.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <WorkspaceNav
          pathname={pathname}
          onNavigate={() => drawer.current?.close()}
        />
        <form action={signOut}>
          <button className="drawer-sign-in" type="submit">
            <LogOut size={17} />
            Sign out
          </button>
        </form>
      </dialog>
      <div className="work-area">
        <header className="topbar">
          <button
            type="button"
            className="icon-button desktop-collapse"
            aria-controls="workspace-sidebar"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
          >
            <CollapseIcon size={18} />
          </button>
          <button
            type="button"
            className="icon-button mobile-toggle"
            aria-haspopup="dialog"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={21} />
          </button>
          <nav aria-label="Breadcrumb" className="breadcrumb">
            <Link href="/dashboard">Workspace</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{current}</span>
          </nav>
          <div className="topbar-tools">
            <ThemeSwitcher />
            <div className="mobile-profile">
              <ProfileMenu name={name} />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="workspace-content">
          {children}
        </main>
      </div>
    </div>
  );
}
