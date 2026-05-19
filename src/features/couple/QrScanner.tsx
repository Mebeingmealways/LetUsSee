import { useEffect, useRef } from "react";
import { Html5Qrcode, Html5QrcodeScannerState } from "html5-qrcode";

interface QrScannerProps {
  onResult: (text: string) => void;
  onError?: (err: string) => void;
}

const READER_ID = "letussee-qr-reader";

export function QrScanner({ onResult, onError }: QrScannerProps) {
  const ref = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    let cancelled = false;
    const scanner = new Html5Qrcode(READER_ID, { verbose: false });
    ref.current = scanner;

    (async () => {
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (cancelled) return;
            onResult(decodedText);
            scanner
              .stop()
              .then(() => {
                try {
                  scanner.clear();
                } catch {}
              })
              .catch(() => {});
          },
          () => {
            /* per-frame errors are noisy; swallow */
          }
        );
      } catch (e) {
        onError?.((e as Error).message);
      }
    })();

    return () => {
      cancelled = true;
      const s = ref.current;
      if (!s) return;
      const state = s.getState();
      if (state === Html5QrcodeScannerState.SCANNING) {
        s.stop()
          .then(() => {
            try {
              s.clear();
            } catch {}
          })
          .catch(() => {});
      } else {
        try {
          s.clear();
        } catch {}
      }
    };
  }, [onResult, onError]);

  return (
    <div
      id={READER_ID}
      className="glass mx-auto w-full max-w-xs overflow-hidden rounded-2xl"
    />
  );
}
