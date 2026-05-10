const STORAGE_PROJECTS = 'annotation_projects';
const STORAGE_IMAGES_PREFIX = 'project_images_';
const STORAGE_ANNOTATIONS_PREFIX = 'annotations_';

let projects = [];
let currentProjectId = null;
let currentImageForAnnotation = null;
let currentBBoxes = [];

let canvas = null, ctx = null;
let imgElement = null;
let isDrawing = false;
let startX = 0, startY = 0;
let imageNaturalWidth = 0, imageNaturalHeight = 0;
let currentImageRect = null;

const projectsListDiv = document.getElementById('projectsList');
const projectPanel = document.getElementById('projectPanel');
const currentProjectTitle = document.getElementById('currentProjectTitle');
const imagesGrid = document.getElementById('imagesGrid');
const projectNameInput = document.getElementById('projectNameInput');
const createProjectBtn = document.getElementById('createProjectBtn');
const backToProjectsBtn = document.getElementById('backToProjectsBtn');
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const annotatorModal = document.getElementById('annotatorModal');
const annotationCanvas = document.getElementById('annotationCanvas');
const bboxInfoDiv = document.getElementById('bboxInfo');

function loadProjects() {
    const stored = localStorage.getItem(STORAGE_PROJECTS);
    if (stored) projects = JSON.parse(stored);
    else projects = [];
    renderProjects();
}

function saveProjects() {
    localStorage.setItem(STORAGE_PROJECTS, JSON.stringify(projects));
}

function getProjectImages(projectId) {
    const key = STORAGE_IMAGES_PREFIX + projectId;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
}

function saveProjectImages(projectId, images) {
    const key = STORAGE_IMAGES_PREFIX + projectId;
    localStorage.setItem(key, JSON.stringify(images));
}

function addImageToProject(projectId, file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const images = getProjectImages(projectId);
            const newId = Date.now() + '-' + Math.random() + '-' + file.name;
            images.push({
                id: newId,
                name: file.name,
                dataUrl: e.target.result
            });
            saveProjectImages(projectId, images);
            resolve(true);
        };
        reader.onerror = () => {
            console.error('Ошибка чтения файла');
            resolve(false);
        };
        reader.readAsDataURL(file);
    });
}

function deleteImageFromProject(projectId, imageId) {
    let images = getProjectImages(projectId);
    images = images.filter(img => img.id !== imageId);
    saveProjectImages(projectId, images);
    localStorage.removeItem(STORAGE_ANNOTATIONS_PREFIX + imageId);
}

function loadAnnotationsForImage(imageId) {
    const key = STORAGE_ANNOTATIONS_PREFIX + imageId;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
}

function saveAnnotationsForImage(imageId, annotations) {
    const key = STORAGE_ANNOTATIONS_PREFIX + imageId;
    localStorage.setItem(key, JSON.stringify(annotations));
}

function addBBox(imageId, bbox, className) {
    let anns = loadAnnotationsForImage(imageId);
    const newBox = {
        id: Date.now() + '-' + Math.random(),
        x: bbox.x,
        y: bbox.y,
        w: bbox.w,
        h: bbox.h,
        class: className || 'object'
    };
    anns.push(newBox);
    saveAnnotationsForImage(imageId, anns);
    return newBox;
}

function deleteBBox(imageId, bboxId) {
    let anns = loadAnnotationsForImage(imageId);
    anns = anns.filter(b => b.id !== bboxId);
    saveAnnotationsForImage(imageId, anns);
}

function updateBBoxClass(imageId, bboxId, newClass) {
    let anns = loadAnnotationsForImage(imageId);
    const idx = anns.findIndex(b => b.id === bboxId);
    if (idx !== -1) {
        anns[idx].class = newClass;
        saveAnnotationsForImage(imageId, anns);
    }
}

function renderProjects() {
    if (!projectsListDiv) return;
    projectsListDiv.innerHTML = '';
    projects.forEach(proj => {
        const card = document.createElement('div');
        card.className = 'project-card';
        card.innerHTML = `
            <span class="project-name">${escapeHtml(proj.name)}</span>
            <button class="delete-project" data-id="${proj.id}">🗑️</button>
        `;
        card.querySelector('.project-name').addEventListener('click', () => openProject(proj.id));
        card.querySelector('.delete-project').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteProject(proj.id);
        });
        projectsListDiv.appendChild(card);
    });
}

function deleteProject(projectId) {
    projects = projects.filter(p => p.id !== projectId);
    saveProjects();
    localStorage.removeItem(STORAGE_IMAGES_PREFIX + projectId);
    const images = getProjectImages(projectId);
    images.forEach(img => localStorage.removeItem(STORAGE_ANNOTATIONS_PREFIX + img.id));
    if (currentProjectId === projectId) closeProjectPanel();
    renderProjects();
}

function openProject(projectId) {
    currentProjectId = projectId;
    const proj = projects.find(p => p.id === projectId);
    if (proj) currentProjectTitle.innerText = proj.name;
    renderImages();
    projectPanel.classList.remove('hidden');
    document.querySelector('.projects-section').style.display = 'none';
}

function closeProjectPanel() {
    projectPanel.classList.add('hidden');
    document.querySelector('.projects-section').style.display = 'block';
    currentProjectId = null;
}

function renderImages() {
    if (!currentProjectId) return;
    const images = getProjectImages(currentProjectId);
    imagesGrid.innerHTML = '';

    if (images.length === 0) {
        imagesGrid.innerHTML = '<div style="text-align:center; padding:40px; color:#999;">Нет изображений. Загрузите первое!</div>';
        return;
    }

    images.forEach(img => {
        const card = document.createElement('div');
        card.className = 'image-card';
        card.innerHTML = `
            <img src="${img.dataUrl}" alt="${img.name}" data-id="${img.id}">
            <button class="delete-image" data-id="${img.id}">✖</button>
        `;
        card.querySelector('img').addEventListener('click', () => openAnnotator(currentProjectId, img.id, img.dataUrl));
        card.querySelector('.delete-image').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteImageFromProject(currentProjectId, img.id);
            renderImages();
        });
        imagesGrid.appendChild(card);
    });
}

function openAnnotator(projectId, imageId, imageSrc) {
    currentImageForAnnotation = { projectId, imageId, src: imageSrc };
    currentBBoxes = loadAnnotationsForImage(imageId);
    annotatorModal.classList.remove('hidden');
    setupCanvas(imageSrc);
}

function setupCanvas(imageSrc) {
    canvas = annotationCanvas;
    ctx = canvas.getContext('2d');
    imgElement = new Image();
    imgElement.onload = () => {
        imageNaturalWidth = imgElement.width;
        imageNaturalHeight = imgElement.height;
        const maxWidth = Math.min(window.innerWidth * 0.8, imageNaturalWidth);
        const maxHeight = window.innerHeight * 0.6;
        let drawWidth = imageNaturalWidth, drawHeight = imageNaturalHeight;
        if (drawWidth > maxWidth) {
            drawWidth = maxWidth;
            drawHeight = (imageNaturalHeight * maxWidth) / imageNaturalWidth;
        }
        if (drawHeight > maxHeight) {
            drawHeight = maxHeight;
            drawWidth = (imageNaturalWidth * maxHeight) / imageNaturalHeight;
        }
        canvas.width = drawWidth;
        canvas.height = drawHeight;
        ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
        currentImageRect = { x: 0, y: 0, w: canvas.width, h: canvas.height };
        drawAllBBoxes();
        showBBoxInfo();
    };
    imgElement.src = imageSrc;
}

function drawAllBBoxes() {
    if (!ctx || !canvas || !currentImageRect || !imgElement) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
    const scaleX = canvas.width / imageNaturalWidth;
    const scaleY = canvas.height / imageNaturalHeight;
    currentBBoxes.forEach(box => {
        const x = box.x * scaleX;
        const y = box.y * scaleY;
        const w = box.w * scaleX;
        const h = box.h * scaleY;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#ef4444';
        ctx.font = '12px sans-serif';
        ctx.fillText(`${box.class}`, x, y - 2);
    });
}

function getNaturalCoordsFromCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleXCanvas = canvas.width / rect.width;
    const scaleYCanvas = canvas.height / rect.height;
    const canvasX = (clientX - rect.left) * scaleXCanvas;
    const canvasY = (clientY - rect.top) * scaleYCanvas;
    if (canvasX < 0 || canvasY < 0 || canvasX > canvas.width || canvasY > canvas.height) return null;
    const naturalX = canvasX * (imageNaturalWidth / canvas.width);
    const naturalY = canvasY * (imageNaturalHeight / canvas.height);
    return { x: naturalX, y: naturalY };
}

function startDrawing(e) {
    e.preventDefault();
    const coords = getNaturalCoordsFromCanvas(e.clientX, e.clientY);
    if (!coords) return;
    isDrawing = true;
    startX = coords.x;
    startY = coords.y;
}

function draw(e) {
    if (!isDrawing) return;
    const coords = getNaturalCoordsFromCanvas(e.clientX, e.clientY);
    if (!coords) return;
    drawAllBBoxes();
    const scaleX = canvas.width / imageNaturalWidth;
    const scaleY = canvas.height / imageNaturalHeight;
    const sx = startX * scaleX;
    const sy = startY * scaleY;
    const ex = coords.x * scaleX;
    const ey = coords.y * scaleY;
    ctx.strokeStyle = '#3b82f6';
    ctx.setLineDash([6, 8]);
    ctx.strokeRect(sx, sy, ex - sx, ey - sy);
    ctx.setLineDash([]);
}

function stopDrawing(e) {
    if (!isDrawing) return;
    isDrawing = false;
    const coords = getNaturalCoordsFromCanvas(e.clientX, e.clientY);
    if (!coords) return;
    const endX = coords.x, endY = coords.y;
    const width = Math.abs(endX - startX);
    const height = Math.abs(endY - startY);
    if (width > 5 && height > 5) {
        const bbox = {
            x: Math.min(startX, endX),
            y: Math.min(startY, endY),
            w: width,
            h: height
        };
        const className = prompt("Введите класс объекта:", "object");
        if (className) {
            addBBox(currentImageForAnnotation.imageId, bbox, className);
            currentBBoxes = loadAnnotationsForImage(currentImageForAnnotation.imageId);
            drawAllBBoxes();
            showBBoxInfo();
        } else {
            drawAllBBoxes();
        }
    } else {
        drawAllBBoxes();
    }
}

function showBBoxInfo() {
    if (!currentBBoxes.length) {
        bboxInfoDiv.innerHTML = '<strong>Аннотации:</strong><br>Нет аннотаций. Нарисуйте прямоугольник на изображении.';
        return;
    }
    let html = '<strong>Список аннотаций:</strong><ul style="margin-top:8px;">';
    currentBBoxes.forEach(b => {
        html += `<li style="margin-bottom:8px;">
            <strong>${escapeHtml(b.class)}</strong> | 
            x:${Math.round(b.x)} y:${Math.round(b.y)} w:${Math.round(b.w)} h:${Math.round(b.h)}
            <button class="del-bbox" data-id="${b.id}" style="margin-left:8px; background:#ef4444; color:white; border:none; border-radius:6px; padding:2px 8px; cursor:pointer;">Удалить</button>
            <button class="edit-bbox" data-id="${b.id}" style="margin-left:4px; background:#3b82f6; color:white; border:none; border-radius:6px; padding:2px 8px; cursor:pointer;">Изменить класс</button>
        </li>`;
    });
    html += '</ul>';
    bboxInfoDiv.innerHTML = html;

    document.querySelectorAll('.del-bbox').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            deleteBBox(currentImageForAnnotation.imageId, id);
            currentBBoxes = loadAnnotationsForImage(currentImageForAnnotation.imageId);
            drawAllBBoxes();
            showBBoxInfo();
        });
    });

    document.querySelectorAll('.edit-bbox').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const newClass = prompt('Введите новый класс:');
            if (newClass && newClass.trim()) {
                updateBBoxClass(currentImageForAnnotation.imageId, id, newClass.trim());
                currentBBoxes = loadAnnotationsForImage(currentImageForAnnotation.imageId);
                drawAllBBoxes();
                showBBoxInfo();
            }
        });
    });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

createProjectBtn.addEventListener('click', () => {
    const name = projectNameInput.value.trim();
    if (!name) return alert('Введите название проекта');
    const newId = Date.now() + '-' + Math.random();
    projects.push({ id: newId, name });
    saveProjects();
    renderProjects();
    projectNameInput.value = '';
});

uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));

uploadArea.addEventListener('drop', async (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) {
        alert('Пожалуйста, перетащите изображения');
        return;
    }
    for (let file of files) {
        await addImageToProject(currentProjectId, file);
    }
    renderImages();
});

fileInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    for (let file of files) {
        if (file.type.startsWith('image/')) {
            await addImageToProject(currentProjectId, file);
        } else {
            alert(`Файл ${file.name} не является изображением`);
        }
    }
    renderImages();
    fileInput.value = '';
});

backToProjectsBtn.addEventListener('click', closeProjectPanel);

document.querySelector('.close-modal').addEventListener('click', () => {
    annotatorModal.classList.add('hidden');
    currentImageForAnnotation = null;
});

annotationCanvas.addEventListener('mousedown', startDrawing);
annotationCanvas.addEventListener('mousemove', draw);
annotationCanvas.addEventListener('mouseup', stopDrawing);
annotationCanvas.addEventListener('mouseleave', () => {
    if (isDrawing) isDrawing = false;
    drawAllBBoxes();
});

loadProjects();