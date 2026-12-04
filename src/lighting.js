import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Fresh, bright, natural watercolor-daylight presets (zero murky darkness, minimal bloom!)
export const LIGHTING_PRESETS = [
  {
    id: 'morning',
    nameEn: 'Crisp Morning Breeze',
    nameZh: '晴风翠谷晨光',
    bgHex: 0xdbe7ec,
    fogHex: 0xe3ecef,
    sunHex: 0xfff5e4,
    sunIntensity: 2.65,
    sunOffset: new THREE.Vector3(-20, 29, 22),
    hemiSky: 0xf0f8ff,
    hemiGround: 0xd6cbb8,
    hemiIntensity: 1.25,
    rimHex: 0xfff2da,
    rimIntensity: 0.45,
    lanternPower: 0.55,
    windowGlow: 0.58,
    bloomStrength: 0.04,
    exposure: 1.06
  },
  {
    id: 'meadow',
    nameEn: 'Sunlit Meadow Noon',
    nameZh: '暖阳花野晴昼',
    bgHex: 0xe6dfd2,
    fogHex: 0xede7dc,
    sunHex: 0xfff8eb,
    sunIntensity: 2.8,
    sunOffset: new THREE.Vector3(-16, 33, 24),
    hemiSky: 0xf5faff,
    hemiGround: 0xdfd2be,
    hemiIntensity: 1.32,
    rimHex: 0xffeed2,
    rimIntensity: 0.42,
    lanternPower: 0.45,
    windowGlow: 0.5,
    bloomStrength: 0.03,
    exposure: 1.08
  },
  {
    id: 'sunset',
    nameEn: 'Rosy Apricot Afterglow',
    nameZh: '桃霞虹桥晚晴',
    bgHex: 0xdfd0cb,
    fogHex: 0xe8d9d2,
    sunHex: 0xffcfb0,
    sunIntensity: 2.35,
    sunOffset: new THREE.Vector3(-25, 21, 20),
    hemiSky: 0xdce6f7,
    hemiGround: 0xc8b2a6,
    hemiIntensity: 1.08,
    rimHex: 0xffd7ba,
    rimIntensity: 0.48,
    lanternPower: 0.95,
    windowGlow: 0.92,
    bloomStrength: 0.07,
    exposure: 1.05
  },
  {
    id: 'alpine',
    nameEn: 'Clear Alpine Sky',
    nameZh: '晴雪云冠朗空',
    bgHex: 0xd2e3ee,
    fogHex: 0xdceaf3,
    sunHex: 0xf7fbff,
    sunIntensity: 2.55,
    sunOffset: new THREE.Vector3(20, 28, 22),
    hemiSky: 0xeaf5ff,
    hemiGround: 0xc8d6de,
    hemiIntensity: 1.28,
    rimHex: 0xffe8c8,
    rimIntensity: 0.4,
    lanternPower: 0.72,
    windowGlow: 0.75,
    bloomStrength: 0.05,
    exposure: 1.06
  }
];

const CleanTiltShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uFocusY: { value: 0.50 },
    uFocusBand: { value: 0.34 },
    uBlurMax: { value: 2.35 },
    uVignette: { value: 0.10 }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusY;
    uniform float uFocusBand;
    uniform float uBlurMax;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      // Wide razor-sharp center band so miniature details shine; gentle macro lens softness only at far fore/aft edges
      float distFromFocus = abs(vUv.y - uFocusY);
      float coc = smoothstep(uFocusBand * 0.65, uFocusBand * 1.85, distFromFocus);
      float radius = coc * uBlurMax;

      vec2 texel = 1.0 / uResolution;
      vec4 sum = texture2D(tDiffuse, vUv);
      float totalW = 1.0;

      if (radius > 0.15) {
        const int TAPS = 10;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i) + 1.0;
          float ang = fi * 2.39996323;
          float r = sqrt(fi / float(TAPS)) * radius;
          vec2 offset = vec2(cos(ang), sin(ang)) * r * texel;
          vec4 sampleCol = texture2D(tDiffuse, clamp(vUv + offset, 0.001, 0.999));
          sum += sampleCol;
          totalW += 1.0;
        }
      }

      vec3 col = sum.rgb / totalW;

      // Very subtle optical corner falloff (keeps corners bright and clean)
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette;
      col *= clamp(vig, 0.92, 1.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function createLightingAndPostFX(renderer, scene, camera) {
  // High-density miniature shadow map (tight 22-unit span for ultra-crisp tiny shadows!)
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.65);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 95;
  const shadowSpan = 23;
  sunLight.shadow.camera.left = -shadowSpan;
  sunLight.shadow.camera.right = shadowSpan;
  sunLight.shadow.camera.top = shadowSpan;
  sunLight.shadow.camera.bottom = -shadowSpan;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.014;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xf0f8ff, 0xd6cbb8, 1.25);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xfff2da, 0.45);
  rimLight.position.set(20, 14, 18);
  scene.add(rimLight);
  scene.add(rimLight.target);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Strictly restrained bloom (high threshold 0.96, tiny strength 0.04 — zero glow abuse!)
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.04,
    0.24,
    0.96
  );
  composer.addPass(bloomPass);

  const tiltShiftPass = new ShaderPass(CleanTiltShiftShader);
  tiltShiftPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(tiltShiftPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let currentPresetIdx = 0;
  const activeState = {
    bg: new THREE.Color(LIGHTING_PRESETS[0].bgHex),
    fog: new THREE.Color(LIGHTING_PRESETS[0].fogHex),
    sunColor: new THREE.Color(LIGHTING_PRESETS[0].sunHex),
    sunIntensity: LIGHTING_PRESETS[0].sunIntensity,
    sunOffset: LIGHTING_PRESETS[0].sunOffset.clone(),
    hemiSky: new THREE.Color(LIGHTING_PRESETS[0].hemiSky),
    hemiGround: new THREE.Color(LIGHTING_PRESETS[0].hemiGround),
    hemiIntensity: LIGHTING_PRESETS[0].hemiIntensity,
    rimColor: new THREE.Color(LIGHTING_PRESETS[0].rimHex),
    rimIntensity: LIGHTING_PRESETS[0].rimIntensity,
    lanternPower: LIGHTING_PRESETS[0].lanternPower,
    windowGlow: LIGHTING_PRESETS[0].windowGlow,
    bloomStrength: LIGHTING_PRESETS[0].bloomStrength,
    exposure: LIGHTING_PRESETS[0].exposure
  };

  function setPreset(idx) {
    currentPresetIdx = ((idx % LIGHTING_PRESETS.length) + LIGHTING_PRESETS.length) % LIGHTING_PRESETS.length;
    return LIGHTING_PRESETS[currentPresetIdx];
  }

  function update(dt, anchorPos, mats) {
    const target = LIGHTING_PRESETS[currentPresetIdx];
    const k = Math.min(1, dt * 2.6);

    activeState.bg.lerp(new THREE.Color(target.bgHex), k);
    activeState.fog.lerp(new THREE.Color(target.fogHex), k);
    activeState.sunColor.lerp(new THREE.Color(target.sunHex), k);
    activeState.sunIntensity += (target.sunIntensity - activeState.sunIntensity) * k;
    activeState.sunOffset.lerp(target.sunOffset, k);
    activeState.hemiSky.lerp(new THREE.Color(target.hemiSky), k);
    activeState.hemiGround.lerp(new THREE.Color(target.hemiGround), k);
    activeState.hemiIntensity += (target.hemiIntensity - activeState.hemiIntensity) * k;
    activeState.rimColor.lerp(new THREE.Color(target.rimHex), k);
    activeState.rimIntensity += (target.rimIntensity - activeState.rimIntensity) * k;
    activeState.lanternPower += (target.lanternPower - activeState.lanternPower) * k;
    activeState.windowGlow += (target.windowGlow - activeState.windowGlow) * k;
    activeState.bloomStrength += (target.bloomStrength - activeState.bloomStrength) * k;
    activeState.exposure += (target.exposure - activeState.exposure) * k;

    scene.background = activeState.bg;
    if (scene.fog) scene.fog.color.copy(activeState.fog);

    sunLight.color.copy(activeState.sunColor);
    sunLight.intensity = activeState.sunIntensity;
    sunLight.target.position.set(anchorPos.x, 0, anchorPos.z);
    sunLight.position.copy(sunLight.target.position).add(activeState.sunOffset);

    rimLight.color.copy(activeState.rimColor);
    rimLight.intensity = activeState.rimIntensity;
    rimLight.target.position.set(anchorPos.x, 0, anchorPos.z);
    rimLight.position.set(anchorPos.x + 20, 14, anchorPos.z + 18);

    hemiLight.color.copy(activeState.hemiSky);
    hemiLight.groundColor.copy(activeState.hemiGround);
    hemiLight.intensity = activeState.hemiIntensity;

    bloomPass.strength = activeState.bloomStrength;
    renderer.toneMappingExposure = activeState.exposure;

    if (mats?.glowingVellum) {
      mats.glowingVellum.emissiveIntensity = activeState.windowGlow;
    }
  }

  function resize(w, h) {
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    tiltShiftPass.uniforms.uResolution.value.set(w, h);
  }

  return {
    composer,
    sunLight,
    hemiLight,
    tiltShiftPass,
    activeState,
    getPresetIndex: () => currentPresetIdx,
    getCurrentPreset: () => LIGHTING_PRESETS[currentPresetIdx],
    setPreset,
    update,
    resize
  };
}
