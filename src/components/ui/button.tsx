import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

const buttonStyles = cva("button", {
  variants: { variant: { primary: "button-primary", outline: "button-outline", quiet: "button-quiet" } },
  defaultVariants: { variant: "primary" },
});

type Props = React.ComponentProps<"button"> & VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ asChild, variant, className, ...props }: Props) {
  const Component = asChild ? Slot : "button";
  return <Component className={buttonStyles({ variant, className })} {...props} />;
}

