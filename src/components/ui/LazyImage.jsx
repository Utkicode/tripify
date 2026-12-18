import React, { useState } from 'react';

const LazyImage = ({ src, alt = '', className = '', ...props }) => {
    const [loaded, setLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);

    if (!src || hasError) return null;

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setHasError(true)}
            className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
            {...props}
        />
    );
};

export default LazyImage;
