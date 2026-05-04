let scene, camera, renderer, particles;
const count = 20000;
let currentState = 'sphere';

/* ─────────────────────────────────────────
   Helpers responsivos
───────────────────────────────────────── */
function isMobileLandscape() {
    return window.innerHeight < 500 && window.innerWidth > window.innerHeight;
}

function isTablet() {
    return window.innerWidth >= 768 && window.innerWidth <= 1024;
}

function getSceneParams() {
    const w = window.innerWidth;

    if (isMobileLandscape()) {
        return { camY: 4.15, camZ: 15.5, heartScale: 5.0, yOffset: 1.2 };
    } else if (w < 480) {
        return { camY: 5.44, camZ: 20.28, heartScale: 5.8, yOffset: 1.5 };
    } else if (w < 768) {
        return { camY: 5.44, camZ: 20.28, heartScale: 6.5, yOffset: 1.6 };
    } else if (isTablet()) {
        return { camY: 5.44, camZ: 20.28, heartScale: 7.0, yOffset: 1.7 };
    } else {
        return { camY: 5.44, camZ: 20.28, heartScale: 7.5, yOffset: 1.8 };
    }
}

/* ─────────────────────────────────────────
   Init
───────────────────────────────────────── */
function init() {
    scene    = new THREE.Scene();
    camera   = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000);
    document.getElementById('container').appendChild(renderer.domElement);

    updateCamera();
    createParticles();
    setupEventListeners();
    animate();
}

function updateCamera() {
    const p = getSceneParams();
    camera.position.set(0, p.camY, p.camZ);
    camera.lookAt(0, 0, 0);
}

/* ─────────────────────────────────────────
   Heart distribution
───────────────────────────────────────── */
function heartDistribution(i, total, scale, yOffset) {
    const u = ((i % Math.sqrt(total)) / Math.sqrt(total)) * Math.PI * 2;
    const v = (Math.floor(i / Math.sqrt(total)) / Math.sqrt(total)) * Math.PI;

    const sinV = Math.sin(v);
    const cosV = Math.cos(v);
    const sinU = Math.sin(u);
    const cosU = Math.cos(u);

    const x    = scale * sinV * sinV * sinV * cosU;
    const yRaw = (13 * cosV - 5 * Math.cos(2 * v) - 2 * Math.cos(3 * v) - Math.cos(4 * v)) / 16;
    const yStr = yRaw >= 0 ? yRaw * 1.0 : yRaw * 1.55;
    const y    = scale * yStr + yOffset;
    const z    = scale * sinV * sinV * sinV * sinU;

    return { x, y, z };
}

/* ─────────────────────────────────────────
   Create particles
───────────────────────────────────────── */
function createParticles() {
    const { heartScale, yOffset } = getSceneParams();
    const geometry  = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors    = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        const point = heartDistribution(i, count, heartScale, yOffset);

        positions[i * 3]     = point.x + (Math.random() - 0.5) * 0.3;
        positions[i * 3 + 1] = point.y + (Math.random() - 0.5) * 0.3;
        positions[i * 3 + 2] = point.z + (Math.random() - 0.5) * 0.3;

        const color = new THREE.Color();
        const t = (point.y + 8) / 16;
        color.setHSL(0.95 + t * 0.08, 0.9, 0.4 + t * 0.3);

        colors[i * 3]     = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color',    new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.08,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.8,
        sizeAttenuation: true
    });

    if (particles) scene.remove(particles);
    particles = new THREE.Points(geometry, material);
    particles.rotation.set(0, 0, 0);
    scene.add(particles);
}

/* ─────────────────────────────────────────
   Event listeners
───────────────────────────────────────── */
function setupEventListeners() {
    const typeBtn = document.getElementById('typeBtn');
    const input   = document.getElementById('morphText');

    typeBtn.addEventListener('click', () => {
        const text = input.value.trim();
        if (text) morphToText(text);
    });

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const text = input.value.trim();
            if (text) morphToText(text);
        }
    });
}

/* ─────────────────────────────────────────
   Text points
───────────────────────────────────────── */
function createTextPoints(text) {
    const canvas   = document.createElement('canvas');
    const ctx      = canvas.getContext('2d');
    const fontSize = isMobileLandscape() ? 100 : 160;
    const padding  = 30;

    ctx.font = `bold ${fontSize}px Arial`;
    const textWidth  = ctx.measureText(text).width;
    const textHeight = fontSize * 1.2;

    canvas.width  = textWidth  + padding * 2;
    canvas.height = textHeight + padding * 2;

    ctx.fillStyle    = 'white';
    ctx.font         = `bold ${fontSize}px Arial`;
    ctx.textBaseline = 'middle';
    ctx.textAlign    = 'center';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const imageData   = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels      = imageData.data;
    const validPixels = [];

    for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 128) {
            validPixels.push({
                x: (i / 4) % canvas.width,
                y: Math.floor((i / 4) / canvas.width)
            });
        }
    }

    const points = [];
    const needed = Math.floor(count * 0.85);
    const scale  = isMobileLandscape() ? 10 : 13;

    for (let i = 0; i < needed; i++) {
        const px = validPixels[Math.floor(Math.random() * validPixels.length)];
        points.push({
            x:  (px.x - canvas.width  / 2) / (fontSize / scale) + (Math.random() - 0.5) * 0.15,
            y: -(px.y - canvas.height / 2) / (fontSize / scale) + (Math.random() - 0.5) * 0.15
        });
    }

    return points;
}

/* ─────────────────────────────────────────
   Morph to text
───────────────────────────────────────── */
function morphToText(text) {
    currentState = 'text';
    const textPoints      = createTextPoints(text);
    const positions       = particles.geometry.attributes.position.array;
    const targetPositions = new Float32Array(count * 3);

    gsap.to(particles.rotation, { x: 0, y: 0, z: 0, duration: 0.5 });

    for (let i = 0; i < count; i++) {
        if (i < textPoints.length) {
            targetPositions[i * 3]     = textPoints[i].x;
            targetPositions[i * 3 + 1] = textPoints[i].y;
            targetPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
        } else {
            const angle  = Math.random() * Math.PI * 2;
            const radius = Math.random() * 25 + 12;
            targetPositions[i * 3]     = Math.cos(angle) * radius;
            targetPositions[i * 3 + 1] = Math.sin(angle) * radius;
            targetPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
        }
    }

    for (let i = 0; i < positions.length; i += 3) {
        gsap.to(particles.geometry.attributes.position.array, {
            [i]:     targetPositions[i],
            [i + 1]: targetPositions[i + 1],
            [i + 2]: targetPositions[i + 2],
            duration: 2,
            ease: 'power2.inOut',
            onUpdate: () => { particles.geometry.attributes.position.needsUpdate = true; }
        });
    }

    setTimeout(() => { morphToHeart(); }, 4000);
}

/* ─────────────────────────────────────────
   Morph back to heart
───────────────────────────────────────── */
function morphToHeart() {
    currentState = 'sphere';
    const { heartScale, yOffset } = getSceneParams();
    const positions       = particles.geometry.attributes.position.array;
    const targetPositions = new Float32Array(count * 3);
    const colors          = particles.geometry.attributes.color.array;

    for (let i = 0; i < count; i++) {
        const point = heartDistribution(i, count, heartScale, yOffset);

        targetPositions[i * 3]     = point.x + (Math.random() - 0.5) * 0.3;
        targetPositions[i * 3 + 1] = point.y + (Math.random() - 0.5) * 0.3;
        targetPositions[i * 3 + 2] = point.z + (Math.random() - 0.5) * 0.3;

        const color = new THREE.Color();
        const t = (point.y + 8) / 16;
        color.setHSL(0.95 + t * 0.08, 0.9, 0.4 + t * 0.3);

        colors[i * 3]     = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    for (let i = 0; i < positions.length; i += 3) {
        gsap.to(particles.geometry.attributes.position.array, {
            [i]:     targetPositions[i],
            [i + 1]: targetPositions[i + 1],
            [i + 2]: targetPositions[i + 2],
            duration: 2,
            ease: 'power2.inOut',
            onUpdate: () => { particles.geometry.attributes.position.needsUpdate = true; }
        });
    }

    for (let i = 0; i < colors.length; i += 3) {
        gsap.to(particles.geometry.attributes.color.array, {
            [i]:     colors[i],
            [i + 1]: colors[i + 1],
            [i + 2]: colors[i + 2],
            duration: 2,
            ease: 'power2.inOut',
            onUpdate: () => { particles.geometry.attributes.color.needsUpdate = true; }
        });
    }
}

/* ─────────────────────────────────────────
   Animate loop
───────────────────────────────────────── */
function animate() {
    requestAnimationFrame(animate);
    if (currentState === 'sphere') {
        particles.rotation.y += 0.002;
    }
    renderer.render(scene, camera);
}

/* ─────────────────────────────────────────
   Resize con debounce — maneja rotación
───────────────────────────────────────── */
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        updateCamera();

        if (currentState === 'sphere') {
            createParticles();
        }
    }, 150);
});

/* ─────────────────────────────────────────
   Start
───────────────────────────────────────── */
init();