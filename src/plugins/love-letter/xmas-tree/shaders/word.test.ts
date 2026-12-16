import { describe, expect, it } from 'vitest';
import { timelineDefines } from '../lib/timeline';
import { xmasFragmentShader, xmasVertexShader } from './word';

describe('xmas-tree word shaders', () => {
  it('embeds timelineDefines, shared EASE_GLSL and QUAT_GLSL with no undefined/NaN', () => {
    const vert = xmasVertexShader();
    for (const line of timelineDefines().trim().split('\n')) {
      expect(vert).toContain(line);
    }
    expect(vert).toContain('vec4 basisToQuat(');
    expect(vert).toContain('vec4 nlerpQuat(');
    expect(vert).toContain('float easeInOut(');
    expect(vert).not.toContain('undefined');
    expect(vert).not.toContain('NaN');
  });

  it('implements selective nearFade, selective replayFade, snow loop fade and star inner-edge anchoring', () => {
    const vert = xmasVertexShader();
    // Cloud and snow do not apply uReplayFade
    expect(vert).toContain('uReplayFade');
    // Snow smoothstep loop fade at top and bottom
    expect(vert).toContain('smoothstep(0.0, 0.12, frac)');
    expect(vert).toContain('smoothstep(0.86, 1.0, frac)');
    // StarRays inner-edge anchoring & left-arm horizontal flip
    expect(vert).toContain('effW = min(worldW, radialSpan)');
    expect(vert).toContain('flipRead');
    // Star sway uniform
    expect(vert).toContain('uniform float uStarSway;');
    // Settled tree/star regions keep vNearFade = 1.0
    expect(vert).toContain('vNearFade = 1.0;');
  });

  it('outputs un-premultiplied RGB in fragment shader to avoid additive alpha^2', () => {
    expect(xmasFragmentShader).toContain(
      'gl_FragColor = vec4(col, alpha * vAlpha * distFade * vNearFade);',
    );
    expect(xmasFragmentShader).not.toContain('col * alpha');
  });
});
