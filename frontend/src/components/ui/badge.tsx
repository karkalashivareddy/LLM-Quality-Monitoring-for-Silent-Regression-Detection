import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary border border-primary/20",
        secondary: "bg-secondary text-secondary-foreground border border-transparent",
        destructive: "bg-destructive/10 text-destructive border border-destructive/20",
        success: "bg-ok/10 text-ok border border-ok/20",
        warning: "bg-inconclusive/10 text-inconclusive border border-inconclusive/20",
        info: "bg-accent/10 text-accent border border-accent/20",
        outline: "bg-transparent text-foreground border border-border",
      },
      size: {
        default: "h-5 px-2",
        sm: "h-4 px-1.5 text-[10px]",
        lg: "h-6 px-3 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, size, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(badgeVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </div>
    )
  }
);
Badge.displayName = "Badge";

export { Badge, badgeVariants };