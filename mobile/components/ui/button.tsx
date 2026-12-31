import { TextClassContext } from '@/components/ui/text';
import { Raised, type Lip } from '@/components/ui/raised';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { Platform, Pressable, type PressableProps, type View } from 'react-native';

// Chunky keys: see raised.tsx. Text-only buttons (ghost, link) stay flat.
const buttonVariants = cva('group shrink-0 flex-row items-center justify-center gap-2 rounded-2xl', {
  variants: {
    variant: {
      default: 'bg-primary',
      destructive: 'bg-destructive',
      outline: 'border-2 border-border bg-background',
      secondary: 'bg-secondary',
      gold: 'bg-gold',
      ghost: 'active:bg-accent',
      link: '',
    },
    size: {
      default: 'h-[50px] px-5',
      sm: 'h-9 gap-1.5 rounded-xl px-3.5',
      lg: 'h-14 px-6',
      icon: 'size-12',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

const LIPS: Partial<Record<NonNullable<ButtonProps['variant']>, Lip>> = {
  default: 'primary',
  destructive: 'destructive',
  outline: 'outline',
  secondary: 'secondary',
  gold: 'gold',
};

const buttonTextVariants = cva(cn('text-foreground text-base font-extrabold', Platform.select({ web: 'pointer-events-none' })), {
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

type ButtonProps = PressableProps & React.RefAttributes<View> & { className?: string } & VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, ...props }: ButtonProps) {
  // A button that can't be pressed yet is grey, not a washed-out version of itself.
  const shown = props.disabled && (variant ?? 'default') !== 'ghost' && variant !== 'link' ? 'secondary' : (variant ?? 'default');
  const lip = LIPS[shown];
  const look = cn(buttonVariants({ variant: shown, size }), className);
  return (
    <TextClassContext.Provider value={cn(buttonTextVariants({ variant: shown, size }), props.disabled && 'text-muted-foreground')}>
      {lip ? (
        <Raised lip={lip} depth={size === 'sm' ? 3 : 4} feel="click" className={look} {...props} />
      ) : (
        <Pressable role="button" className={cn(props.disabled && 'opacity-50', look)} {...props} disabled={!!props.disabled} />
      )}
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
