import { useEffect, useRef } from 'react';
import * as THREE from 'three';

import { readAudioLevel } from '../../lib/audioLevel';
import { cn } from '../../lib/cn';
import type { VideoEffectSettings } from '../../lib/videoEffects';
import { startVisibleRenderLoop } from '../../lib/visibleRenderLoop';
import {
  VIDEO_EFFECT_VERTEX,
  videoEffectFragment,
} from '../../plugins/videoEffects/shaders';
import { usePlayerStore } from '../../stores/playerStore';

type Props = {
  video: HTMLVideoElement | null;
  effect: VideoEffectSettings;
  accent: string;
  className?: string;
};

const FRAME_INTERVAL_MS = 1000 / 30;
const LEVEL_SMOOTHING = 0.18;

/** Draws a playing `<video>` through one full-screen shader quad. The video
 * element stays the decoder and clock; this canvas only re-colors frames, so
 * it costs one texture upload and one fragment pass per frame. */
export function VideoEffectCanvas({ video, effect, accent, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyser = usePlayerStore((state) => state.analyser);
  const status = usePlayerStore((state) => state.status);
  const playing = status === 'playing' || status === 'loading';
  const live = useRef({ analyser, playing, effect, accent });
  live.current = { analyser, playing, effect, accent };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !video) {
      return;
    }
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(1);
    // The shader passes the video's sRGB values straight through; tagging
    // either end as sRGB would convert them twice.
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.NoColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;

    const uniforms = {
      uVideo: { value: texture },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uVideoSize: { value: new THREE.Vector2(16, 9) },
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uIntensity: { value: 1 },
      uAccent: { value: new THREE.Color(accent) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VIDEO_EFFECT_VERTEX,
      fragmentShader: videoEffectFragment(effect.id),
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geometry, material));
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let frequencyData = new Uint8Array(new ArrayBuffer(128));
    let level = 0;
    const timer = new THREE.Timer();
    const stop = startVisibleRenderLoop(canvas, {
      minFrameMs: FRAME_INTERVAL_MS,
      pauseWhileScrolling: true,
      onResize: ({ width, height }) => {
        renderer.setSize(width, height, false);
        uniforms.uResolution.value.set(width, height);
      },
      render: (now) => {
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          return;
        }
        const current = live.current;
        if (
          current.analyser &&
          frequencyData.length !== current.analyser.frequencyBinCount
        ) {
          frequencyData = new Uint8Array(
            new ArrayBuffer(current.analyser.frequencyBinCount),
          );
        }
        timer.update(now);
        const elapsed = timer.getElapsed() * current.effect.speed;
        const target =
          current.effect.audioReactive && current.playing
            ? readAudioLevel(current.analyser, frequencyData)
            : 0.3 + Math.sin(elapsed * 0.9) * 0.15;
        level += (target - level) * LEVEL_SMOOTHING;
        uniforms.uTime.value = elapsed;
        uniforms.uLevel.value = level;
        uniforms.uIntensity.value = current.effect.intensity;
        uniforms.uAccent.value.set(current.accent);
        uniforms.uVideoSize.value.set(
          video.videoWidth || 16,
          video.videoHeight || 9,
        );
        renderer.render(scene, camera);
      },
    });

    return () => {
      stop();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, [video, effect.id]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-video-effect={effect.id}
      className={cn('pointer-events-none block size-full', className)}
    />
  );
}
