import { Loader2 } from 'lucide-react';

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
    </div>
  );
}
