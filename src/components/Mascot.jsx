import { cn } from "./ui/cn";

export function Mascot({ mood = "default", size = 96, className }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}mascot/mascot-${mood}.png`}
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={cn("no-print mascot-pop inline-block shrink-0 select-none object-contain", className)}
    />
  );
}
