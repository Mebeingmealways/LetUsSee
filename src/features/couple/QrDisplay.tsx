import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrDisplayProps {
  text: string;
  size?: number;
}

export function QrDisplay({ text, size = 220 }: QrDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(text, {
      width: size,
      margin: 1,
      color: { dark: "#0b1020", light: "#ffffffee" },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(null));
  }, [text, size]);

  if (!dataUrl) {
    return (
      <div
        className="glass flex items-center justify-center rounded-2xl"
        style={{ width: size, height: size }}
      >
        <span className="subtle text-xs">Rendering QR…</span>
      </div>
    );
  }

  return (
    <div
      className="glass-strong inline-block rounded-2xl p-3"
      style={{ width: size + 24, height: size + 24 }}
    >
      <img
        src={dataUrl}
        alt="Couple room QR"
        width={size}
        height={size}
        className="rounded-xl"
      />
    </div>
  );
}
