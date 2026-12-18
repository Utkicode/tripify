import React from 'react';
import {
    Sun,
    Moon,
    Cloud,
    CloudSun,
    CloudRain,
    CloudSnow,
    CloudLightning,
    CloudFog
} from 'lucide-react';

const WeatherIcon = ({ kind = 'partly-cloudy', size = 14, strokeWidth = 1.75, className = '' }) => {
    const props = { size, strokeWidth, className };

    switch (kind) {
        case 'sun':
            return <Sun {...props} />;
        case 'moon':
            return <Moon {...props} />;
        case 'cloud':
            return <Cloud {...props} />;
        case 'rain':
            return <CloudRain {...props} />;
        case 'snow':
            return <CloudSnow {...props} />;
        case 'storm':
            return <CloudLightning {...props} />;
        case 'fog':
            return <CloudFog {...props} />;
        case 'partly-cloudy':
        default:
            return <CloudSun {...props} />;
    }
};

export default WeatherIcon;
