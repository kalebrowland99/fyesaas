import { Marquee } from "@/components/ui/marquee"

const Logos = {
  stripe: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/stripe.jpeg" alt="Stripe" className="h-8" />
      Stripe
    </div>
  ),
  notion: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/notion.png" alt="Notion" className="h-8" />
      Notion
    </div>
  ),
  calendly: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/calendly.svg" alt="Calendly" className="h-8" />
      Calendly
    </div>
  ),
  slack: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/slack.png" alt="Slack" className="h-8" />
      Slack
    </div>
  ),
  zoom: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/zoom.svg" alt="Zoom" className="h-8" />
      Zoom
    </div>
  ),
  zapier: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/zapier.svg" alt="Zapier" className="h-8" />
      Zapier
    </div>
  ),
  googleContacts: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/google-contacts.svg" alt="Contacts" className="h-8" />
      Contacts
    </div>
  ),
  meta: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/meta.svg" alt="Meta" className="h-8" />
      Meta
    </div>
  ),
  quickbooks: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/quickbooks.svg" alt="QuickBooks" className="h-8" />
      QuickBooks
    </div>
  ),
  googleCalendar: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/google-calendar.svg" alt="Calendar" className="h-8" />
      Calendar
    </div>
  ),
  chrome: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/chrome.svg" alt="Chrome" className="h-8" />
      Chrome
    </div>
  ),
  gmail: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/gmail.svg" alt="Gmail" className="h-8" />
      Gmail
    </div>
  ),
  flodesk: () => (
    <div className="h-fit flex items-center justify-start font-bold text-xl gap-3">
      <img src="/logos/flodesk.svg" alt="Flodesk" className="h-8" />
      Flodesk
    </div>
  ),
};

export function MarqueeDemo() {
  const arr = [
    Logos.stripe, 
    Logos.notion, 
    Logos.calendly, 
    Logos.slack, 
    Logos.zoom,
    Logos.zapier,
    Logos.googleContacts,
    Logos.meta,
    Logos.quickbooks,
    Logos.googleCalendar,
    Logos.chrome,
    Logos.gmail,
    Logos.flodesk
  ]

  return (
    <section className="-mt-8 pb-8 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <Marquee pauseOnHover className="[--duration:20s]">
          {arr.map((Logo, index) => (
            <div
              key={index}
              className="relative h-full w-fit mx-[2rem] sm:mx-[4rem] flex items-center justify-start"
            >
              <Logo />
            </div>
          ))}
        </Marquee>
      </div>
    </section>
  )
} 