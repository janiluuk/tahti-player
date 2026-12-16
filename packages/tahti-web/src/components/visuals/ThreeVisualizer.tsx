import { FC, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import { readAudioLevel } from '../../lib/audioLevel';
import { cn } from '../../lib/cn';
import {
  startVisibleRenderLoop,
  type VisibleRenderLoop,
} from '../../lib/visibleRenderLoop';
import { visualizerPreset } from '../../plugins/visualizers';
import type { VisualizerScheme } from '../../plugins/visualizers/types';
import { usePlayerStore } from '../../stores/playerStore';

type VisualizerSettings = {
  speed: number;
  intensity: number;
  scale: number;
};

export type ThreeVisualizerProps = {
  preset: string;
  scheme: VisualizerScheme;
  settings: VisualizerSettings;
  className?: string;
  artworkUrl?: string | null;
  audioReactive?: boolean;
  /** Full-window ambient path: lower fill-rate and FPS; channel stages stay sharp. */
  backdrop?: boolean;
  still?: boolean;
  lowPower?: boolean;
};

const CAMERA_DISTANCE = 8;
const CAMERA_FOV = 55;
const MAX_PIXEL_RATIO = 2;
const BACKDROP_MAX_PIXEL_RATIO = 1;
// Channel stages: 30 fps. Ambient backdrop: 15 fps under WebKit software fill.
const FRAME_INTERVAL_MS = 1000 / 30;
const BACKDROP_FRAME_INTERVAL_MS = 1000 / 15;
const LOW_POWER_MAX_PIXEL_RATIO = 1.5;
const LOW_POWER_FRAME_INTERVAL_MS = 1000 / 24;
/** A new cover's colours: the scene fades out, is rebuilt, and fades in. */
export const SCHEME_FADE_OUT_MS = 350;
export const SCHEME_FADE_IN_MS = 700;

function disposeScene(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) {
      return;
    }
    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) {
          value.dispose();
        }
      });
      material.dispose();
    });
  });
}

export const ThreeVisualizer: FC<ThreeVisualizerProps> = ({
  preset,
  scheme,
  settings,
  className,
  artworkUrl,
  audioReactive = true,
  backdrop = false,
  still = false,
  lowPower = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyser = usePlayerStore((state) => state.analyser);
  const status = usePlayerStore((state) => state.status);
  const playing = status === 'playing' || status === 'loading';
  // Read inside the frame loop so play/pause and the analyser arriving don't
  // tear down and rebuild the whole WebGL context.
  const live = useRef({ analyser, playing, audioReactive, still });
  live.current = { analyser, playing, audioReactive, still };
  const loopRef = useRef<VisibleRenderLoop | null>(null);
  useEffect(() => {
    if (!still) {
      loopRef.current?.wake();
    }
  }, [still]);
  const [shown, setShown] = useState({ scheme, artworkUrl });
  const fading = shown.scheme !== scheme || shown.artworkUrl !== artworkUrl;

  useEffect(() => {
    if (!fading) {
      return;
    }
    const timer = setTimeout(
      () => setShown({ scheme, artworkUrl }),
      SCHEME_FADE_OUT_MS,
    );
    return () => clearTimeout(timer);
  }, [fading, scheme, artworkUrl]);

  useEffect(() => {
    const { scheme, artworkUrl } = shown;
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const maxPixelRatio = backdrop
      ? BACKDROP_MAX_PIXEL_RATIO
      : lowPower
        ? LOW_POWER_MAX_PIXEL_RATIO
        : MAX_PIXEL_RATIO;
    const frameIntervalMs = backdrop
      ? BACKDROP_FRAME_INTERVAL_MS
      : lowPower
        ? LOW_POWER_FRAME_INTERVAL_MS
        : FRAME_INTERVAL_MS;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !backdrop && !lowPower,
      powerPreference: lowPower || backdrop ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(scheme.bg, 0.055);
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    camera.position.z = CAMERA_DISTANCE;
    scene.add(new THREE.AmbientLight(scheme.text, 0.7));
    const pointLight = new THREE.PointLight(scheme.highlight, 3, 30);
    pointLight.position.set(3, 4, 6);
    scene.add(pointLight);

    const presetScene = visualizerPreset(preset).build(
      scene,
      scheme,
      artworkUrl,
      camera,
    );
    // Uniformly grows/shrinks the whole scene around the origin — generic
    // across every preset (none of them render a viewport-fitted quad, so
    // this never clips or misaligns), rather than a per-preset "scale"
    // parameter each preset's build() would need to implement itself.
    scene.scale.setScalar(settings.scale);
    let frequencyData = new Uint8Array(new ArrayBuffer(128));
    const timer = new THREE.Timer();
    let heldStill = false;
    const loop = startVisibleRenderLoop(canvas, {
      minFrameMs: frameIntervalMs,
      pauseWhileScrolling: true,
      onResize: ({ width, height }) => {
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        heldStill = false;
      },
      render: (now) => {
        const { analyser, playing, audioReactive, still } = live.current;
        if (still && heldStill) {
          return 'idle';
        }
        heldStill = still;
        if (analyser && frequencyData.length !== analyser.frequencyBinCount) {
          frequencyData = new Uint8Array(
            new ArrayBuffer(analyser.frequencyBinCount),
          );
        }
        timer.update(now);
        const elapsed =
          timer.getElapsed() * settings.speed * (scheme.motion ?? 1);
        const level =
          audioReactive && playing && analyser
            ? readAudioLevel(analyser, frequencyData)
            : 0.2 + Math.sin(elapsed * 2.2) * 0.14;
        presetScene.update(elapsed, level * settings.intensity);
        renderer.render(scene, camera);
      },
    });

    loopRef.current = loop;
    return () => {
      loopRef.current = null;
      loop();
      disposeScene(scene);
      renderer.dispose();
    };
  }, [backdrop, lowPower, preset, shown, settings]);

  return (
    <div
      className={cn('overflow-hidden', className)}
      data-visualizer-engine="three"
      data-visualizer-preset={preset}
      aria-hidden
      style={{
        backgroundColor: scheme.bg,
        transition: 'background-color 1s ease',
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        data-fading={fading || undefined}
        style={{
          opacity: fading ? 0 : 1,
          transition: `opacity ${fading ? SCHEME_FADE_OUT_MS : SCHEME_FADE_IN_MS}ms ease`,
        }}
      />
    </div>
  );
};
