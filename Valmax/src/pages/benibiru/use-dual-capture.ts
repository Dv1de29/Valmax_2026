import type { CameraType, CameraView } from 'expo-camera';
import { type RefObject, useCallback, useRef, useState } from 'react';

import { BENIBIRU } from '@/constants/benibiru';
import type { DualPhoto, InstantPhoto } from '@/store/benibiru/benibiru.types';
import { demoDualPhoto } from '@/store/benibiru/demo-instants';

export type CapturePhase = 'idle' | 'back' | 'flipping' | 'front';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function snap(camera: CameraView | null): Promise<InstantPhoto | null> {
  if (!camera) return null;
  try {
    const picture = await camera.takePictureAsync({ quality: 0.6, shutterSound: false });
    return picture?.uri ? { kind: 'uri', uri: picture.uri } : null;
  } catch {
    return null;
  }
}

export function useDualCapture(camera: RefObject<CameraView | null>) {
  const [facing, setFacing] = useState<CameraType>('back');
  const [phase, setPhase] = useState<CapturePhase>('idle');
  const readyWaiter = useRef<(() => void) | null>(null);

  const onCameraReady = useCallback(() => {
    readyWaiter.current?.();
    readyWaiter.current = null;
  }, []);

  const waitForCamera = useCallback(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, BENIBIRU.cameraReadyTimeoutMs);
        readyWaiter.current = () => {
          clearTimeout(timer);
          resolve();
        };
      }),
    [],
  );

  const capture = useCallback(async (): Promise<DualPhoto> => {
    setPhase('back');
    const back = await snap(camera.current);
    setPhase('flipping');
    const ready = waitForCamera();
    setFacing('front');
    await ready;
    await delay(BENIBIRU.flipSettleMs);
    setPhase('front');
    const front = (await snap(camera.current)) ?? (await delay(BENIBIRU.flipSettleMs).then(() => snap(camera.current)));
    const fallback = demoDualPhoto(Date.now());
    setPhase('idle');
    return { back: back ?? fallback.back, front: front ?? fallback.front, takenAt: Date.now() };
  }, [camera, waitForCamera]);

  return { facing, phase, capture, onCameraReady };
}
