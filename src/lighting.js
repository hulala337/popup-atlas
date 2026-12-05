import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Eye-soothing, warm matte artbook daylight presets (zero harsh white glare, rich soft shadows!)
export const LIGHTING_PRESETS = [
  {
    id: 'morning',
    nameEn: 'Jiangnan Misty Dawn',
    nameZh: '江南烟雨晨岚',
    bgHex: 0xc5d6d1,
    fogHex: 0xd0ded9,
    sunHex: 0xffe6cc,
    sunIntensity: 2.22,
    sunOffset: new THREE.Vector3(-22, 26, 20),
    hemiSky: 0xe6efe9,
    hemiGround: 0x9e8c70,
    hemiIntensity: 0.56,
    rimHex: 0xf2dcc2,
    rimIntensity: 0.38,
    lanternPower: 0.55,
    windowGlow: 0.56,
    bloomStrength: 0.02,
    exposure: 0.94
  },
  {
    id: 'meadow',
    nameEn: 'Chengdu Sunlit Plain',
    nameZh: '天府蜀地晴昼',
    bgHex: 0xd9d2bd,
    fogHex: 0xe2dbc7,
    sunHex: 0xffdcb2,
    sunIntensity: 2.30,
    sunOffset: new THREE.Vector3(-18, 28, 22),
    hemiSky: 0xfff0da,
    hemiGround: 0xa4855e,
    hemiIntensity: 0.56,
    rimHex: 0xf2dcc2,
    rimIntensity: 0.36,
    lanternPower: 0.45,
    windowGlow: 0.50,
    bloomStrength: 0.02,
    exposure: 0.94
  },
  {
    id: 'sunset',
    nameEn: 'Northwest Danxia Golden Hour',
    nameZh: '西北丹霞落照',
    bgHex: 0xd4beb1,
    fogHex: 0xdec8ba,
    sunHex: 0xffc890,
    sunIntensity: 2.28,
    sunOffset: new THREE.Vector3(-26, 17, 19),
    hemiSky: 0xb9bcd8,
    hemiGround: 0x8f5b3f,
    hemiIntensity: 0.54,
    rimHex: 0xb9bcd8,
    rimIntensity: 0.40,
    lanternPower: 0.92,
    windowGlow: 0.86,
    bloomStrength: 0.04,
    exposure: 0.95
  },
  {
    id: 'alpine',
    nameEn: 'Snow-Plateau Bright Sky',
    nameZh: '雪域高原朗空',
    bgHex: 0xbecfe0,
    fogHex: 0xc9d8e6,
    sunHex: 0xfbf0e0,
    sunIntensity: 2.22,
    sunOffset: new THREE.Vector3(20, 26, 20),
    hemiSky: 0xd6e6f5,
    hemiGround: 0x7089b3, // Papercraft snow-bright cool lilac-blue shadow bounce!
    hemiIntensity: 0.58,
    rimHex: 0xa4bbe0,
    rimIntensity: 0.36,
    lanternPower: 0.72,
    windowGlow: 0.72,
    bloomStrength: 0.025,
    exposure: 0.92
  },
  {
    id: 'festival',
    nameEn: 'Shangyuan Lantern Night',
    nameZh: '上元孔明灯夜',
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
    uFocusBand: { value: 0.22 },
    uBlurMax: { value: 9.5 },
    uVignette: { value: 0.28 }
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

    float paperHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      // Papercraft macro tilt-shift lens (look.md §6-7): crisp ~42% center focus band,
      // smooth miniature bokeh ramping at top & bottom edges (near gain 1.35x on bottom)
      float dy = vUv.y - uFocusY;
      float nearGain = dy < 0.0 ? 1.35 : 1.0;
      float distFromFocus = abs(dy) * nearGain;
      float coc = smoothstep(uFocusBand * 0.78, uFocusBand * 2.15, distFromFocus);
      float radius = coc * uBlurMax;

      vec2 texel = 1.0 / uResolution;
      vec4 centerSample = texture2D(tDiffuse, vUv);
      vec3 col = centerSample.rgb;

      if (radius > 0.25) {
        vec3 sum = col * 1.1;
        float totalW = 1.1;
        const int TAPS = 16;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i) + 0.5;
          float ang = fi * 2.39996323;
          float rNorm = pow(fi / float(TAPS), 0.72);
          float r = rNorm * radius;
          vec2 offset = vec2(cos(ang), sin(ang)) * r * texel;
          vec3 s = texture2D(tDiffuse, clamp(vUv + offset, 0.001, 0.999)).rgb;
          float w = 0.75 + 0.25 * rNorm;
          sum += s * w;
          totalW += w;
        }
        col = sum / totalW;
      } else {
        // Gentle in-band unsharp mask (look.md §7.2) so printed paper motifs stay razor-crisp!
        vec3 blur4 = (
          texture2D(tDiffuse, clamp(vUv + vec2(texel.x, 0.0), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(texel.x, 0.0), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv + vec2(0.0, texel.y), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(0.0, texel.y), 0.001, 0.999)).rgb
        ) * 0.25;
        vec3 detail = clamp(col - blur4, -0.18, 0.18);
        col = clamp(col + detail * (0.26 * (1.0 - coc)), 0.0, 1.0);
      }

      // Subtle cardstock paper tooth grain (~1.1% shaped by luma, softer inside blur)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float g = (paperHash(floor(gl_FragCoord.xy)) - 0.5) * 0.026 * (1.0 - coc * 0.55) * (0.55 + 0.45 * luma);
      col += vec3(g, g * 0.98, g * 0.94);

      // Gentle warm artbook corner vignette (keeps cornerCentre <= 1.15, never black)
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      float vig = 1.0 - r2 * (0.52 * uVignette / 0.28);
      col *= mix(vec3(0.95, 0.92, 0.88), vec3(1.0), clamp(vig, 0.78, 1.0));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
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
      tiltShiftPass.uniforms.uBlurMax.value = 6.0;
      renderer.shadowMap.autoUpdate = true;
    } else {
      sunLight.castShadow = true;
      tiltShiftPass.enabled = true;
      tiltShiftPass.uniforms.uBlurMax.value = 9.5;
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
