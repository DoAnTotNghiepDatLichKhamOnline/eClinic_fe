import { useAuth } from "@/shared/context/AuthContext";
import { useProductTour } from "@/hooks/useProductTour";
import { homeGuestTourSteps } from "@/shared/tourSteps";
import { Header } from "./components/header/Header";
import { Hero } from "./components/hero/Hero";
import { TrustBar } from "./components/trust-bar/TrustBar";
import { SpecialtiesSection } from "./components/specialties/SpecialtiesSection";
import { DoctorsSection } from "./components/doctors/DoctorsSection";
import { CtaSection } from "./components/cta/CtaSection";
import { Footer } from "./components/footer/Footer";

/** Landing page composition. Page-specific UI stays inside the landing feature. */
export function LandingPage() {
  const { user, isLoadingSession } = useAuth();
  const isGuestReady = !isLoadingSession && !user;

  useProductTour({
    pageKey: "home_guest",
    steps: homeGuestTourSteps,
    enabled: isGuestReady,
    autoStart: isGuestReady,
  });

  return (
    <>
      <Header />

      <main>
        <span id="top" />
        <Hero />
        <TrustBar />
        <SpecialtiesSection featured />
        <DoctorsSection featured />
        <CtaSection />
      </main>

      <Footer />
    </>
  );
}
