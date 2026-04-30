const canvas = document.getElementById("viewer");
const DEFAULT_SKIN = "https://minotar.net/skin/Steve";
let currentSkinURL = DEFAULT_SKIN;

// ===== INICIALIZAÇÃO =====
const viewer = new skinview3d.SkinViewer({
    canvas: canvas,
    width: 600,
    height: 600,
    skin: DEFAULT_SKIN
});

viewer.controls.enableRotate = true;
viewer.controls.enableZoom = true;
viewer.controls.enableDamping = true; 
viewer.controls.dampingFactor = 0.1;  

const player = viewer.playerObject;

const ambient = new THREE.AmbientLight(0xffffff, 0.3); 
const light = new THREE.DirectionalLight(0xffffff, 1);
viewer.scene.add(ambient);
viewer.scene.add(light);

// ===== ELEMENTOS DO DOM =====
const dom = {
    rotX: document.getElementById("rotX"),
    rotY: document.getElementById("rotY"),
    rotZ: document.getElementById("rotZ"),
    part: document.getElementById("partSelect"),
    skin: document.getElementById("skinInput"),
    lInt: document.getElementById("lightIntensity"),
    lAng: document.getElementById("lightAngle"),
    fBri: document.getElementById("filterBri"),
    fSat: document.getElementById("filterSat"),
    fCon: document.getElementById("filterCon"),
    fTemp: document.getElementById("filterTemp"),
    fHue: document.getElementById("filterHue"),
    vLAng: document.getElementById("valLightAngle")
};

// ===== FUNÇÕES DE CÂMERA =====
function rotateCamera(deg) {
    const rad = deg * (Math.PI / 180);
    const radius = 60;

    viewer.controls.object.position.set(
        Math.sin(rad) * radius,
        0,
        Math.cos(rad) * radius
    );

    viewer.controls.target.set(0, 0, 0); 
    viewer.controls.update();
}

function resetCamera() {
    viewer.controls.object.position.set(0, 0, 60);
    viewer.controls.target.set(0, 0, 0);
    viewer.controls.update();
}

// ===== VISIBILIDADE =====
function updateVisibility() {
    player.skin.head.visible = document.getElementById("visHead").checked;
    player.skin.body.visible = document.getElementById("visBody").checked;
    player.skin.leftArm.visible = document.getElementById("visLeftArm").checked;
    player.skin.rightArm.visible = document.getElementById("visRightArm").checked;
    player.skin.leftLeg.visible = document.getElementById("visLeftLeg").checked;
    player.skin.rightLeg.visible = document.getElementById("visRightLeg").checked;
}

function resetVisibility() {
    ["visHead", "visBody", "visLeftArm", "visRightArm", "visLeftLeg", "visRightLeg"].forEach(id => {
        document.getElementById(id).checked = true;
    });
    updateVisibility();
}

// ===== RESETS =====
function resetSkin() {
    currentSkinURL = DEFAULT_SKIN;
    viewer.loadSkin(DEFAULT_SKIN);
    dom.skin.value = ""; 
}

function resetPose() {
    ['head', 'body', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'].forEach(p => player.skin[p].rotation.set(0, 0, 0));
    player.position.y = 0; 
    updateSlidersFromPart();
}

function resetRotation() {
    const part = player.skin[dom.part.value];
    if (part) part.rotation.set(0, 0, 0);
    updateSlidersFromPart();
}

function resetLighting() {
    dom.lInt.value = 1; dom.lAng.value = 45;
    updateLight();
}

function resetFilters() {
    dom.fBri.value = 100; dom.fSat.value = 100; dom.fCon.value = 100; 
    dom.fTemp.value = 0; dom.fHue.value = 0;
    applyFilters();
}

function refazerRender() {
    resetSkin(); 
    resetPose(); 
    resetRotation();
    resetLighting(); 
    resetFilters(); 
    resetCamera();
    resetVisibility();
}

// ===== ILUMINAÇÃO =====
function updateLight() {
    dom.vLAng.innerText = dom.lAng.value;
    const angle = dom.lAng.value * (Math.PI / 180);
    light.position.set(Math.cos(angle) * 20, 15, Math.sin(angle) * 20);
    light.intensity = parseFloat(dom.lInt.value);
}

// ===== TONALIDADE =====
function applyFilters() {
    const bri = dom.fBri.value, sat = dom.fSat.value, con = dom.fCon.value, temp = dom.fTemp.value, hueVal = dom.fHue.value;
    const tempHue = temp > 0 ? `hue-rotate(${-temp/2}deg)` : `hue-rotate(${-temp}deg)`;
    const sepia = temp > 0 ? `sepia(${temp}%)` : `brightness(${100 + Math.abs(temp)}%)`;
    
    canvas.style.filter = `brightness(${bri}%) saturate(${sat}%) contrast(${con}%) hue-rotate(${hueVal}deg) ${sepia} ${tempHue}`;
}

// ===== ROTAÇÃO E POSES =====
function updateSlidersFromPart() {
    const part = player.skin[dom.part.value];
    if (part) {
        dom.rotX.value = part.rotation.x; dom.rotY.value = part.rotation.y; dom.rotZ.value = part.rotation.z;
    }
}

function applyRotation() {
    const part = player.skin[dom.part.value];
    if (part) part.rotation.set(parseFloat(dom.rotX.value), parseFloat(dom.rotY.value), parseFloat(dom.rotZ.value));
}

function setPose(type) {
    resetPose();
    if (type === 'tpose') {
        player.skin.leftArm.rotation.set(0, 0, 1.5); player.skin.rightArm.rotation.set(0, 0, -1.5);
    } else if (type === 'idle') {
        player.skin.leftArm.rotation.set(0, 0, 0.1); player.skin.rightArm.rotation.set(0, 0, -0.1);
    } else if (type === 'action') {
        player.skin.rightArm.rotation.set(-1.5, 0.3, 0); player.skin.leftArm.rotation.set(0.5, 0, 0);
    } else if (type === 'sit') {
        player.skin.leftLeg.rotation.set(-1.5, -0.1, 0); player.skin.rightLeg.rotation.set(-1.5, 0.1, 0); player.position.y = -10; 
    } else if (type === 'jump') {
        player.skin.leftArm.rotation.set(0, 0, 2.5); player.skin.rightArm.rotation.set(0, 0, -2.5);
        player.skin.leftLeg.rotation.set(-0.5, 0, 0.2); player.skin.rightLeg.rotation.set(0.5, 0, -0.2); player.position.y = 8;
    } else if (type === 'run') {
        player.skin.leftArm.rotation.set(0.8, 0, 0); 
         player.skin.rightArm.rotation.set(-0.8, 0, 0);

      player.skin.leftLeg.rotation.set(-0.8, 0, 0); 
         player.skin.rightLeg.rotation.set(0.8, 0, 0); 
        
         player.position.y = 0; 
}
    
    updateSlidersFromPart();
}

// ===== EVENTOS =====
[dom.rotX, dom.rotY, dom.rotZ].forEach(el => el.oninput = applyRotation);
dom.part.onchange = updateSlidersFromPart;
[dom.lInt, dom.lAng, dom.fBri, dom.fSat, dom.fCon, dom.fTemp, dom.fHue].forEach(el => el.oninput = () => {
    updateLight(); applyFilters();
});

dom.skin.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        currentSkinURL = URL.createObjectURL(file);
        viewer.loadSkin(currentSkinURL);
    }
};

// DOWNLOAD RENDER COM FILTROS
document.getElementById("downloadBtn").onclick = () => {
    viewer.render(); // Garante o último frame 3D

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const ctx = tempCanvas.getContext("2d");

    const bri = dom.fBri.value, sat = dom.fSat.value, con = dom.fCon.value, temp = dom.fTemp.value, hueVal = dom.fHue.value;
    const tempHue = temp > 0 ? `hue-rotate(${-temp/2}deg)` : `hue-rotate(${-temp}deg)`;
    const sepia = temp > 0 ? `sepia(${temp}%)` : `brightness(${100 + Math.abs(temp)}%)`;
    
    ctx.filter = `brightness(${bri}%) saturate(${sat}%) contrast(${con}%) hue-rotate(${hueVal}deg) ${sepia} ${tempHue}`;
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement("a");
    link.download = "mcverse-render.png";
    link.href = tempCanvas.toDataURL("image/png");
    link.click();
};

document.getElementById("download2DBtn").onclick = () => {
    const link = document.createElement("a");
    link.download = "skin-texture.png";
    link.href = currentSkinURL;
    link.click();
};

// Inicia com as atualizações padrão
updateLight();
updateVisibility();