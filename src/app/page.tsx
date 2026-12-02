import { CinemaProvider } from "@/components/CinemaProvider";
import { Header } from "@/components/Header";
import { Awakening } from "@/components/Awakening";
import { Sculpted } from "@/components/Sculpted";
import { Performance } from "@/components/Performance";
import { Cockpit } from "@/components/Cockpit";
import { Engineering } from "@/components/Engineering";
import { Configurator } from "@/components/Configurator";
import { Cursor } from "@/components/Cursor";
import { Statement } from "@/components/Statement";

export default function Page() {
  return (
    <CinemaProvider>
      <Header />
      <Cursor />
      <noscript>
        <p className="noscript-note">JavaScript is off, so you are seeing the static edition of NOIR NØ1: every chapter, image and figure is here, without the cinematic scroll.</p>
      </noscript>
      <main id="main" tabIndex={-1}>
        <Awakening />
        <Sculpted />
        <Performance />
        <Cockpit />
        <Engineering />
        <Configurator />
        <Statement />
      </main>
    </CinemaProvider>
  );
}
