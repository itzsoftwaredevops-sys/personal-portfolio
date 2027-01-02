"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/data/siteConfig";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
  }
  return (
    <header
      id="top"
      className="mast"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          close();
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <div className="wrap mast-in">
        <Link
          className="mark"
          href="/"
          aria-label={siteConfig.name + " — Home"}
          onClick={close}
        >
          <Image src="/icon.png" alt="" width={54} height={54} unoptimized loading="eager" />
        </Link>
        <div className="nav-actions">
          <Link className="talk" href="/contact" onClick={close}>
            Let’s talk <ArrowUpRight size={17} />
          </Link>
          <button
            className="menu-toggle"
            ref={toggle}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav aria-label="Main" id="nav" className={open ? "shown" : ""}>
          {siteConfig.navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              aria-current={
                pathname === item.href
                  ? "page"
                  : pathname.startsWith(item.href + "/")
                    ? "location"
                    : undefined
              }
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
