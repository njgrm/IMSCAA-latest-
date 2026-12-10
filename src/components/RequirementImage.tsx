import React, { useEffect, useState } from 'react';
import placeholderImage from '../assets/questionPlaceholder.png';

interface RequirementImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

/**
 * Requirement / event cover image.
 *
 * Real photos fill the frame with object-cover. When there is no photo (or the
 * file is missing) the question-mark placeholder is letterboxed inside the same
 * frame, so the whole icon stays visible instead of being cropped into a grey
 * blob by object-cover on a square source image.
 */
const RequirementImage: React.FC<RequirementImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showPlaceholder = !src || failed;

  return (
    <div className={`relative flex h-48 w-full items-center justify-center overflow-hidden bg-gray-900 ${className}`}>
      {showPlaceholder ? (
        <img
          src={placeholderImage}
          alt=""
          aria-hidden="true"
          className="h-24 w-24 object-contain opacity-60"
        />
      ) : (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
};

export default RequirementImage;
