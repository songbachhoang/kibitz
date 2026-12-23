import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type GestureResponderEvent } from 'react-native';

// Chunky, game-style buttons: a darker lip under the face that sinks when pressed (the lip shrinks
// and the face moves down by the same amount, so nothing below shifts), and a light haptic tap.
const LIP = 'border-b-4 active:mt-[2px] active:border-b-2';

const buttonVariants = cva('group shrink-0 flex-row items-center justify-center gap-2 rounded-xl', {
  variants: {
    variant: {
      default: cn('bg-primary border-primary-lip', LIP),
      destructive: cn('bg-destructive border-red-800', LIP),
      outline: cn('bg-card border-2 border-border active:bg-accent'),
      secondary: cn('bg-secondary border-secondary-lip', LIP),
      gold: cn('bg-gold border-gold-lip', LIP),
      ghost: 'active:bg-accent',
      link: '',
    },
    size: {
      default: 'h-[52px] px-5',
      sm: 'h-10 gap-1.5 rounded-lg px-3',
      lg: 'h-14 px-6',
      icon: 'h-12 w-12',
    },
  },
  compoundVariants: [
    // Small buttons get a smaller lip.
    { size: 'sm', variant: ['default', 'secondary', 'destructive', 'gold'], className: 'border-b-[3px] active:border-b active:mt-[2px]' },
  ],
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

const buttonTextVariants = cva(cn('text-foreground text-base font-bold', Platform.select({ web: 'pointer-events-none' })), {
  variants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-white',
      outline: 'text-foreground',
      secondary: 'text-secondary-foreground',
      gold: 'text-[#2b1d00]',
      ghost: 'text-foreground',
      link: 'text-primary font-semibold group-active:opacity-70',
    },
    size: {
      default: '',
      sm: 'text-sm',
      lg: 'text-lg',
      icon: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

type ButtonProps = React.ComponentProps<typeof Pressable> & React.RefAttributes<typeof Pressable> & VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, onPressIn, ...props }: ButtonProps) {
  const pressIn = (e: GestureResponderEvent) => {
    if (variant !== 'link' && variant !== 'ghost') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPressIn?.(e);
  };
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <Pressable
        className={cn(props.disabled && 'opacity-50', buttonVariants({ variant, size }), className)}
        role="button"
        onPressIn={pressIn}
        {...props}
        // Never undefined: Android goes on calling a button disabled once it has been.
        disabled={!!props.disabled}
      />
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
