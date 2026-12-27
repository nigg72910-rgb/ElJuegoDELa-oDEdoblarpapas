import { useEffect, useRef } from 'react';
import { audioCtx } from '../lib/audio.js';

export default function MicVisualizer({ stream }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (!stream) return;
    const c = audioCtx();
    const source = c.createMediaStreamSource(stream);
    const analyser = c.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = canvas.current, g = cv.getContext('2d');
      analyser.getByteTimeDomainData(data);
      g.clearRect(0, 0, cv.width, cv.height);
      g.lineWidth = 3; g.strokeStyle = '#22e6ff'; g.shadowColor = '#22e6ff'; g.shadowBlur = 12;
      g.beginPath();
      data.forEach((v, i) => {
        const x = (i / data.length) * cv.width;
        const y = cv.height / 2 + ((v - 128) / 128) * cv.height * 1.4;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.stroke();
    };
    draw();
    return () => { cancelAnimationFrame(raf); source.disconnect(); };
  }, [stream]);
  return <canvas ref={canvas} width="600" height="90" className="w-full rounded-xl bg-noche" aria-label="Onda de tu micrófono" />;
}
