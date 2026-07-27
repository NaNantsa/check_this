const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

// 1. POUSSIÈRE D'ÉTOILES EN ARRIÈRE-PLAN
const bgParticles = Array.from({ length: 80 }, () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  size: Math.random() * 1.5 + 0.5,
  alpha: Math.random(),
  speed: Math.random() * 0.005 + 0.002
}));

// 2. POINTS EN TEXTE "I LOVE YOU" DANS LE CŒUR 3D
const phrase = "I LOVE YOU ";
const textPoints = [];
const layers = 28;           // Tranches verticales du cœur
const pointsPerLayer = 36;   // Caractères par anneau

for (let l = 0; l < layers; l++) {
  const v = l / (layers - 1); // 0 (bas) à 1 (haut)
  const phi = v * Math.PI;

  // Profil galbé du cœur
  const layerRadius = Math.sin(phi); 
  if (layerRadius < 0.05) continue;

  for (let p = 0; p < pointsPerLayer; p++) {
    const u = (p / pointsPerLayer) * Math.PI * 2;

    // Équation 3D du cœur
    const x = 16 * Math.pow(Math.sin(u), 3) * layerRadius;
    const y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * layerRadius;
    const z = (v - 0.5) * 20 + Math.sin(u * 2) * 3;

    textPoints.push({
      x: x,
      y: y,
      z: z,
      char: phrase[(p + l) % phrase.length],
      layerIndex: l
    });
  }
}

// 3. INTERACTIONS (SOURIS & CLIC)
let targetRotX = 0, targetRotY = 0;
let rotX = 0, rotY = 0;
let clickPulse = 0;

window.addEventListener("mousemove", (e) => {
  targetRotY = (e.clientX - width / 2) * 0.001;
  targetRotX = (e.clientY - height / 2) * 0.001;
});

window.addEventListener("click", () => {
  clickPulse = 1.0; // Impulsion au clic
});

// 4. BOUCLE D'ANIMATION
let time = 0;

function animate() {
  time += 0.02;

  // Fond d'espace profond avec traînée de lumière
  ctx.fillStyle = "rgba(2, 0, 5, 0.25)";
  ctx.fillRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.min(width, height) / 38;

  // Dessin des étoiles de fond
  bgParticles.forEach(p => {
    p.alpha += p.speed;
    const a = (Math.sin(p.alpha) + 1) / 2;
    ctx.fillStyle = `rgba(255, 200, 240, ${a * 0.4})`;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });

  // Inertie des mouvements de rotation
  rotX += (targetRotX - rotX) * 0.05;
  rotY += (targetRotY - rotY) * 0.05;

  const autoAngleY = time * 0.8;
  const totalAngleY = autoAngleY + rotY;
  const totalAngleX = rotX;

  // Battement naturel + impulsion au clic
  clickPulse *= 0.92;
  const heartbeat = 1 + Math.sin(time * 3) * 0.05 + Math.pow(Math.sin(time * 6), 4) * 0.03 + clickPulse * 0.25;

  const cosY = Math.cos(totalAngleY), sinY = Math.sin(totalAngleY);
  const cosX = Math.cos(totalAngleX), sinX = Math.sin(totalAngleX);

  // Transformation des points
  const projectedPoints = textPoints.map(p => {
    let x = p.x * heartbeat;
    let y = p.y * heartbeat;
    let z = p.z * heartbeat;

    // Rotation Y
    let rx = x * cosY - z * sinY;
    let rz = x * sinY + z * cosY;

    // Rotation X
    let ry = y * cosX - rz * sinX;
    rz = y * sinX + rz * cosX;

    return {
      x: centerX + rx * scale,
      y: centerY + ry * scale,
      z: rz,
      char: p.char,
      layer: p.layerIndex
    };
  });

  // Tri selon la profondeur (Depth Sorting)
  projectedPoints.sort((a, b) => a.z - b.z);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Onde de lumière qui remonte le cœur
  const wave = (Math.sin(time * 4) + 1) * 14;

  projectedPoints.forEach(p => {
    const alpha = Math.max(0.15, (p.z + 25) / 50);
    const fontSize = Math.max(8, 12 + p.z * 0.2);

    // Si l'onde lumineuse passe sur ce point, il devient ultra brillant
    const isLit = Math.abs(p.layer - wave) < 2.5;

    ctx.font = `bold ${fontSize}px 'Courier New', monospace`;

    if (isLit) {
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ff2a9d";
      ctx.shadowBlur = 18;
    } else {
      ctx.fillStyle = `rgba(255, 120, 200, ${alpha})`;
      ctx.shadowColor = "#e60073";
      ctx.shadowBlur = 8;
    }

    ctx.fillText(p.char, p.x, p.y);
  });

  requestAnimationFrame(animate);
}

animate();