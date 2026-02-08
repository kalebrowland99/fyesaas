import { TestimonialsColumn } from "@/components/ui/testimonials-columns-1";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

const testimonials = [
  {
    text: "I definitely liked booking using ChatMRR ✨ It was really fast and easy. The software worked perfectly.",
    image: "/images/testimonials/profile.svg",
    name: "Sarah Chen",
    role: "Wedding Photographer",
  },
  {
    text: "I am able to send contracts and invoices through a proposal in ChatMRR to keep everything in one place. It even sends payment reminders.",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    name: "Michael Rodriguez",
    role: "Wedding Videographer",
  },
  {
    text: "Love how I can collaborate with other creatives—found DJs and florists easily. That feature has been SO helpful 🤍",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    name: "Emily Johnson",
    role: "Floral Business",
  },
  {
    text: "It was so, so easy and I can go back in whenever I need to review the agreement.",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
    name: "David Kim",
    role: "Venue Hosting",
  },
  {
    text: "Helps me stay organized—automated workflows, templates, invoicing. Frees up hours to serve clients 😌  ",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face",
    name: "Jessica Martinez",
    role: "Business Consultant",
  },
  {
    text: "ChatMRR has given me hours of my life back and freed up work time to devote to my clients and planning. So worth it!!",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
    name: "Alex Thompson",
    role: "Virtual Assistant",
  },
  {
    text: "As a wedding planner, automating lead follow‑ups, contracts, and payments has been a total game‑changer! 💫",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
    name: "Rachel Davis",
    role: "Wedding Planner",
  },
  {
    text: "I can create templates for emails, proposals, invoices and more—makes client communication seamless.",
    image: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=150&h=150&fit=crop&crop=face",
    name: "James Wilson",
    role: "Party Rentals",
  },
  {
    text: "ChatMRR is an all‑in‑one tool—forms, contracts, invoices, payments, scheduling. Makes running a catering biz simple 😊",
    image: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=150&h=150&fit=crop&crop=face",
    name: "Lisa Anderson",
    role: "Catering and Culinary",
  },
];

const firstColumn = testimonials.slice(0, 3);
const secondColumn = testimonials.slice(3, 6);
const thirdColumn = testimonials.slice(6, 9);

const Testimonials = () => {
  return (
    <section className="bg-background my-20 relative">
      <div className="max-w-7xl z-10 mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true }}
          className="flex flex-col items-center justify-center max-w-[940px] mx-auto"
        >
          <div className="flex justify-center">
            <div className="border py-1 px-4 rounded-lg">Testimonials</div>
          </div>

          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tighter mt-5">
            Loved by thousands of businesses
          </h2>
          <p className="text-center mt-5 opacity-75">
            See what our customers have to say about ChatMRR.
          </p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8"
          >
            <a 
              href="/signup" 
              className="cta-button bg-[#6B46FF] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-[16px] sm:text-xl font-semibold hover:bg-[#5B3AE8] transition-all shadow-lg shadow-[#6B46FF]/20 inline-block"
            >
              Try it out <ArrowRight className="ml-2 h-4 w-4 inline" />
            </a>
          </motion.div>
        </motion.div>

        <div className="flex justify-center gap-6 mt-10 [mask-image:linear-gradient(to_bottom,transparent,black_25%,black_75%,transparent)] max-h-[740px] overflow-hidden">
          <TestimonialsColumn testimonials={firstColumn} duration={15} />
          <TestimonialsColumn testimonials={secondColumn} className="hidden md:block" duration={19} />
          <TestimonialsColumn testimonials={thirdColumn} className="hidden lg:block" duration={17} />
        </div>
      </div>
    </section>
  );
};

export default Testimonials; 