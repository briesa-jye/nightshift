import Header from "@/components/Header";
import Hero from "@/components/Hero";
import { Band, Handover, Jobs, Doors, Story, Stats } from "@/components/Sections1";
import { Features, Work, Platform, Systems, Pricing, Controls, Start, Faq } from "@/components/Sections2";
import { Cta, Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Band />
        <Handover />
        <section className="goals-wrap" id="jobs" style={{ background: "#fff", marginTop: -28, borderRadius: "28px 28px 0 0", position: "relative", zIndex: 6, paddingBottom: "var(--section-md)" }}>
          <Jobs />
          <Doors />
        </section>
        <Story />
        <Stats />
        <Features />
        <Work />
        <Platform />
        <Systems />
        <Pricing />
        <Controls />
        <Start />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
