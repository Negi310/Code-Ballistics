import { createDefaultShipPixels } from '../utils/pixelArt';

interface PixelShipPreviewProps {
  shape: string;
  color: number;
  pixelData?: number[];
  size?: number;
}

export const PixelShipPreview = ({ shape, color, pixelData, size = 60 }: PixelShipPreviewProps) => {
  const data = pixelData || createDefaultShipPixels(shape, color);
  const cellSize = size / 16;

  return (
    <div style={{
      width: size,
      height: size,
      display: 'grid',
      gridTemplateColumns: `repeat(16, ${cellSize}px)`,
      gridTemplateRows: `repeat(16, ${cellSize}px)`,
      filter: `drop-shadow(4px 4px 0px rgba(0,0,0,0.5))`
    }}>
      {data.map((c, i) => {
        const bg = c === -1 ? 'transparent' : (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c as string);
        return (
          <div key={i} style={{ width: cellSize, height: cellSize, backgroundColor: bg }} />
        );
      })}
    </div>
  );
};
