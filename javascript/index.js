// Minecraft-like 3D Game
const gameBox = document.querySelector('.game-box');
const canvas = document.getElementById('gameCanvas');

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Sky blue

const camera = new THREE.PerspectiveCamera(75, 1280 / 720, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setSize(1280, 720);
renderer.shadowMap.enabled = true;

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 50, 50);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
scene.add(directionalLight);

// Player position and controls
const player = {
    position: new THREE.Vector3(0, 5, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    speed: 0.1,
    onGround: false
};

// Camera controls
let pitch = 0;
let yaw = 0;
const mouseSensitivity = 0.002;

// Block management
const blocks = new Map();
const blockSize = 1;

// Texture loader
const textureLoader = new THREE.TextureLoader();
const textureCache = {};
const materialUpdateCallbacks = []; // Store callbacks to update materials when textures load

// Load textures
function loadTexture(path, onLoadCallback) {
    if (textureCache[path]) {
        const cachedTexture = textureCache[path];
        // If already loaded, call callback immediately
        if (cachedTexture.image && cachedTexture.image.complete && cachedTexture.image.naturalWidth > 0) {
            if (onLoadCallback) onLoadCallback(cachedTexture);
        } else if (onLoadCallback) {
            // Store callback to call when texture loads
            materialUpdateCallbacks.push({ texture: cachedTexture, callback: onLoadCallback });
        }
        return cachedTexture;
    }
    
    const texture = textureLoader.load(
        path,
        (tex) => {
            // Texture loaded successfully
            console.log('Texture loaded:', path);
            // Call all pending callbacks for this texture
            materialUpdateCallbacks.forEach((item, index) => {
                if (item.texture === tex) {
                    item.callback(tex);
                    materialUpdateCallbacks.splice(index, 1);
                }
            });
        },
        undefined,
        (err) => {
            console.error('Failed to load texture:', path, err);
        }
    );
    // Set properties
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    textureCache[path] = texture;
    
    if (onLoadCallback) {
        materialUpdateCallbacks.push({ texture: texture, callback: onLoadCallback });
    }
    
    return texture;
}

// Block types - 9 different blocks with texture paths
const blockTypes = {
    grass: { 
        top: 'textures/grass.png', 
        side: 'textures/dirt.jpg', 
        bottom: 'textures/dirt.jpg', 
        name: 'Grass' 
    },
    dirt: { 
        top: 'textures/dirt.jpg', 
        side: 'textures/dirt.jpg', 
        bottom: 'textures/dirt.jpg', 
        name: 'Dirt' 
    },
    stone: { 
        top: 'textures/stone.png', 
        side: 'textures/stone.png', 
        bottom: 'textures/stone.png', 
        name: 'Stone' 
    },
    wood: { 
        top: 'textures/dirt.jpg', // Fallback - no wood texture
        side: 'textures/dirt.jpg', 
        bottom: 'textures/dirt.jpg', 
        name: 'Wood',
        color: 0x8d6e63 // Use color as fallback
    },
    sand: { 
        top: 'textures/sand.png', 
        side: 'textures/sand.png', 
        bottom: 'textures/sand.png', 
        name: 'Sand' 
    },
    gravel: { 
        top: 'textures/gravel.png', 
        side: 'textures/gravel.png', 
        bottom: 'textures/gravel.png', 
        name: 'Gravel' 
    },
    cobblestone: { 
        top: 'textures/cobblestone.png', 
        side: 'textures/cobblestone.png', 
        bottom: 'textures/cobblestone.png', 
        name: 'Cobblestone' 
    },
    leaves: { 
        top: 'textures/leaves.png', 
        side: 'textures/leaves.png', 
        bottom: 'textures/leaves.png', 
        name: 'Leaves' 
    },
    glass: { 
        top: null, 
        side: null, 
        bottom: null, 
        name: 'Glass',
        color: 0xe3f2fd // Use color for glass
    }
};

// Hotbar - 9 slots
const hotbar = [
    'grass',
    'dirt',
    'stone',
    'wood',
    'sand',
    'gravel',
    'cobblestone',
    'leaves',
    'glass'
];

let selectedSlot = 0; // Currently selected slot (0-8)

// Fallback colors for blocks
const blockColors = {
    grass: { top: 0x7cb342, side: 0x8bc34a, bottom: 0x795548 },
    dirt: { top: 0x795548, side: 0x795548, bottom: 0x795548 },
    stone: { top: 0x757575, side: 0x757575, bottom: 0x757575 },
    wood: { top: 0x8d6e63, side: 0x6d4c41, bottom: 0x8d6e63 },
    sand: { top: 0xfdd835, side: 0xfdd835, bottom: 0xfdd835 },
    gravel: { top: 0x9e9e9e, side: 0x9e9e9e, bottom: 0x9e9e9e },
    cobblestone: { top: 0x616161, side: 0x616161, bottom: 0x616161 },
    leaves: { top: 0x4caf50, side: 0x4caf50, bottom: 0x4caf50 },
    glass: { top: 0xe3f2fd, side: 0xe3f2fd, bottom: 0xe3f2fd }
};

// Check if block exists at position
function hasBlock(x, y, z) {
    return blocks.has(`${x},${y},${z}`);
}

// Create material for a specific face
function createFaceMaterial(type, faceType) {
    const blockInfo = blockTypes[type] || blockTypes.dirt;
    const colors = blockColors[type] || blockColors.dirt;
    const isGlass = type === 'glass';
    const isWood = type === 'wood';
    
    if (isGlass) {
        return new THREE.MeshLambertMaterial({ 
            color: blockInfo.color, 
            transparent: true, 
            opacity: 0.5 
        });
    }
    
    if (isWood) {
        const color = colors[faceType] || colors.side;
        return new THREE.MeshLambertMaterial({ color: color });
    }
    
    let texturePath = null;
    if (faceType === 'top') texturePath = blockInfo.top;
    else if (faceType === 'bottom') texturePath = blockInfo.bottom;
    else texturePath = blockInfo.side;
    
    if (texturePath) {
        const fallbackColor = colors[faceType] || colors.side;
        const material = new THREE.MeshLambertMaterial({ 
            color: fallbackColor
        });
        
        const texture = loadTexture(texturePath, (loadedTexture) => {
            material.map = loadedTexture;
            material.color.setHex(0xffffff);
            material.needsUpdate = true;
        });
        
        if (texture.image && texture.image.complete && texture.image.naturalWidth > 0) {
            material.map = texture;
            material.color.setHex(0xffffff);
        }
        
        return material;
    }
    
    const color = colors[faceType] || colors.side || 0xffffff;
    return new THREE.MeshLambertMaterial({ color: color });
}

// Create block geometry with only visible faces
function createBlockGeometry(x, y, z, type) {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const faceTypes = []; // Track face type for each face
    let vertexOffset = 0;
    
    const s = blockSize / 2; // Half size
    
    // Helper to add a face
    function addFace(faceVertices, faceNormal, faceType) {
        const startIndex = vertexOffset;
        const materialIndex = faceTypes.length; // Material index for this face
        const startIndexOffset = indices.length; // Starting index offset
        
        for (let i = 0; i < 4; i++) {
            vertices.push(...faceVertices[i]);
            normals.push(...faceNormal);
            // UV coordinates
            if (i === 0) uvs.push(0, 0);
            else if (i === 1) uvs.push(1, 0);
            else if (i === 2) uvs.push(1, 1);
            else uvs.push(0, 1);
        }
        // Two triangles per face (6 indices)
        indices.push(startIndex, startIndex + 1, startIndex + 2);
        indices.push(startIndex, startIndex + 2, startIndex + 3);
        vertexOffset += 4;
        faceTypes.push(faceType);
        
        // Add geometry group for this face (start offset, count, material index)
        geometry.addGroup(startIndexOffset, 6, materialIndex);
    }
    
    // Right face (+x) - counter-clockwise when viewed from outside
    if (!hasBlock(x + 1, y, z)) {
        addFace(
            [[s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s]],
            [1, 0, 0],
            'side'
        );
    }
    
    // Left face (-x) - counter-clockwise when viewed from outside
    if (!hasBlock(x - 1, y, z)) {
        addFace(
            [[-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s]],
            [-1, 0, 0],
            'side'
        );
    }
    
    // Top face (+y) - counter-clockwise when viewed from outside
    if (!hasBlock(x, y + 1, z)) {
        addFace(
            [[-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s]],
            [0, 1, 0],
            'top'
        );
    }
    
    // Bottom face (-y) - counter-clockwise when viewed from outside
    if (!hasBlock(x, y - 1, z)) {
        addFace(
            [[-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s]],
            [0, -1, 0],
            'bottom'
        );
    }
    
    // Front face (+z) - counter-clockwise when viewed from outside
    if (!hasBlock(x, y, z + 1)) {
        addFace(
            [[-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]],
            [0, 0, 1],
            'side'
        );
    }
    
    // Back face (-z) - counter-clockwise when viewed from outside
    if (!hasBlock(x, y, z - 1)) {
        addFace(
            [[s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s]],
            [0, 0, -1],
            'side'
        );
    }
    
    if (vertices.length === 0) return null; // No visible faces
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    
    // Create materials array based on face types
    const materialArray = faceTypes.map(faceType => createFaceMaterial(type, faceType));
    
    return { geometry, materials: materialArray };
}

function createBlock(x, y, z, type = 'dirt') {
    const key = `${x},${y},${z}`;
    if (blocks.has(key)) return null;
    
    const result = createBlockGeometry(x, y, z, type);
    if (!result) return null; // No visible faces
    
    const mesh = new THREE.Mesh(result.geometry, result.materials);
    mesh.position.set(x, y, z);
    mesh.castShadow = type !== 'glass';
    mesh.receiveShadow = true;
    mesh.userData = { type, x, y, z };
    
    scene.add(mesh);
    blocks.set(key, mesh);
    
    // Update neighboring blocks
    updateNeighborBlocks(x, y, z);
    
    return mesh;
}

function removeBlock(x, y, z) {
    const key = `${x},${y},${z}`;
    const block = blocks.get(key);
    if (block) {
        scene.remove(block);
        block.geometry.dispose();
        if (Array.isArray(block.material)) {
            block.material.forEach(mat => mat.dispose());
        } else {
            block.material.dispose();
        }
        blocks.delete(key);
        
        // Update neighboring blocks to show newly visible faces
        updateNeighborBlocks(x, y, z);
        
        return true;
    }
    return false;
}

// Update neighboring blocks when a block is added or removed
function updateNeighborBlocks(x, y, z) {
    const neighbors = [
        [x + 1, y, z],
        [x - 1, y, z],
        [x, y + 1, z],
        [x, y - 1, z],
        [x, y, z + 1],
        [x, y, z - 1]
    ];
    
    neighbors.forEach(([nx, ny, nz]) => {
        const neighborKey = `${nx},${ny},${nz}`;
        const neighbor = blocks.get(neighborKey);
        if (neighbor) {
            // Remove old block
            scene.remove(neighbor);
            neighbor.geometry.dispose();
            if (Array.isArray(neighbor.material)) {
                neighbor.material.forEach(mat => mat.dispose());
            } else {
                neighbor.material.dispose();
            }
            
            // Recreate with updated faces
            const { type } = neighbor.userData;
            const result = createBlockGeometry(nx, ny, nz, type);
            if (result) {
                const newMesh = new THREE.Mesh(result.geometry, result.materials);
                newMesh.position.set(nx, ny, nz);
                newMesh.castShadow = type !== 'glass';
                newMesh.receiveShadow = true;
                newMesh.userData = { type, x: nx, y: ny, z: nz };
                scene.add(newMesh);
                blocks.set(neighborKey, newMesh);
            } else {
                // No visible faces, remove block
                blocks.delete(neighborKey);
            }
        }
    });
}

// Generate terrain
function generateTerrain() {
    const size = 20;
    for (let x = -size; x < size; x++) {
        for (let z = -size; z < size; z++) {
            const height = Math.floor(Math.random() * 3) + 2;
            for (let y = 0; y < height; y++) {
                let type = 'dirt';
                if (y === height - 1) type = 'grass';
                else if (y < height - 2) type = 'stone';
                createBlock(x, y, z, type);
            }
        }
    }
}

// Raycasting for block selection
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function getBlockAtCursor() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const intersects = raycaster.intersectObjects(Array.from(blocks.values()));
    
    if (intersects.length > 0) {
        return intersects[0];
    }
    return null;
}

// Controls
const keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    
    // Hotbar selection with number keys 1-9
    if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const slot = parseInt(e.code.replace('Digit', '')) - 1;
        if (slot >= 0 && slot < 9) {
            selectedSlot = slot;
            updateHotbar();
        }
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Mouse movement
let isPointerLocked = false;
canvas.addEventListener('click', () => {
    canvas.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === canvas;
    if (isPointerLocked) {
        if (!isRunning) {
            startTimer();
        }
    } else {
        stopTimer();
    }
});

document.addEventListener('mousemove', (e) => {
    if (isPointerLocked) {
        yaw -= e.movementX * mouseSensitivity;
        pitch -= e.movementY * mouseSensitivity;
        pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch));
    }
});

// Mouse clicks
document.addEventListener('mousedown', (e) => {
    if (!isPointerLocked) return;
    
    const intersect = getBlockAtCursor();
    if (intersect) {
        const block = intersect.object;
        const { x, y, z } = block.userData;
        
        if (e.button === 0) { // Left click - break block
            removeBlock(x, y, z);
            incrementScore();
        } else if (e.button === 2) { // Right click - place block
            const normal = intersect.face.normal;
            const newX = Math.round(x + normal.x);
            const newY = Math.round(y + normal.y);
            const newZ = Math.round(z + normal.z);
            
            // Don't place block where player is
            const playerBlockX = Math.floor(player.position.x);
            const playerBlockY = Math.floor(player.position.y);
            const playerBlockZ = Math.floor(player.position.z);
            
            if (!(newX === playerBlockX && newY === playerBlockY && newZ === playerBlockZ) &&
                !(newX === playerBlockX && newY === playerBlockY - 1 && newZ === playerBlockZ)) {
                const selectedBlockType = hotbar[selectedSlot];
                createBlock(newX, newY, newZ, selectedBlockType);
            }
        }
    }
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

// Physics and movement
function updatePlayer(deltaTime) {
    // Apply gravity
    if (!player.onGround) {
        player.velocity.y -= 0.02;
    }
    
    // Movement
    const moveVector = new THREE.Vector3();
    if (keys['KeyW']) moveVector.z -= 1;
    if (keys['KeyS']) moveVector.z += 1;
    if (keys['KeyA']) moveVector.x -= 1;
    if (keys['KeyD']) moveVector.x += 1;
    if (keys['Space'] && player.onGround) {
        player.velocity.y = 0.15;
        player.onGround = false;
    }
    
    moveVector.normalize();
    moveVector.multiplyScalar(player.speed);
    
    // Rotate movement vector based on yaw
    moveVector.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    
    player.velocity.x = moveVector.x;
    player.velocity.z = moveVector.z;
    
    // Update position
    const newPos = player.position.clone().add(player.velocity);
    
    // Simple collision detection
    const blockX = Math.floor(newPos.x);
    const blockY = Math.floor(newPos.y);
    const blockZ = Math.floor(newPos.z);
    
    player.onGround = false;
    if (blocks.has(`${blockX},${blockY - 1},${blockZ}`)) {
        player.onGround = true;
        if (player.velocity.y < 0) {
            player.velocity.y = 0;
            newPos.y = blockY + 0.5;
        }
    }
    
    // Check for collisions
    if (!blocks.has(`${blockX},${blockY},${blockZ}`) &&
        !blocks.has(`${blockX},${blockY + 1},${blockZ}`)) {
        player.position.copy(newPos);
    } else {
        player.velocity.x = 0;
        player.velocity.z = 0;
    }
    
    // Apply friction
    player.velocity.x *= 0.8;
    player.velocity.z *= 0.8;
}

// Update camera
function updateCamera() {
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.position.copy(player.position);
    camera.position.y += 1.6; // Eye height
}

// FPS tracking
let frameCount = 0;
let fpsLastTime = performance.now();
let currentFPS = 0;

function updateFPS() {
    frameCount++;
    const now = performance.now();
    const elapsed = now - fpsLastTime;
    
    // Update FPS display every second
    if (elapsed >= 1000) {
        currentFPS = Math.round((frameCount * 1000) / elapsed);
        frameCount = 0;
        fpsLastTime = now;
        
        const fpsElement = document.getElementById('fps');
        if (fpsElement) {
            fpsElement.textContent = `FPS: ${currentFPS}`;
        }
    }
}

// Animation loop
let lastTime = 0;
function animate(currentTime) {
    requestAnimationFrame(animate);
    
    const deltaTime = (currentTime - lastTime) / 16;
    lastTime = currentTime;
    
    updatePlayer(deltaTime);
    updateCamera();
    renderer.render(scene, camera);
    updateFPS();
}

// Hotbar UI
function updateHotbar() {
    for (let i = 0; i < 9; i++) {
        const slot = document.getElementById(`hotbar-slot-${i}`);
        if (slot) {
            slot.classList.toggle('selected', i === selectedSlot);
            const blockType = hotbar[i];
            const blockInfo = blockTypes[blockType];
            slot.textContent = blockInfo ? blockInfo.name : '';
        }
    }
}

function createHotbar() {
    const hotbarContainer = document.getElementById('hotbar');
    if (!hotbarContainer) return;
    
    for (let i = 0; i < 9; i++) {
        const slot = document.createElement('div');
        slot.className = 'hotbar-slot';
        slot.id = `hotbar-slot-${i}`;
        const blockType = hotbar[i];
        const blockInfo = blockTypes[blockType];
        slot.textContent = blockInfo ? blockInfo.name : '';
        
        // Set background image if texture exists, otherwise use color
        if (blockInfo && blockInfo.side) {
            slot.style.backgroundImage = `url(${blockInfo.side})`;
            slot.style.backgroundSize = 'cover';
            slot.style.backgroundPosition = 'center';
        } else if (blockInfo && blockInfo.color) {
            slot.style.backgroundColor = `#${blockInfo.color.toString(16).padStart(6, '0')}`;
        } else {
            slot.style.backgroundColor = '#333';
        }
        
        hotbarContainer.appendChild(slot);
    }
    updateHotbar();
}

// Initialize
generateTerrain();
createHotbar();
player.position.set(0, 10, 0);
animate(0);
