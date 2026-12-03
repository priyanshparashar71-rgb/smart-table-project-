import { Star } from 'lucide-react';

const StarRating = ({ value = 0, onChange, size = 'md', readOnly = false }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  };
  const iconClass = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            onClick={() => !readOnly && onChange && onChange(star)}
            className={`${readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition-transform`}
            aria-label={`${star} star`}
          >
            <Star
              className={`${iconClass} ${
                filled ? 'fill-gold-400 text-gold-500' : 'text-cream-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

export default StarRating;
