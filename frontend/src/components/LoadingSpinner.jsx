import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cream-100 text-espresso-700 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-gold-500" />
        <p className="text-sm font-medium">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-14 text-espresso-600 gap-2.5">
      <Loader2 className="w-7 h-7 animate-spin text-gold-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
