import * as TooltipPrimitive from '@radix-ui/react-tooltip';

export default function Tooltip({ children, content, side = 'top', align = 'center', delayDuration = 0 }) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration} skipDelayDuration={0}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content className="tooltip" side={side} align={align} sideOffset={6}>
            {content}
            <TooltipPrimitive.Arrow className="tooltip__arrow" width={11} height={5} />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
