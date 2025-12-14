import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showText?: boolean;
}

const sizeClasses = {
  sm: 'h-8 max-w-[120px]',
  md: 'h-12 max-w-[180px]',
  lg: 'h-16 max-w-[240px]',
};

const textSizeClasses = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
};

const iconSizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const dotSizeClasses = {
  sm: 'h-2 w-2',
  md: 'h-3 w-3',
  lg: 'h-4 w-4',
};

export default function AppLogo({ size = 'md', className, showText = true }: AppLogoProps) {
  const { data } = useQuery({
    queryKey: ['appLogo'],
    queryFn: api.getLogo,
    staleTime: 1000 * 60 * 5,
  });

  const logoUrl = data?.logo;

  if (logoUrl) {
    return (
      <img 
        src={logoUrl} 
        alt="ASD Diagnostyka" 
        className={cn(sizeClasses[size], 'object-contain', className)}
        data-testid="img-app-logo"
      />
    );
  }

  return (
    <div className={cn("flex items-center gap-2", className)} data-testid="text-app-logo">
      <div className={cn(
        "rounded-lg bg-primary/10 flex items-center justify-center",
        iconSizeClasses[size]
      )}>
        <div className={cn("rounded-full bg-primary", dotSizeClasses[size])} />
      </div>
      {showText && (
        <span className={cn(
          "font-heading font-bold text-primary tracking-tight",
          textSizeClasses[size]
        )}>
          ASD Diagnostyka
        </span>
      )}
    </div>
  );
}
