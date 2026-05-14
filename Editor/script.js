const canvas = document.getElementById("viewer");
const DEFAULT_SKIN = "https://minotar.net/skin/Steve";
let currentSkinURL = DEFAULT_SKIN;
let pendingFile    = null;   

// ───── VIEWER ─────────────────────────────────────────
const viewer = new skinview3d.SkinViewer({
    canvas,
    width: 600,
    height: 600,
    skin: DEFAULT_SKIN,
    preserveDrawingBuffer: true   
});

window.viewer = viewer;

viewer.animation            = null;   
viewer.controls.enableRotate  = true;
viewer.controls.enableZoom    = true;
viewer.controls.enableDamping = true;
viewer.controls.dampingFactor = 0.1;

const ambient = new THREE.AmbientLight(0xffffff, 0.3);
const light   = new THREE.DirectionalLight(0xffffff, 1);
viewer.scene.add(ambient);
viewer.scene.add(light);

// ───── ATALHO PARA PARTES DO PERSONAGEM ───────────────
function skin() { return viewer.playerObject.skin; }

// ───── DOM ─────
const dom = {
    rotX:  document.getElementById("rotX"),
    rotY:  document.getElementById("rotY"),
    rotZ:  document.getElementById("rotZ"),
    part:  document.getElementById("partSelect"),
    skinI: document.getElementById("skinInput"),
    lInt:  document.getElementById("lightIntensity"),
    lAng:  document.getElementById("lightAngle"),
    fBri:  document.getElementById("filterBri"),
    fSat:  document.getElementById("filterSat"),
    fCon:  document.getElementById("filterCon"),
    fTemp: document.getElementById("filterTemp"),
    fHue:  document.getElementById("filterHue"),
    vLAng: document.getElementById("valLightAngle")
};

// ───── RESIZE DO VIEWER ───────────────────────────────
function resizeViewer() {
    const area = document.getElementById("viewerArea");
    if (!area) return;
    const size = Math.min(area.clientWidth, area.clientHeight, 600);
    viewer.setSize(size, size);
}
window.addEventListener("resize", resizeViewer, { passive: true });
window.addEventListener("load",   resizeViewer);

// ───── CÂMERA ─────────────────────────────────────────
function rotateCamera(deg) {
    const rad    = deg * (Math.PI / 180);
    const radius = 60;
    viewer.controls.object.position.set(
        Math.sin(rad) * radius, 0, Math.cos(rad) * radius
    );
    viewer.controls.target.set(0, 0, 0);
    viewer.controls.update();
}

function resetCamera() {
    viewer.controls.object.position.set(0, 0, 60);
    viewer.controls.target.set(0, 0, 0);
    viewer.controls.update();
}

// ───── VISIBILIDADE ───────────────────────────────────
function updateVisibility() {
    skin().head.visible     = document.getElementById("visHead").checked;
    skin().body.visible     = document.getElementById("visBody").checked;
    skin().leftArm.visible  = document.getElementById("visLeftArm").checked;
    skin().rightArm.visible = document.getElementById("visRightArm").checked;
    skin().leftLeg.visible  = document.getElementById("visLeftLeg").checked;
    skin().rightLeg.visible = document.getElementById("visRightLeg").checked;
}

function resetVisibility() {
    ["visHead","visBody","visLeftArm","visRightArm","visLeftLeg","visRightLeg"]
        .forEach(id => { document.getElementById(id).checked = true; });
    updateVisibility();
}

// ───── RESETS ─────────────────────────────────────────
function resetSkin() {
    currentSkinURL = DEFAULT_SKIN;
    viewer.loadSkin(DEFAULT_SKIN);
    dom.skinI.value = "";
}

function resetPose() {
    viewer.animation = null;
    const parts = ['head','body','leftArm','rightArm','leftLeg','rightLeg'];
    parts.forEach(p => skin()[p].rotation.set(0, 0, 0));
    viewer.playerObject.position.y = 0;
    updateSlidersFromPart();
}

function resetRotation() {
    const part = skin()[dom.part.value];
    if (part) part.rotation.set(0, 0, 0);
    updateSlidersFromPart();
}

function resetLighting() {
    dom.lInt.value = 1;
    dom.lAng.value = 45;
    updateLight();
}

function resetFilters() {
    dom.fBri.value  = 100;
    dom.fSat.value  = 100;
    dom.fCon.value  = 100;
    dom.fTemp.value = 0;
    dom.fHue.value  = 0;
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

// ───── ILUMINAÇÃO ─────────────────────────────────────
function updateLight() {
    dom.vLAng.innerText = dom.lAng.value;
    const angle = parseFloat(dom.lAng.value) * (Math.PI / 180);
    light.position.set(Math.cos(angle) * 20, 15, Math.sin(angle) * 20);
    light.intensity = parseFloat(dom.lInt.value);
}

// ───── TONALIDADE ─────────────────────────────────────
function buildFilterString() {
    const bri    = parseFloat(dom.fBri.value);
    const sat    = parseFloat(dom.fSat.value);
    const con    = parseFloat(dom.fCon.value);
    const hue    = parseFloat(dom.fHue.value);
    const temp   = parseFloat(dom.fTemp.value);

    let tempFilter = "";
    if (temp > 0) {
        const warmSepia = (temp * 0.6).toFixed(1);
        const warmHue   = (-temp * 0.25).toFixed(1);
        tempFilter = `sepia(${warmSepia}%) hue-rotate(${warmHue}deg)`;
    } else if (temp < 0) {
        const coolHue = (Math.abs(temp) * 1.2).toFixed(1);
        tempFilter = `hue-rotate(${coolHue}deg)`;
    }

    return `brightness(${bri}%) saturate(${sat}%) contrast(${con}%) hue-rotate(${hue}deg) ${tempFilter}`.trim();
}

function applyFilters() {
    canvas.style.filter = buildFilterString();
}

// ───── ROTAÇÃO DE PARTES ──────────────────────────────
function updateSlidersFromPart() {
    const part = skin()[dom.part.value];
    if (!part) return;
    dom.rotX.value = part.rotation.x.toFixed(2);
    dom.rotY.value = part.rotation.y.toFixed(2);
    dom.rotZ.value = part.rotation.z.toFixed(2);
}

function applyRotation() {
    const part = skin()[dom.part.value];
    if (part) {
        part.rotation.x = parseFloat(dom.rotX.value);
        part.rotation.y = parseFloat(dom.rotY.value);
        part.rotation.z = parseFloat(dom.rotZ.value);
    }
}

// ───── POSES ──────────────────────────────────────────
function setPose(type) {
    viewer.animation = null;

    const parts = ['head','body','leftArm','rightArm','leftLeg','rightLeg'];
    parts.forEach(p => {
        skin()[p].rotation.x = 0;
        skin()[p].rotation.y = 0;
        skin()[p].rotation.z = 0;
    });
    viewer.playerObject.position.y = 0;

    switch (type) {
        case 'tpose':
            skin().leftArm.rotation.z  =  1.5;
            skin().rightArm.rotation.z = -1.5;
            break;

        case 'idle':
            skin().leftArm.rotation.z  =  0.15;
            skin().rightArm.rotation.z = -0.15;
            break;

        case 'action':
            skin().rightArm.rotation.x = -1.5;
            skin().rightArm.rotation.y =  0.3;
            skin().leftArm.rotation.x  =  0.5;
            break;

        case 'sit':
            skin().leftLeg.rotation.x       = -1.5;
            skin().leftLeg.rotation.y       = -0.1;
            skin().rightLeg.rotation.x      = -1.5;
            skin().rightLeg.rotation.y      =  0.1;
            viewer.playerObject.position.y  = -10;
            break;

        case 'jump':
            skin().leftArm.rotation.z       =  2.5;
            skin().rightArm.rotation.z      = -2.5;
            skin().leftLeg.rotation.x       = -0.5;
            skin().leftLeg.rotation.z       =  0.2;
            skin().rightLeg.rotation.x      =  0.5;
            skin().rightLeg.rotation.z      = -0.2;
            viewer.playerObject.position.y  =  8;
            break;

        case 'run':
            skin().leftArm.rotation.x  =  0.8;
            skin().rightArm.rotation.x = -0.8;
            skin().leftLeg.rotation.x  = -0.8;
            skin().rightLeg.rotation.x =  0.8;
            break;
    }

    updateSlidersFromPart();
}

// ───── EVENTOS DOS CONTROLES ──────────────────────────
[dom.rotX, dom.rotY, dom.rotZ].forEach(el => el.addEventListener("input", applyRotation));
dom.part.addEventListener("change", updateSlidersFromPart);
[dom.lInt, dom.lAng].forEach(el => el.addEventListener("input", updateLight));
[dom.fBri, dom.fSat, dom.fCon, dom.fTemp, dom.fHue]
    .forEach(el => el.addEventListener("input", applyFilters));

// ───── CARREGAR SKIN ──────────────────────────────────
function loadSkinBlob(blob) {
    if (!blob) return;

    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = function () {
        const validW = this.width  === 64  || this.width  === 128;
        const validH = this.height === 64  || this.height === 128 || this.height === 32;
        if (validW && validH) {
            currentSkinURL = url;
            viewer.loadSkin(url);
        } else {
            URL.revokeObjectURL(url);
            alert(`Tamanho inválido: ${this.width}×${this.height}px.\nUse skins 64×64 ou 128×128.`);
        }
    };
    img.onerror = () => {
        URL.revokeObjectURL(url);
        alert("Não foi possível ler a imagem. Certifique-se de que é um PNG válido.");
    };
    img.src = url;
}

document.addEventListener("paste", (e) => {
    const item = Array.from(e.clipboardData?.items || []).find(i => i.type.startsWith("image/"));
    if (item) loadSkinBlob(item.getAsFile());
});

// ───── MODAL DE UPLOAD ────────────────────────────────
const modal       = document.getElementById("uploadModal");
const dropZone    = document.getElementById("dropZone");
const browseBtn   = document.getElementById("browseBtn");
const sendBtn     = document.getElementById("sendBtn");
const filePreview = document.getElementById("filePreview");
const previewImg  = document.getElementById("previewImg");
const previewName = document.getElementById("previewName");

function openModal()  { modal.classList.add("open");    pendingFile = null; resetModalState(); }
function closeModal() { modal.classList.remove("open"); }

function resetModalState() {
    sendBtn.disabled       = true;
    filePreview.style.display = "none";
    previewImg.src         = "";
    previewName.textContent = "";
    pendingFile            = null;
    dom.skinI.value        = "";
}

function setModalFile(file) {
    if (!file || !file.type.includes("png")) {
        alert("Use um arquivo PNG de skin do Minecraft.");
        return;
    }
    if (file.size > 1 * 1024 * 1024) {
        alert("Arquivo muito grande. Máximo: 1MB.");
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = function () {
            const validW = this.width  === 64  || this.width  === 128;
            const validH = this.height === 64  || this.height === 128 || this.height === 32;
            if (!validW || !validH) {
                alert(`Tamanho inválido: ${this.width}×${this.height}px.\nUse skins 64×64 ou 128×128.`);
                return;
            }
            pendingFile               = file;
            previewImg.src            = e.target.result;
            previewName.textContent   = file.name;
            filePreview.style.display = "flex";
            sendBtn.disabled          = false;
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

document.getElementById("openUploadBtn").addEventListener("click", openModal);

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelUpload").addEventListener("click", closeModal);

modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

document.getElementById("removeFile").addEventListener("click", resetModalState);

browseBtn.addEventListener("click", () => dom.skinI.click());

dom.skinI.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) setModalFile(file);
});

dropZone.addEventListener("click", () => dom.skinI.click());

dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file) setModalFile(file);
});

sendBtn.addEventListener("click", () => {
    if (pendingFile) {
        loadSkinBlob(pendingFile);
        closeModal();
    }
});

// ───── DRAWER MOBILE ──────────────────────────────────
const menuToggle = document.getElementById("menuToggle");
const panel      = document.getElementById("panel");
const overlay    = document.getElementById("overlay");

function closePanelMobile() {
    panel.classList.remove("open");
    overlay.classList.remove("active");
    setTimeout(resizeViewer, 290); 
}

menuToggle.addEventListener("click", () => {
    const opening = !panel.classList.contains("open");
    panel.classList.toggle("open", opening);
    overlay.classList.toggle("active", opening);
    if (!opening) setTimeout(resizeViewer, 290);
});

overlay.addEventListener("click", closePanelMobile);

// ───── DOWNLOAD RENDER ────────
document.getElementById("downloadBtn").addEventListener("click", () => {
    viewer.render();

    const tmp = document.createElement("canvas");
    tmp.width  = canvas.width;
    tmp.height = canvas.height;
    const ctx  = tmp.getContext("2d");

    ctx.filter = buildFilterString();
    ctx.drawImage(canvas, 0, 0);

    const link      = document.createElement("a");
    link.download   = "mcverse-render.png";
    link.href       = tmp.toDataURL("image/png");
    link.click();
});

// ───── DOWNLOAD TEXTURA 2D ────────────────────────────
document.getElementById("download2DBtn").addEventListener("click", () => {
    if (currentSkinURL.startsWith("http")) {
        window.open(currentSkinURL, "_blank");
    } else {
        const link    = document.createElement("a");
        link.download = "skin-texture.png";
        link.href     = currentSkinURL;
        link.click();
    }
});

// ───── INIT ───────────────────────────────────────────
updateLight();
updateVisibility();
resizeViewer();