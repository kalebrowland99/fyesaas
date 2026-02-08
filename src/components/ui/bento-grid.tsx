import { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const BentoGrid = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "grid w-full auto-rows-[11rem] grid-cols-2 gap-3 md:auto-rows-[22rem] md:grid-cols-3 md:gap-4",
        className,
      )}
    >
      {children}
    </div>
  );
};

const BentoCard = ({
  name,
  className,
  background,
  Icon,
  description,
  isSmallCard,
  mobileIconAdjust,
  hideMobileDescription,
}: {
  name: string;
  className: string;
  background: ReactNode;
  Icon: any;
  description: string;
  isSmallCard?: boolean;
  mobileIconAdjust?: boolean;
  hideMobileDescription?: boolean;
}) => (
  <div
    key={name}
    className={cn(
      "group relative col-span-3 flex flex-col justify-between overflow-hidden rounded-xl",
      // light styles
      "bg-white [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]",
      // dark styles
      "transform-gpu dark:bg-black dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset]",
      className,
    )}
  >
    <div>{background}</div>
    <div className="pointer-events-none z-10 flex transform-gpu flex-col gap-1 p-4 pt-6 md:p-6 md:pt-8 transition-all duration-300">
      <Icon className={cn(
        "h-10 w-10 md:h-12 md:w-12 origin-left transform-gpu text-neutral-700 transition-all duration-300 ease-in-out group-hover:scale-75",
        isSmallCard && "group-hover:translate-y-1",
        mobileIconAdjust && "md:group-hover:translate-y-0 group-hover:translate-y-2 group-hover:scale-[0.65] md:group-hover:scale-75"
      )} />
      <h3 className="text-lg md:text-xl font-semibold text-neutral-700 dark:text-neutral-300">
        {name}
      </h3>
      <p className={cn(
        "max-w-lg text-sm md:text-base text-neutral-400 pb-2",
        hideMobileDescription && "hidden sm:block"
      )}>{description}</p>
    </div>

    <div className="pointer-events-none absolute inset-0 transform-gpu transition-all duration-300 group-hover:bg-black/[.03] group-hover:dark:bg-neutral-800/10" />
  </div>
);

export { BentoCard, BentoGrid }; 