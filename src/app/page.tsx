import Link from "next/link";
import { Backdrop, Equalizer, PoweredBy, Wordmark } from "@/components/Brand";
import { HowItWorks } from "@/components/HowItWorks";
import { PartyPhoto } from "@/components/PartyPhoto";
import { SlideIn } from "@/components/SlideIn";
import { DEFAULT_SETTINGS } from "@/lib/ranking";
import { JoinByCode } from "./JoinByCode";

const HOST_STEPS = [
  ["Create your party", "Free. Give it a name and you get a party code."],
  ["Pick tonight's vibes, or keep it open", "Choose up to 6 vibes, like R&B or Afrobeats. Or skip it for an open queue where any song goes."],
  ["Put up the QR", "Print it, post it, or show it on a screen."],
  ["Play the crowd's queue", "The queue plays through Offtrack while you party."],
];

export default function Home() {
  return (
    <main className="home relative flex min-h-dvh flex-col items-center px-6 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <Backdrop />
      <SlideIn />
      <section className="flex w-full max-w-xl flex-col items-center text-center">
        <Equalizer className="mb-6 h-10" bars={7} />
        <div className="relative w-full px-2 pb-6 pt-16 sm:pt-24">
          <PartyPhoto className="-inset-x-6 -top-6 bottom-0 opacity-60 sm:-inset-x-40" />
          <div className="hero relative">
            <p className="inline-block rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold tracking-[0.35em] uppercase backdrop-blur">
              Welcome to
            </p>
            <h1 className="mt-3">
              <span className="neon-only">
                <Wordmark size="xl" />
              </span>
              {/* Gold look: the two words drop in one after the other (globals.css). */}
              <span className="gold-only hero-title font-display text-[clamp(2.25rem,12vw,6rem)] font-black tracking-tight whitespace-nowrap">
                <span className="hero-ring" aria-hidden />
                <span className="hero-word text-gradient">WE</span>{" "}
                <span className="hero-word hero-word-2 text-gradient">PARTY</span>
              </span>
            </h1>
            <p className="hero-line mt-4 font-display text-[clamp(1.5rem,7vw,2.5rem)] leading-tight font-black">
              Where <span className="text-gradient">YOU</span> control the vibes.
            </p>
            <p className="hero-line hero-line-2 mt-3 text-sm font-extrabold tracking-[0.3em] text-lime uppercase sm:text-base">
              We take back the party.
            </p>
          </div>
        </div>
        <p className="hero-rest mt-4 max-w-md text-base text-white/85">
          No more one person hogging the aux. Everyone at the party picks songs, hearts the best ones, and the crowd
          decides what plays next.
        </p>
        <div className="hero-rest mt-8 w-full max-w-sm">
          <JoinByCode />
          <Link href="/get" className="btn btn-ghost hide-in-app mt-4 w-full py-3">
            Get the app
          </Link>
          <Link href="/parties" className="tap mt-4 inline-block text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
            Looking for a party? See upcoming parties →
          </Link>
          <a href="#host" className="tap mt-2 inline-block text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
            Throwing a party? Host it free ↓
          </a>
        </div>
      </section>

      <div className="mt-16 flex w-full justify-center">
        <HowItWorks maxPicks={DEFAULT_SETTINGS.maxPicks} />
      </div>

      <section id="host" aria-labelledby="host-steps" className="glass mt-10 scroll-mt-6 w-full max-w-3xl rounded-3xl p-6 text-left">
        <h2 id="host-steps" className="font-display text-xl font-black sm:text-2xl">
          Throwing a party? <span className="text-gradient">Host it free.</span>
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {HOST_STEPS.map(([title, body], i) => (
            <li key={title} data-slide={i % 2 ? "right" : "left"}>
              <div className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-black" aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold">{title}</p>
                  <p className="text-sm text-muted">{body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
          {/* The sign-up form, not /host: that sends new people to a sign-in screen. Signed-in hosts go on to their dashboard. */}
          <Link href="/host/signup" className="btn btn-primary w-full px-6 py-3.5 sm:w-auto">
            Sign up to host
          </Link>
          <p className="text-sm text-muted">
            Already a host?{" "}
            <Link href="/host" className="tap text-white underline underline-offset-2">Sign in</Link>
          </p>
        </div>
      </section>

      <footer className="mt-14 flex flex-col items-center gap-4">
        <PoweredBy />
        <nav className="flex flex-wrap justify-center gap-x-4 text-xs text-muted">
          <Link href="/parties" className="tap hover:text-white">Upcoming parties</Link>
          <Link href="/support" className="tap hover:text-white">Help</Link>
          <Link href="/privacy" className="tap hover:text-white">Privacy</Link>
          <Link href="/terms" className="tap hover:text-white">Terms</Link>
          <Link href="/host/signup" className="tap font-bold text-white hover:underline">Host the party</Link>
        </nav>
      </footer>
    </main>
  );
}
