import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex h-[22px] w-fit shrink-0 items-center justify-center gap-1 rounded-full border border-transparent px-2 text-[11px] leading-[14px] font-bold whitespace-nowrap [&>svg]:size-3 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a&]:hover:bg-brand-blue-hover",
        secondary:
          "bg-muted text-admin-strong [a&]:hover:bg-muted/80",
        destructive:
          "bg-danger-tint text-danger-fg [a&]:hover:bg-danger-tint/80",
        outline:
          "border-border bg-card text-admin-strong [a&]:hover:bg-muted",
        ghost: "[a&]:hover:bg-muted [a&]:hover:text-admin-ink",
        link: "text-primary underline-offset-4 [a&]:hover:underline",
        /* Canonical semantic pill tones from admin.css (.p-*) */
        info: "bg-info-bg text-info-fg",
        success: "bg-success-bg text-success-fg",
        warning: "bg-warning-bg text-warning-fg",
        danger: "bg-danger-tint text-danger-fg",
        neutral: "bg-muted text-admin-strong",
        violet: "bg-violet-bg text-violet-fg",
        ink: "bg-admin-ink text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
