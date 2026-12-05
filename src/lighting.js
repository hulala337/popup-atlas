import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Eye-soothing, warm matte artbook daylight presets (zero harsh white glare, rich soft shadows!)
export const LIGHTING_PRESETS = [
  {
    id: 'morning',
    nameEn: 'Crisp Morning Breeze',
    nameZh: '晴风翠谷晨光',
    bgHex: 0xc8d8d6,
    fogHex: 0xd3dfdc,
    sunHex: 0xffefd6,
    sunIntensity: 1.78,
    sunOffset: new THREE.Vector3(-20, 28, 22),
    hemiSky: 0xe4eff2,
    hemiGround: 0xb9b09c,
    hemiIntensity: 0.88,
    rimHex: 0xffeacc,
    rimIntensity: 0.25,
    lanternPower: 0.58,
    windowGlow: 0.56,
    bloomStrength: 0.02,
    exposure: 0.94
  },
  {
    id: 'meadow',
    nameEn: 'Sunlit Meadow Noon',
    nameZh: '暖阳花野晴昼',
    bgHex: 0xd5cdbd,
    fogHex: 0xded7c8,
    sunHex: 0xfff2dc,
    sunIntensity: 1.85,
    sunOffset: new THREE.Vector3(-16, 31, 24),
    hemiSky: 0xeaf0f2,
    hemiGround: 0xc2b59e,
    hemiIntensity: 0.90,
    rimHex: 0xffe6c4,
    rimIntensity: 0.24,
    lanternPower: 0.48,
    windowGlow: 0.50,
    bloomStrength: 0.02,
    exposure: 0.95
  },
  {
    id: 'sunset',
    nameEn: 'Rosy Apricot Afterglow',
    nameZh: '桃霞虹桥晚晴',
    bgHex: 0xcfBEB7,
    fogHex: 0xd9c9c1,
    sunHex: 0xffc69e,
    sunIntensity: 1.68,
    sunOffset: new THREE.Vector3(-25, 20, 20),
    hemiSky: 0xd2dce8,
    hemiGround: 0xb29c8e,
    hemiIntensity: 0.82,
    rimHex: 0xffcfa8,
    rimIntensity: 0.28,
    lanternPower: 0.92,
    windowGlow: 0.86,
    bloomStrength: 0.04,
    exposure: 0.94
  },
  {
    id: 'alpine',
    nameEn: 'Clear Alpine Sky',
    nameZh: '晴雪云冠朗空',
    bgHex: 0xc0d2de,
    fogHex: 0xcbdbe5,
    sunHex: 0xf2f7fc,
    sunIntensity: 1.72,
    sunOffset: new THREE.Vector3(20, 27, 22),
    hemiSky: 0xdceaf4,
    hemiGround: 0xb2c0c8,
    hemiIntensity: 0.86,
    rimHex: 0xffe2be,
    rimIntensity: 0.24,
    lanternPower: 0.72,
    windowGlow: 0.72,
    bloomStrength: 0.025,
    exposure: 0.93
  },
  {
    id: 'festival',
    nameEn: 'Sky-Lantern Night Festival',
    nameZh: '孔明灯萤火夜市',
    bgHex: 0x2a354d,
    fogHex: 0x32405c,
    sunHex: 0xffd08c,
    sunIntensity: 0.96,
    sunOffset: new THREE.Vector3(-18, 22, 20),
    hemiSky: 0x5c729c,
    hemiGround: 0x4b3f36,
    hemiIntensity: 0.64,
    rimHex: 0xffb86b,
    rimIntensity: 0.42,
    lanternPower: 1.45,
    windowGlow: 1.48,
    bloomStrength: 0.06,
    exposure: 1.02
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

      // Gentle warm artbook corner vignette (frames the folio & reduces edge glare)
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * 0.22;
      col *= clamp(vig, 0.86, 1.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function createLightingAndPostFX(renderer, scene, camera) {
  const SHADOW_TEXEL = (23 * 2) / 2048;
  const _lightRot = new THREE.Matrix4();
  const _lightRotInv = new THREE.Matrix4();
  const _snap = new THREE.Vector3();
  const _origin = new THREE.Vector3(0, 0, 0);
  const _up = new THREE.Vector3(0, 1, 0);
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
  // Layer 1 holds single-draw shadow proxies of baked pop-ups (invisible to the main camera)
  sunLight.shadow.camera.layers.enable(1);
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

  // (Bloom removed: at strength 0.02 it was invisible yet cost ~6 full-screen blur passes per frame)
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
    // Texel-snapped shadow camera: the shadow map no longer shimmers / crawls while walking
    _lightRot.lookAt(activeState.sunOffset, _origin, _up);
    _lightRotInv.copy(_lightRot).invert();
    _snap.set(anchorPos.x, 0, anchorPos.z).applyMatrix4(_lightRotInv);
    _snap.x = Math.round(_snap.x / SHADOW_TEXEL) * SHADOW_TEXEL;
    _snap.y = Math.round(_snap.y / SHADOW_TEXEL) * SHADOW_TEXEL;
    _snap.applyMatrix4(_lightRot);
    sunLight.target.position.copy(_snap);
    sunLight.position.copy(_snap).add(activeState.sunOffset);

    rimLight.color.copy(activeState.rimColor);
    rimLight.intensity = activeState.rimIntensity;
    rimLight.target.position.set(anchorPos.x, 0, anchorPos.z);
    rimLight.position.set(anchorPos.x + 20, 14, anchorPos.z + 18);

    hemiLight.color.copy(activeState.hemiSky);
    hemiLight.groundColor.copy(activeState.hemiGround);
    hemiLight.intensity = activeState.hemiIntensity;

    renderer.toneMappingExposure = activeState.exposure;

    if (mats?.glowingVellum) {
      mats.glowingVellum.emissiveIntensity = activeState.windowGlow;
    }
  }

  function setQuality(mode) {
    if (mode === 'lite') {
      sunLight.castShadow = false;
      tiltShiftPass.enabled = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    } else if (mode === 'balanced') {
      sunLight.castShadow = true;
      tiltShiftPass.enabled = true;
      tiltShiftPass.uniforms.uBlurMax.value = 1.65;
      renderer.shadowMap.autoUpdate = true;
    } else {
      sunLight.castShadow = true;
      tiltShiftPass.enabled = true;
      tiltShiftPass.uniforms.uBlurMax.value = 2.35;
      renderer.shadowMap.autoUpdate = true;
    }
  }

  function resize(w, h) {
    composer.setSize(w, h);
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
    setQuality,
    update,
    resize
  };
}
