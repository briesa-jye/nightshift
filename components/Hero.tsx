import Link from "next/link";
import { Pilot } from "./ui";
import HeroDemo from "./HeroDemo";

export default function Hero() {
  return (
    <section className="hero on-dark">
      <div className="hero-bg"><div className="hero-orb" /></div>
      <div className="wrap hero-in">
        <h1>Close the office. Wake up to it done.</h1>
        <p className="lead">Nightshift does your property management back office overnight: receipting, reconciliation, arrears, invoices and month end. You get finished work to approve, not more software to run.</p>
        <div className="hero-ctas">
          <Pilot size="lg" />
          <Link href="/#how" className="btn btn-lg btn-ghost-light">See how it works</Link>
        </div>
      </div>
      <HeroDemo />
    </section>
  );
}
