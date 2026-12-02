"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo, Pilot } from "./ui";

const links = [["How it works", "/#how"], ["The work", "/#work"], ["Pricing", "/#pricing"], ["Controls", "/#controls"], ["FAQ", "/#faq"]];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <>
      <header className={`hdr ${!menu && scrolled ? "scrolled" : ""}`}>
        <div className="wrap hdr-in">
          <div className="hdr-left">
            <Link href="/" aria-label="Nightshift home" onClick={() => setMenu(false)}><Logo /></Link>
            <nav aria-label="Main">
              {links.map(([t, h]) => <div key={t}><Link href={h}>{t}</Link></div>)}
            </nav>
          </div>
          <div className="hdr-cta"><Link href="/signin" className="btn btn-sm hdr-signin">Sign in</Link><Pilot /></div>
          <button className="hdr-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menu ? <path d="M6 6l14 14M20 6L6 20" /> : <path d="M4 9h18M4 17h18" />}
            </svg>
          </button>
        </div>
      </header>
      <div className={`mobile-menu ${menu ? "open" : ""}`} inert={!menu}>
        {links.map(([t, h]) => <Link key={t} href={h} onClick={() => setMenu(false)}>{t}</Link>)}
        <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 10 }}><Link href="/signin" className="btn btn-lg btn-ghost-light">Sign in</Link><Link href="/signup" className="btn btn-lg btn-lime">Try the platform</Link></div>
      </div>
    </>
  );
}
