import { describe, expect, it } from 'vitest';
import {
  VIEW,
  makeCamera,
  portraitView,
  project,
  spriteHeight,
} from './camera';

describe('camera', () => {
  const cam = makeCamera(0, 0, VIEW, 1000, 600);

  it('projects the target to the screen centre', () => {
    const p = project(cam, 0, 0.8, 0)!;
    expect(p.x).toBeCloseTo(500);
    expect(p.y).toBeCloseTo(300);
  });

  it('drops points behind the camera', () => {
    expect(project(cam, 0, 0, -20)).toBeNull();
  });

  it('keeps a near tree tall instead of popping it out', () => {
    const base = project(cam, 0, 0, cam.pz + 1)!;
    expect(base).not.toBeNull();
    expect(project(cam, 0, 11, cam.pz + 1)).toBeNull();
    expect(spriteHeight(cam, base, 11)).toBeGreaterThan(0);
  });

  it('portrait screens pull the camera back to keep at least 7 units visible', () => {
    const pv = portraitView(390, 844);
    expect(pv.dist).toBeGreaterThan(VIEW.dist);
    const pCam = makeCamera(0, 0, pv, 390, 844);
    const left = project(pCam, -3.5, 0.8, 0)!;
    const right = project(pCam, 3.5, 0.8, 0)!;
    expect(right.x - left.x).toBeLessThanOrEqual(390 + 1e-6);
    expect(portraitView(1000, 600)).toEqual(VIEW);
  });
});
