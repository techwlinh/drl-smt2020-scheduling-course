import { cn } from "@/lib/utils";
import { Info, AlertTriangle, AlertCircle } from "lucide-react";

interface CalloutProps {
  variant?: 'info' | 'warning' | 'note';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Callout({ variant = 'info', title, children, className }: CalloutProps) {
  const variants = {
    info: {
      container: "bg-signal-teal/5 border-signal-teal/30",
      icon: <Info className="h-5 w-5 text-signal-teal" />,
      title: "text-signal-teal",
    },
    warning: {
      container: "bg-signal-amber/5 border-signal-amber/30",
      icon: <AlertTriangle className="h-5 w-5 text-signal-amber" />,
      title: "text-signal-amber-foreground dark:text-signal-amber",
    },
    note: {
      container: "bg-alert-coral/5 border-alert-coral/30",
      icon: <AlertCircle className="h-5 w-5 text-alert-coral" />,
      title: "text-alert-coral",
    }
  };

  const style = variants[variant];

  return (
    <div className={cn("my-6 flex gap-3 rounded-md border border-l-2 p-4", style.container, className)}>
      <div className="shrink-0 mt-0.5">{style.icon}</div>
      <div className="flex-1 space-y-1">
        {title && <h5 className={cn("font-medium leading-none tracking-tight", style.title)}>{title}</h5>}
        <div className="text-sm text-foreground/80 [&>p]:leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}
