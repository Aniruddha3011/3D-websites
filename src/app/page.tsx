"use client";

import { useEffect } from "react";
import { initLenis, destroyScroll } from "@/lib/scroll";
import { initSleepObserver } from "@/lib/sleep";

import Preloader from "@/components/sections/Preloader";
import Navigation from "@/components/sections/Navigation";
import Hero from "@/components/sections/Hero";
import Showroom from "@/components/sections/Showroom";
import Riders from "@/components/sections/Riders";
import Types from "@/components/sections/Types";
import Engineering from "@/components/sections/Engineering";
import Reels from "@/components/sections/Reels";
import Trade from "@/components/sections/Trade";
import FooterSection from "@/components/sections/Footer";
import Cart from "@/components/sections/Cart";

export default function Page() {
  useEffect(() => {
    initLenis();
    const stopSleep = initSleepObserver();
    return () => {
      stopSleep();
      destroyScroll();
    };
  }, []);

  return (
    <div className="page-shell">
      <Preloader />
      <Navigation />
      <main className="page-main">
        <Hero />
        <Showroom />
        <Riders />
        <Types />
        <Engineering />
        <Reels />
        <Trade />
        <FooterSection />
      </main>
      <Cart />
    </div>
  );
}
