/* ---------- Renderer, Szene, Kamera und Steuerung: das Fundament, auf dem alles andere aufbaut ---------- */
const $ = id => document.getElementById(id);
const canvas = $('stage');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  if (!window.THREE) throw new Error('three');
  THREE.ColorManagement.legacyMode = false;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('fail').hidden = false;
  return;
}
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#CFE6EE');
scene.fog = new THREE.Fog('#CFE6EE', 26, 70);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
camera.position.set(9, 8, 11);
const controls = new THREE.OrbitControls(camera, canvas);
controls.target.set(0, -0.3, 0);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 28;
controls.minPolarAngle = 0.45;
controls.maxPolarAngle = 1.4;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.5;
