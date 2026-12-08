import { cn } from '@/lib/utils';
import { Platform, TextInput, type TextInputProps } from 'react-native';

// RN Reusables' input (shadcn/ui for React Native). 16 px text so iOS never zooms into the field.
function Input({ className, ...props }: TextInputProps & React.RefAttributes<TextInput>) {
  return (
    <TextInput
      className={cn(
        'border-input bg-background text-foreground flex h-11 w-full min-w-0 flex-row items-center rounded-md border px-3 py-1 text-base leading-5 shadow-sm shadow-black/5',
        props.editable === false && cn('opacity-50', Platform.select({ web: 'disabled:pointer-events-none disabled:cursor-not-allowed' })),
        Platform.select({
          web: cn('placeholder:text-muted-foreground outline-none transition-[color,box-shadow] focus-visible:ring-[3px]'),
          native: 'placeholder:text-muted-foreground/50',
        }),
        className
      )}
      {...props}
    />
  );
}

export { Input };
