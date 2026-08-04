import { cn } from "@/lib/utils";
import { Info, AlertTriangle, AlertCircle } from "lucide-react";

interface CalloutProps {
  variant?: 'info' | 'warning' | 'note' | 'tip' | 'important' | 'caution';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Callout({ variant = 'info', title, children, className }: CalloutProps) {
  const variants = {
    info: {
      container: "bg-signal-teal/5 border-signal-teal/30 border-l-signal-teal",
      icon: <Info className="h-5 w-5 text-signal-teal" />,
      title: "text-signal-teal",
    },
    tip: {
      container: "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 border-l-emerald-500",
      icon: <Info className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
      title: "text-emerald-800 dark:text-emerald-300 font-bold",
    },
    warning: {
      container: "bg-signal-amber/5 border-signal-amber/30 border-l-signal-amber",
      icon: <AlertTriangle className="h-5 w-5 text-signal-amber" />,
      title: "text-signal-amber-foreground dark:text-signal-amber",
    },
    note: {
      container: "bg-alert-coral/5 border-alert-coral/30 border-l-alert-coral",
      icon: <AlertCircle className="h-5 w-5 text-alert-coral" />,
      title: "text-alert-coral",
    },
    important: {
      container: "bg-purple-50 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800 border-l-purple-500",
      icon: <AlertCircle className="h-5 w-5 text-purple-600 dark:text-purple-400" />,
      title: "text-purple-800 dark:text-purple-300 font-bold",
    },
    caution: {
      container: "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 border-l-red-500",
      icon: <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />,
      title: "text-red-800 dark:text-red-300 font-bold",
    },
  };

  const style = variants[variant] || variants.info;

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
