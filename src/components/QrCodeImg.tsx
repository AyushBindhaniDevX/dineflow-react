import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImgProps {
  value: string;
  size?: number;
  className?: string;
}

export const QrCodeImg: React.FC<QrCodeImgProps> = ({ value, size = 160, className = '' }) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: size, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        className={`bg-slate-100 rounded-xl animate-pulse ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return <img src={src} alt="Table QR Code" width={size} height={size} className={`rounded-xl ${className}`} />;
};
