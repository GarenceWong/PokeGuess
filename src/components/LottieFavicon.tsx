import { useEffect, useRef } from 'react';

const CYAN  = '#00d4ff';
const WHITE = '#ffffff';
const DARK  = '#020c1b';
const BAND  = 'rgba(0,0,0,0.18)';

export default function LottieFavicon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const size = 64;
    canvas.width  = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;
    const r  = size / 2 - 2;

    // Clip to circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Bottom half — white
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, cy, size, cy + r);

    // Top half — cyan
    ctx.fillStyle = CYAN;
    ctx.fillRect(0, 0, size, cy);

    // Middle band
    ctx.fillStyle = BAND;
    ctx.fillRect(0, cy - 4, size, 8);

    // Restore clip, draw ring
    ctx.restore?.();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Center button outer
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = BAND;
    ctx.fill();

    // Center button inner
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = DARK;
    ctx.fill();

    // Center button border
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const faviconLink = document.getElementById('favicon') as HTMLLinkElement | null;
    if (faviconLink) faviconLink.href = canvas.toDataURL('image/png');
  }, []);

  return <canvas ref={canvasRef} style={{ display: 'none' }} aria-hidden="true" />;
}
