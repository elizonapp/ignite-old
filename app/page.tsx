"use client"

import CTA from "./components/main/CTA";
import Footer from "./components/Footer";
import Hero from "./components/main/Hero";
import Navbar from "./components/Navbar";

export default function Home() {
  return (
    <div className="transition-all">
      <Navbar />
      <div className="pt-14">
        <Hero />
        <CTA />
        <Footer />
      </div>
    </div>
  );
}
