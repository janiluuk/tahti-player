import { RotateCcwIcon } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  SelectableTiles,
  Slider,
  Tooltip,
  type SelectableTile,
} from '@tahti-player/ui';

import {
  BACKGROUND_COLORS,
  COLOR_PALETTES,
  DEFAULT_BG,
  DEFAULT_PRESET_ID,
  DESIGN_PRESETS,
  DesignCanvasImpl,
  getDesignPreset,
  getPaletteColors,
  type DesignCanvasHandle,
} from '../lib/canvas-designer';
import { cn } from '../lib/cn';

function styleOptions(): SelectableTile[] {
  return DESIGN_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    description: preset.description,
  }));
}

type Props = {
  onGenerate: (file: File) => void;
  generating?: boolean;
};

/**
 * Draw-to-generate symmetric cover art (Weave Silk-style trail generator),
 * exported at 3000x3000 (standard album art size) for release artwork.
 */
export function CoverArtGenerator({ onGenerate, generating }: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const [presetId, setPresetId] = useState(DEFAULT_PRESET_ID);
  const [paletteId, setPaletteId] = useState(COLOR_PALETTES[0]!.id);
  const [bgColor, setBgColor] = useState(DEFAULT_BG);
  const [brushSize, setBrushSize] = useState(3);
  const [glowIntensity, setGlowIntensity] = useState(4);
  const [canvasKey, setCanvasKey] = useState(0);
  const [hasDrawn, setHasDrawn] = useState(false);
  const canvasRef = useRef<DesignCanvasHandle>(null);

  const preset = useMemo(() => getDesignPreset(presetId), [presetId]);
  const colors = useMemo(() => getPaletteColors(paletteId), [paletteId]);

  const handleClear = () => {
    setCanvasKey((k) => k + 1);
    setHasDrawn(false);
  };

  const handleUse = async () => {
    const dataUrl = canvasRef.current?.exportPng();
    if (!dataUrl) {
      return;
    }
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], `cover-${Date.now()}.png`, {
      type: 'image/png',
    });
    onGenerate(file);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-foreground-secondary text-xs">
        {t('studio:coverArtGenerator.drawOnTheCanvasTo')}
      </p>

      <div
        className="border-border aspect-square w-full overflow-hidden rounded-lg border-(length:--border-width)"
        onPointerDown={() => setHasDrawn(true)}
      >
        <DesignCanvasImpl
          key={canvasKey}
          ref={canvasRef}
          preset={preset}
          colors={colors}
          bgColor={bgColor}
          brushSize={brushSize}
          glowIntensity={glowIntensity}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-foreground-secondary text-xs uppercase">
          {t('studio:coverArtGenerator.style')}
        </span>
        <SelectableTiles
          aria-label={t('studio:coverArtGenerator.style')}
          items={styleOptions()}
          selected={presetId}
          onChange={setPresetId}
          className="grid-cols-2 sm:grid-cols-3"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-foreground-secondary text-xs uppercase">
          {t('studio:coverArtGenerator.palette')}
        </span>
        <div className="flex flex-wrap gap-2">
          {COLOR_PALETTES.map((palette) => (
            <Tooltip
              key={palette.id}
              content={palette.label}
              side="top"
              wrapperClassName="inline-flex"
            >
              <Button
                variant="plain"
                size="flexible"
                type="button"
                aria-label={palette.label}
                aria-pressed={paletteId === palette.id}
                onClick={() => setPaletteId(palette.id)}
                className={cn(
                  'inline-block h-9 w-14 overflow-hidden rounded-md border-2 whitespace-normal transition-transform hover:scale-105 active:scale-100',
                  paletteId === palette.id
                    ? 'border-primary shadow-md'
                    : 'border-transparent',
                )}
                style={{
                  background: `linear-gradient(90deg, ${palette.colors.join(', ')})`,
                }}
              />
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-foreground-secondary text-xs uppercase">
          {t('studio:coverArtGenerator.background')}
        </span>
        <div className="flex flex-wrap gap-2">
          {BACKGROUND_COLORS.map((bg) => (
            <Tooltip
              key={bg.id}
              content={bg.id}
              side="top"
              wrapperClassName="inline-flex"
            >
              <Button
                variant="plain"
                size="flexible"
                type="button"
                aria-label={bg.id}
                aria-pressed={bgColor === bg.hex}
                onClick={() => setBgColor(bg.hex)}
                className={cn(
                  'border-border inline-block size-8 rounded-full border-(length:--border-width) whitespace-normal transition-transform hover:scale-105 active:scale-100',
                  bgColor === bg.hex && 'ring-primary ring-2 ring-offset-2',
                )}
                style={{ background: bg.hex }}
              />
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Slider
          label={t('studio:coverArtGenerator.brushSize')}
          value={brushSize}
          min={1}
          max={10}
          step={1}
          showFooter={false}
          onValueChange={setBrushSize}
        />
        <Slider
          label={t('studio:coverArtGenerator.glow')}
          value={glowIntensity}
          min={0}
          max={10}
          step={1}
          showFooter={false}
          onValueChange={setGlowIntensity}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="text" size="flexible" onClick={handleClear}>
          <RotateCcwIcon size={14} aria-hidden className="mr-1.5" />
          {t('studio:coverArtGenerator.clear')}
        </Button>
        <Button
          onClick={() => void handleUse()}
          disabled={!hasDrawn || generating}
        >
          {t('studio:coverArtGenerator.useThisArtwork')}
        </Button>
      </div>
    </div>
  );
}
