import { Suspense, lazy, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useIdentity } from "@/features/identity/useIdentity";
import { OnboardingFlow } from "@/features/identity/OnboardingFlow";
import { AppShell } from "@/components/AppShell";
import { NationBackdrop } from "@/components/NationBackdrop";
import { SplashScreen } from "@/components/SplashScreen";
import Home from "@/routes/Home";

const Browse = lazy(() => import("@/routes/Browse"));
const Couple = lazy(() => import("@/routes/Couple"));
const Local = lazy(() => import("@/routes/Local"));
const Solo = lazy(() => import("@/routes/Solo"));
const Nearby = lazy(() => import("@/routes/Nearby"));
const Matches = lazy(() => import("@/routes/Matches"));
const Profile = lazy(() => import("@/routes/Profile"));

function PageFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="subtle">Loading…</div>
    </div>
  );
}

const SPLASH_KEY = "lss:splash:v1";

export default function App() {
  const { identity, loading } = useIdentity();
  const [splashDone, setSplashDone] = useState(
    () => !!sessionStorage.getItem(SPLASH_KEY)
  );

  function handleSplashDone() {
    sessionStorage.setItem(SPLASH_KEY, "1");
    setSplashDone(true);
  }

  // Show splash animation on very first visit this session
  if (!splashDone) {
    return <SplashScreen onDone={handleSplashDone} />;
  }

  if (loading) {
    return (
      <div className="relative min-h-dvh">
        <NationBackdrop />
        <div className="relative z-10 flex min-h-dvh items-center justify-center">
          <div className="subtle">Lighting the projector…</div>
        </div>
      </div>
    );
  }

  if (!identity) {
    return (
      <div className="relative min-h-dvh">
        <NationBackdrop />
        <div className="relative z-10">
          <OnboardingFlow onDone={() => {}} />
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/solo" element={<Solo />} />
          <Route path="/couple" element={<Couple />} />
          <Route path="/local" element={<Local />} />
          <Route path="/nearby" element={<Nearby />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}
