import { useEffect, useState } from 'react';
import { IMAGE_FALLBACK } from '../utils/format';

export default function Img({ src, alt = '', className = '', ...rest }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <img
      src={failed || !src ? IMAGE_FALLBACK : src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
