import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Renders a real scannable QR code safely via PNG data URL (avoids raw HTML injection).
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 180, className = '', label }) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [err, setErr] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(url => {
        if (active) {
          setDataUrl(url);
          setErr('');
        }
      })
      .catch(() => {
        if (active) setErr('Не удалось построить QR-код');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (err) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-slate-300 bg-slate-100 p-4 text-xs text-slate-600 ${className}`} style={{ width: size, height: size }}>
        {err}
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center gap-2 rounded-2xl bg-white p-3 shadow-sm border border-slate-200 ${className}`}>
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label || `QR-код: ${value}`}
          width={size}
          height={size}
          className="rounded-lg block"
        />
      ) : (
        <div className="rounded-lg bg-slate-100 animate-pulse" style={{ width: size, height: size }} />
      )}
      {label && <span className="text-[11px] font-medium text-slate-600 text-center max-w-[200px] truncate">{label}</span>}
    </div>
  );
};
