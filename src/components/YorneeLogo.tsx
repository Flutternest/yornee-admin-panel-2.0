import { cn } from "@/lib/utils";

interface YorneeLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
}

const iconSize = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-16 w-16",
} as const;

export function YorneeLogo({
  size = "md",
  showText = true,
  showTagline = false,
  className,
}: YorneeLogoProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <img
        src="/yornee-icon.png"
        alt="Yornee"
        className={cn("rounded-full shrink-0", iconSize[size])}
      />
      {showText && (
        <p
          className={cn(
            "font-bold leading-none tracking-[0.25em] text-foreground",
            size === "lg" ? "text-2xl" : "text-sm"
          )}
        >
          YORNEE
        </p>
      )}
      {showTagline && (
        <p className="text-xs font-normal tracking-[0.2em] uppercase text-muted-foreground">
          Plan. Chat. Travel.
        </p>
      )}
      {!showTagline && showText && (
        <p className="text-[10px] tracking-[0.15em] text-muted-foreground/70 uppercase -mt-1">
          Admin Panel
        </p>
      )}
    </div>
  );
}
