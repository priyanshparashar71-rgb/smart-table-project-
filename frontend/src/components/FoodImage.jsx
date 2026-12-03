import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { resolveImageUrl } from '../utils/formatters';

const FoodImage = ({ src, alt, className = 'w-full aspect-[16/10] object-cover' }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveImageUrl(src);

  if (!resolved || failed) {
    return (
      <div
        className={`${className} bg-cream-200 flex flex-col items-center justify-center text-gold-600 gap-1.5`}
      >
        <UtensilsCrossed className="w-7 h-7" />
        <span className="text-xs font-medium text-espresso-600">Dish Photo</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};

export default FoodImage;
