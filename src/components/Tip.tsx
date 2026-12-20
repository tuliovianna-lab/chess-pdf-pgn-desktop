import type { FocusEvent, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** With the keyboard the focus shows the tip. Without it, the tip would appear by itself when a screen opens. */
function onlyFromKeyboard(event: FocusEvent<HTMLElement>) {
  if (!event.currentTarget.matches(":focus-visible")) event.preventDefault();
}

export function Tip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={onlyFromKeyboard}>{children}</TooltipTrigger>
      <TooltipContent sideOffset={4}>{text}</TooltipContent>
    </Tooltip>
  );
}
