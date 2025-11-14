// 1. CONFIGURAÇÕES E ESTADO GLOBAL
const BASE_KEYS = {
    PROFILE: 'desconecte_se_profile',
    POSTS: 'desconecte_se_posts',
    METAS: 'desconecte_se_metas',
    CURRENT_USER_EMAIL_KEY: 'current_user_email'
};

const CHART_CONFIG = {
    TOTAL_HOURS_DAY: 24,
    DEFAULT_OFFLINE_GOAL: 2,
    HOURS_PER_ACTIVITY: 1
};

let currentUserEmail = '';
let currentProfilePhotoBase64 = '';
let currentPostImageBase64 = '';
let currentPosts = [];
let elements = {};

// 2. FUNÇÕES DE UTILIDADE

function loadFromStorage(baseKey, defaultValue) {
    const key = `${baseKey}_${currentUserEmail}`;
    const data = localStorage.getItem(key);
    try {
        return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
        console.error(`Erro ao parsear dados de ${key}:`, e);
        return defaultValue;
    }
}

function saveToStorage(baseKey, data) {
    const key = `${baseKey}_${currentUserEmail}`;
    localStorage.setItem(key, JSON.stringify(data));
}

function fileToBase64(file) {
    if (file.size > 1024 * 1024 * 1) {
        alert("A imagem é muito grande. Por favor, selecione uma menor (máx. 1MB).");
        return Promise.reject(new Error("File too large"));
    }
    
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}


// 3. AUTENTICAÇÃO

function checkAuthentication() {
    currentUserEmail = localStorage.getItem(BASE_KEYS.CURRENT_USER_EMAIL_KEY);

    if (!currentUserEmail) {
        window.location.href = 'index.html';
        return false;
    }
    
    return true;
}


// 4. GERENCIAMENTO DE PERFIL

function getUserAvatarHTML(userEmail, userName, size = '10') {
    const savedPhoto = localStorage.getItem(`profile_photo_${userEmail}`);
    
    if (savedPhoto) {
        return `<img src="${savedPhoto}" alt="Foto de perfil" class="w-${size} h-${size} rounded-full object-cover border-2 border-primary">`;
    } else {
        return `<div class="w-${size} h-${size} rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-gray-600">
            ${userName.substring(0, 2).toUpperCase()}
        </div>`;
    }
}

function loadProfile() {
    let displayName = 'Usuário';
    if (currentUserEmail) {
        const USERS_KEY = 'desconecte_se_users';
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        const currentUserData = users.find(user => user.email === currentUserEmail);

        if (currentUserData && currentUserData.name) {
            displayName = currentUserData.name;
        } else {
            displayName = currentUserEmail.split('@')[0].charAt(0).toUpperCase() +
                         currentUserEmail.split('@')[0].slice(1);
        }
    }

    const profile = loadFromStorage(BASE_KEYS.PROFILE, {
        name: displayName,
        email: currentUserEmail || 'usuario@email.com',
        photo: 'https://via.placeholder.com/40'
    });

    currentProfilePhotoBase64 = profile.photo;

    if (elements.headerName) elements.headerName.textContent = displayName;
    if (elements.headerProfileImg) elements.headerProfileImg.src = profile.photo;
    if (elements.profileImg) elements.profileImg.src = profile.photo;
    if (elements.profileNameInput) elements.profileNameInput.value = displayName;
    if (elements.profileEmailInput) elements.profileEmailInput.value = profile.email; 
}

function saveProfile(event) {
    event.preventDefault();

    const newProfile = {
        name: elements.profileNameInput.value.trim() || 'Usuário',
        email: currentUserEmail,
        photo: currentProfilePhotoBase64
    };

    saveToStorage(BASE_KEYS.PROFILE, newProfile);
    loadProfile();
    toggleModal(false);
}

function loadProfilePhotoOnStartup() {
    const currentUser = localStorage.getItem('current_user_email');
    if (currentUser) {
        const savedPhoto = localStorage.getItem(`profile_photo_${currentUser}`);
        const headerImg = document.getElementById('header-profile-img');
        
        if (savedPhoto && headerImg) {
            if (headerImg.tagName === 'DIV') {
                const newImg = document.createElement('img');
                newImg.id = 'header-profile-img';
                newImg.className = 'w-10 h-10 rounded-full object-cover border-2 border-primary';
                newImg.src = savedPhoto;
                newImg.alt = 'Foto de perfil';
                headerImg.parentNode.replaceChild(newImg, headerImg);
            } else {
                headerImg.src = savedPhoto;
                if (!headerImg.classList.contains('object-cover')) {
                    headerImg.classList.add('object-cover');
                }
            }
        }
    }
}

async function handleProfilePhotoChange(event) {
    const file = event.target.files[0];
    if (file) {
        try {
            const base64String = await fileToBase64(file);
            currentProfilePhotoBase64 = base64String;
            if (elements.profileImg) elements.profileImg.src = base64String;
        } catch (error) {
            console.error('Erro ao converter foto para Base64:', error);
            if (elements.profilePhotoInput) elements.profilePhotoInput.value = '';
        }
    }
}

function toggleModal(show) {
    if (elements.profileModal) elements.profileModal.classList.toggle('hidden', !show);
}

function setupProfileEventListeners() {
    if (elements.profileBtn) elements.profileBtn.addEventListener('click', () => showPage('perfil'));
    document.querySelectorAll('#nav-perfil').forEach(btn => {
        btn.addEventListener('click', () => showPage('perfil'));
    });
    if (elements.closeModalBtn) elements.closeModalBtn.addEventListener('click', () => toggleModal(false));
    if (elements.profileForm) elements.profileForm.addEventListener('submit', saveProfile);
    if (elements.editPhotoBtn && elements.profilePhotoInput) {
         elements.editPhotoBtn.addEventListener('click', () => elements.profilePhotoInput.click());
    }
    if (elements.profilePhotoInput) elements.profilePhotoInput.addEventListener('change', handleProfilePhotoChange);
    if (elements.logoutBtn) {
        elements.logoutBtn.addEventListener('click', () => {
            localStorage.removeItem(BASE_KEYS.CURRENT_USER_EMAIL_KEY);
            window.location.href = 'index.html';
        });
    }
}


// 5. GERENCIAMENTO DE POSTS

function createPostHTML(post) {
    const categoryUpper = post.category.toUpperCase();
    const categoryClass = post.category === 'esporte' ? 'bg-green-100 text-green-800' :
                          post.category === 'leitura' ? 'bg-blue-100 text-blue-800' :
                          post.category === 'natureza' ? 'bg-lime-100 text-lime-800' :
                          post.category === 'arte' ? 'bg-purple-100 text-purple-800' :
                          post.category === 'social' ? 'bg-yellow-100 text-yellow-800' :
                          post.category === 'meditacao' ? 'bg-indigo-100 text-indigo-800' :
                          'bg-gray-100 text-gray-800';
    
    const checkBtnClass = post.completed ? 'text-white bg-primary hover:bg-green-600' : 'text-primary bg-white hover:bg-green-100 border border-primary';

    const formattedDate = new Date(post.timestamp).toLocaleDateString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    return `
        <div class="post-item bg-gray-50 p-4 rounded-lg border border-gray-200">
            <div class="flex justify-between items-start mb-3">
                <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full ${categoryClass}">
                    ${categoryUpper}
                </span>
                
                <div class="flex gap-2">
                    <button 
                        class="toggle-complete-btn w-6 h-6 rounded-full flex items-center justify-center transition-all-smooth ${checkBtnClass}"
                        data-id="${post.id}"
                        title="${post.completed ? 'Desmarcar Meta' : 'Marcar como Meta Cumprida'}"
                    >
                        <i class="bi bi-check text-base"></i>
                    </button>
                    
                    <button 
                        class="delete-post-btn text-red-500 hover:text-red-700 transition-all-smooth text-lg"
                        data-id="${post.id}"
                        title="Excluir Atividade"
                    >
                        &times;
                    </button>
                </div>
            </div>
            ${post.image ? `<img src="${post.image}" alt="Atividade" class="w-full h-48 object-cover rounded-lg mb-3" />` : ''}
            <p class="text-sm text-secondary-foreground mb-1">${post.text}</p>
            <p class="text-xs text-secondary mt-2">Publicado em: ${formattedDate}</p>
        </div>
    `;
}

function renderPosts() {
    if (!elements.postsContainer) return;

    currentPosts = loadFromStorage(BASE_KEYS.POSTS, []);
    elements.postsContainer.innerHTML = '';
    
    const totalCount = currentPosts.length;

    if (totalCount === 0) {
        if (elements.emptyPosts) elements.emptyPosts.classList.remove('hidden');
        updateHomeStats(); 
        updatePraiseMessage(0);
        return;
    }

    if (elements.emptyPosts) elements.emptyPosts.classList.add('hidden');
    
    const reversedPosts = [...currentPosts].reverse();
    
    reversedPosts.forEach((post) => {
        elements.postsContainer.innerHTML += createPostHTML(post);
    });

    document.querySelectorAll('.delete-post-btn').forEach(button => {
        button.addEventListener('click', deletePost);
    });
    document.querySelectorAll('.toggle-complete-btn').forEach(button => {
        button.addEventListener('click', toggleComplete);
    });

    updateHomeStats(); 
    updatePraiseMessage(totalCount);
}

function addPost(event) {
    event.preventDefault();
    
    const category = document.getElementById('post-category').value;
    const text = document.getElementById('post-text').value.trim();

    if (!category || !text) {
        alert('Por favor, selecione uma categoria e descreva sua atividade.');
        return;
    }

    const newPost = {
        id: Date.now(),
        category: category,
        text: text,
        image: currentPostImageBase64 || null,
        timestamp: new Date().toISOString(),
        completed: false
    };

    currentPosts.push(newPost);
    saveToStorage(BASE_KEYS.POSTS, currentPosts);
    renderPosts();

    if (elements.postForm) elements.postForm.reset();
    removePostImage();
}

function deletePost(event) {
    const postId = parseInt(event.currentTarget.dataset.id);
    
    if (confirm('Tem certeza que deseja excluir esta atividade?')) {
        currentPosts = currentPosts.filter(post => post.id !== postId);
        
        saveToStorage(BASE_KEYS.POSTS, currentPosts);
        renderPosts();
    }
}

function toggleComplete(event) {
    const postId = parseInt(event.currentTarget.dataset.id);
    
    const postIndex = currentPosts.findIndex(post => post.id === postId);

    if (postIndex !== -1) {
        currentPosts[postIndex].completed = !currentPosts[postIndex].completed;
        
        saveToStorage(BASE_KEYS.POSTS, currentPosts);
        renderPosts();
    }
}

async function handlePostImageChange(event) {
    const file = event.target.files[0];
    if (file) {
        try {
            const base64String = await fileToBase64(file);
            currentPostImageBase64 = base64String;
            if (elements.previewImg) elements.previewImg.src = base64String;
            if (elements.imagePreview) elements.imagePreview.classList.remove('hidden');
            if (elements.uploadBtn) elements.uploadBtn.textContent = `Foto selecionada: ${file.name}`;
        } catch (error) {
            if (elements.postImageInput) elements.postImageInput.value = '';
        }
    }
}

function removePostImage() {
    currentPostImageBase64 = '';
    if (elements.postImageInput) elements.postImageInput.value = '';
    if (elements.imagePreview) elements.imagePreview.classList.add('hidden');
    if (elements.previewImg) elements.previewImg.src = '';
    if (elements.uploadBtn) elements.uploadBtn.textContent = 'Clique para adicionar foto';
}

function setupPostEventListeners() {
    if (elements.postForm) elements.postForm.addEventListener('submit', addPost);
    if (elements.uploadBtn) elements.uploadBtn.addEventListener('click', () => elements.postImageInput.click());
    if (elements.postImageInput) elements.postImageInput.addEventListener('change', handlePostImageChange);
    if (elements.removeImageBtn) elements.removeImageBtn.addEventListener('click', removePostImage);
}


// 6. GERENCIAMENTO DE METAS

function loadMetas() {
    const metas = loadFromStorage(BASE_KEYS.METAS, {
        offlineHours: CHART_CONFIG.DEFAULT_OFFLINE_GOAL,
        freeTimes: ''
    });

    if (elements.horasOfflineInput) elements.horasOfflineInput.value = metas.offlineHours;
    if (elements.horariosLivresInput) elements.horariosLivresInput.value = metas.freeTimes;
    
    return metas;
}

function saveMetas(event) {
    event.preventDefault();
    
    const offlineHours = parseInt(elements.horasOfflineInput.value);
    const freeTimes = elements.horariosLivresInput.value.trim();

    if (isNaN(offlineHours) || offlineHours < 0 || offlineHours > 24) {
        alert('Por favor, insira um valor válido para as horas offline (0 a 24).');
        return;
    }

    const newMetas = {
        offlineHours: offlineHours,
        freeTimes: freeTimes
    };

    saveToStorage(BASE_KEYS.METAS, newMetas);
    alert('Metas salvas com sucesso!');
}

function setupMetasEventListeners() {
    if (elements.metasForm) elements.metasForm.addEventListener('submit', saveMetas);
}


// 7. ESTATÍSTICAS E PROGRESSO

function updatePraiseMessage(activityCount) {
    if (!elements.praiseMessage) return;

    let message = '';
    let bgColor = 'bg-gray-100';
    let textColor = 'text-gray-800';

    if (activityCount === 0) {
        message = 'Olá! Seu progresso ainda não foi medido. Publique sua primeira atividade!';
        bgColor = 'bg-yellow-100';
        textColor = 'text-yellow-800';
    } else if (activityCount <= 3) {
        message = 'Ótimo começo! Você já registrou suas primeiras atividades. Continue assim!';
        bgColor = 'bg-blue-100';
        textColor = 'text-blue-800';
    } else if (activityCount <= 10) {
        message = 'Fabuloso! Sua dedicação é inspiradora. Você está construindo uma rotina de desconexão sólida.';
        bgColor = 'bg-green-100';
        textColor = 'text-green-800';
    } else {
        message = 'Incrível! Você é um mestre da desconexão! Seu histórico mostra um compromisso exemplar.';
        bgColor = 'bg-primary'; 
        textColor = 'text-white';
    }

    elements.praiseMessage.className = `p-4 mb-6 rounded-lg border font-semibold ${bgColor} ${textColor}`;
    elements.praiseMessage.textContent = message;
}

function updateHomeStats() { 
    const completedCount = currentPosts.filter(post => post.completed).length;
    const totalCount = currentPosts.length;
    
    if (elements.completedCountHome) {
        elements.completedCountHome.textContent = completedCount;
    }
    if (elements.totalCountHome) {
        elements.totalCountHome.textContent = totalCount;
    }
}


// 8. PROGRESSO SEMANAL

function updateWeeklyProgress() {
    const progressData = JSON.parse(localStorage.getItem('weeklyProgress')) || {};

    Object.keys(elements.weeklyProgressBars || {}).forEach(day => {
        const bar = elements.weeklyProgressBars[day];
        if (!bar) return;

        const count = progressData[day] || 0;
        let percent = 0;

        if (count >= 2) percent = 100;
        else if (count === 1) percent = 50;

        bar.style.width = `${percent}%`;
    });
}

function registerDailyActivity(day) {
    const progressData = JSON.parse(localStorage.getItem('weeklyProgress')) || {};
    progressData[day] = Math.min((progressData[day] || 0) + 1, 2);
    localStorage.setItem('weeklyProgress', JSON.stringify(progressData));
    updateWeeklyProgress();
}

function resetWeeklyProgressIfNeeded() {
    const lastReset = localStorage.getItem('lastWeeklyReset');
    const now = new Date();
    const currentWeek = `${now.getFullYear()}-W${getWeekNumber(now)}`;

    if (lastReset !== currentWeek) {
        localStorage.setItem('weeklyProgress', JSON.stringify({}));
        localStorage.setItem('lastWeeklyReset', currentWeek);
    }
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

function setupWeeklyButtons() {
    if (!elements.weeklyButtons) return;

    Object.keys(elements.weeklyButtons).forEach(day => {
        const btn = elements.weeklyButtons[day];
        if (!btn) return;
        btn.addEventListener('click', () => registerDailyActivity(day));
    });
}


// 9. NAVEGAÇÃO ENTRE PÁGINAS

function showPage(pageId) {
    if (elements.allPages) {
        elements.allPages.forEach(page => {
            page.classList.add('hidden-page');
            page.style.display = 'none';
            page.style.visibility = '';
            page.style.opacity = '';
            page.style.position = '';
            page.style.zIndex = '';
            page.style.pointerEvents = '';
        });
    }

    const targetPageElement = document.getElementById(`${pageId}-page`);
    
    if (targetPageElement) {
        targetPageElement.classList.remove('hidden-page');
        targetPageElement.style.display = 'block';
        targetPageElement.style.visibility = '';
        targetPageElement.style.opacity = '';
        targetPageElement.style.position = '';
        targetPageElement.style.zIndex = '';
        targetPageElement.style.pointerEvents = '';
    }

    if (elements.sidebarLinks) {
        elements.sidebarLinks.forEach(link => {
            if (link.dataset.page === pageId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    if (pageId === 'perfil') {
        console.log('🎯 Página PERFIL selecionada! Disparando evento...');
        
        setTimeout(() => {
            const event = new CustomEvent('profileUpdated');
            window.dispatchEvent(event);
            console.log('✅ Evento profileUpdated disparado!');
        }, 100);
    }

    if (pageId === 'metas') {
        loadMetas();
        setTimeout(() => {
            const event = new CustomEvent('metasPageOpened');
            document.dispatchEvent(event);
        }, 100);
    }

    if (pageId === 'home') {
        console.log('🎯 Página inicial aberta!');
        setTimeout(() => {
            const event = new CustomEvent('homePageOpened');
            window.dispatchEvent(event);
        }, 100);
    }

    if (pageId === 'rotina') {
        renderPosts();
    }

    if (pageId === 'planejamento') {
        console.log('🎯 Página de planejamento aberta!');
        setTimeout(() => {
            const event = new CustomEvent('planejamentoPageOpened');
            document.dispatchEvent(event);
        }, 100);
    }
    
    const mainContent = document.querySelector('.main-content');
    if (mainContent) mainContent.scrollTop = 0;
}


function closeSidebar() {
    if (elements.sidebar) elements.sidebar.classList.remove('open');
    if (elements.sidebarOverlay) {
        elements.sidebarOverlay.classList.add('hidden');
        elements.sidebarOverlay.classList.remove('opacity-100');
        elements.sidebarOverlay.classList.add('opacity-0');
    }
}

function openSidebar() {
    if (elements.sidebar) elements.sidebar.classList.add('open');
    if (elements.sidebarOverlay) {
        elements.sidebarOverlay.classList.remove('hidden');
        setTimeout(() => { 
            elements.sidebarOverlay.classList.remove('opacity-0');
            elements.sidebarOverlay.classList.add('opacity-100');
       
                }, 10);
    }
}

function setupSidebarNavigation() {
    if (elements.menuToggleBtn) elements.menuToggleBtn.addEventListener('click', openSidebar);
    if (elements.closeSidebarBtn) elements.closeSidebarBtn.addEventListener('click', closeSidebar);
    if (elements.sidebarOverlay) elements.sidebarOverlay.addEventListener('click', closeSidebar);

    if (elements.sidebarLinks) {
        elements.sidebarLinks.forEach(link => {
            link.addEventListener('click', () => {
                const page = link.dataset.page;
                console.log('🔗 Link clicado para página:', page);
                const perfilPage = document.getElementById('perfil-page');
                if (page !== 'perfil' && perfilPage) {
                    console.log('  🔒 Forçando ocultação do perfil');
                    perfilPage.classList.add('hidden-page');
                    perfilPage.style.display = 'none';
                    perfilPage.style.visibility = 'hidden';
                    perfilPage.style.opacity = '0';
                    perfilPage.style.zIndex = '0';
                    perfilPage.style.pointerEvents = 'none';
                }
                
                showPage(page);
                closeSidebar();
            });
        });
    }
}



// 10. INICIALIZAÇÃO GERAL DO DASHBOARD 


function initDashboard() {
    if (!checkAuthentication()) return;


    elements = {
        sidebar: document.getElementById('sidebar'),
        menuToggleBtn: document.getElementById('menu-toggle-btn'),
        closeSidebarBtn: document.getElementById('close-sidebar-btn'),
        sidebarOverlay: document.getElementById('sidebar-overlay'),
        sidebarLinks: document.querySelectorAll('#sidebar .sidebar-link'),
        allPages: document.querySelectorAll('.main-content section'),
        
        // Home
        praiseMessage: document.getElementById('praise-message'),
        completedCountHome: document.getElementById('completed-count-home'),
        totalCountHome: document.getElementById('total-count-home'),

        // Perfil
        profileModal: document.getElementById('profile-modal'),
        closeModalBtn: document.getElementById('close-modal'),
        profileBtn: document.getElementById('profile-btn'),
        logoutBtn: document.getElementById('logout-btn'),
        profileForm: document.getElementById('profile-form'),
        profileImg: document.getElementById('profile-img'),
        profilePhotoInput: document.getElementById('profile-photo-input'),
        editPhotoBtn: document.getElementById('edit-photo-btn'),
        profileNameInput: document.getElementById('profile-name-input'),
        profileEmailInput: document.getElementById('profile-email'),
        headerProfileImg: document.getElementById('header-profile-img'),
        headerName: document.getElementById('header-name'),

        // Rotina (Posts)
        postForm: document.getElementById('post-form'),
        postImageInput: document.getElementById('post-image'),
        uploadBtn: document.getElementById('upload-btn'),
        imagePreview: document.getElementById('image-preview'),
        previewImg: document.querySelector('#image-preview img'),
        removeImageBtn: document.getElementById('remove-image'),
        postsContainer: document.getElementById('posts-container'),
        emptyPosts: document.getElementById('empty-posts'),

        // Metas
        metasForm: document.getElementById('metas-form'),
        horasOfflineInput: document.getElementById('horas-offline-input'),
        horariosLivresInput: document.getElementById('horarios-livres-input'),

        // Progresso Semanal
        weeklyProgressBars: {
            segunda: document.getElementById('progress-segunda'),
            terca: document.getElementById('progress-terca'),
            quarta: document.getElementById('progress-quarta'),
            quinta: document.getElementById('progress-quinta'),
            sexta: document.getElementById('progress-sexta'),
            sabado: document.getElementById('progress-sabado'),
            domingo: document.getElementById('progress-domingo')
        },
        weeklyButtons: {
            segunda: document.getElementById('btn-segunda'),
            terca: document.getElementById('btn-terca'),
            quarta: document.getElementById('btn-terca'),
            quinta: document.getElementById('btn-quinta'),
            sexta: document.getElementById('btn-sexta'),
            sabado: document.getElementById('btn-sabado'),
            domingo: document.getElementById('btn-domingo')
        }
    };

    // Inicialização geral 
    loadProfile();
    loadProfilePhotoOnStartup(); // Carregar foto de perfil no header
    renderPosts();
    loadMetas();

    setupProfileEventListeners();
    setupPostEventListeners();
    setupMetasEventListeners();
    setupSidebarNavigation();

    // Progresso Semanal 
    resetWeeklyProgressIfNeeded();
    setupWeeklyButtons();
    updateWeeklyProgress();

    // Página inicial Padrão
    showPage('home');
    
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        setInterval(() => {
            const perfilPage = document.getElementById('perfil-page');
            if (perfilPage && !perfilPage.classList.contains('hidden-page')) {
                const computedStyle = window.getComputedStyle(perfilPage);
                if (computedStyle.display !== 'none') {
                    console.warn('⚠️ ATENÇÃO: perfil-page está visível mas não deveria estar!');
                    console.log('Classes:', perfilPage.className);
                    console.log('Display:', computedStyle.display);
                    console.log('Visibility:', computedStyle.visibility);
                    console.log('Z-index:', computedStyle.zIndex);
                }
            }
        }, 2000);
    }
}

document.addEventListener('DOMContentLoaded', initDashboard);



 // 11. FUNCIONALIDADE DE AJUSTE DE FOTO (PHOTO CROP)

(function setupPhotoCrop() {
    function initPhotoCrop() {
        const photoCropModal = document.getElementById('photo-crop-modal');
        const closeCropModalBtn = document.getElementById('close-crop-modal');
        const cropPreviewImg = document.getElementById('crop-preview-img');
        const circlePreview = document.getElementById('circle-preview');
        const zoomSlider = document.getElementById('zoom-slider');
        const rotationSlider = document.getElementById('rotation-slider');
        const resetBtn = document.getElementById('reset-adjustments');
        const applyBtn = document.getElementById('apply-crop');
        const profilePhotoInput = document.getElementById('profile-photo-input');
        const profileImg = document.getElementById('profile-img');
        const headerProfileImg = document.getElementById('header-profile-img');
        const removePhotoBtn = document.getElementById('remove-photo-btn');
        
        if (!photoCropModal) return;
        
        let currentImageData = null;
        let isDragging = false;
        let startX = 0, startY = 0;
        let translateX = 0, translateY = 0;
        let currentZoom = 100;
        let currentRotation = 0;

        // Abrir modal de ajuste quando selecionar imagem
        if (profilePhotoInput) {
            profilePhotoInput.addEventListener('change', function(e) {
                console.log('Input de foto mudou');
                const file = e.target.files[0];
                if (file) {
                    console.log('Arquivo selecionado:', file.name, file.type, file.size);
                    const reader = new FileReader();
                    reader.onload = function(event) {
                        currentImageData = event.target.result;
                        console.log('Imagem carregada, tamanho:', currentImageData.length);
                        
                        if (cropPreviewImg) cropPreviewImg.src = currentImageData;
                        if (circlePreview) circlePreview.src = currentImageData;
                        
                        if (photoCropModal) {
                          
                            photoCropModal.classList.remove('hidden');
                           
                            photoCropModal.style.display = '';
                            photoCropModal.style.visibility = '';
                            photoCropModal.style.opacity = '';
                            photoCropModal.style.pointerEvents = '';
                            console.log('Modal aberto e estilos resetados');
                        } else {
                            console.error('Modal não encontrado!');
                        }
                        
                        resetAdjustments();
                    };
                    reader.onerror = function(error) {
                        console.error('Erro ao ler arquivo:', error);
                    };
                    reader.readAsDataURL(file);
                } else {
                    console.log('Nenhum arquivo selecionado');
                }
            });
        } else {
            console.error('Input de foto não encontrado!');
        }

        // Fechar modal
        if (closeCropModalBtn) {
            closeCropModalBtn.addEventListener('click', () => {
                photoCropModal.classList.add('hidden');
                if (profilePhotoInput) profilePhotoInput.value = '';
            });
        }

        // Zoom
        if (zoomSlider) {
            zoomSlider.addEventListener('input', function() {
                currentZoom = this.value;
                updateImageTransform();
            });
        }

        // Rotação
        if (rotationSlider) {
            rotationSlider.addEventListener('input', function() {
                currentRotation = this.value;
                updateImageTransform();
            });
        }

        // Arrastar imagem
        if (cropPreviewImg) {
            cropPreviewImg.addEventListener('mousedown', function(e) {
                isDragging = true;
                startX = e.clientX - translateX;
                startY = e.clientY - translateY;
                cropPreviewImg.style.cursor = 'grabbing';
            });

            document.addEventListener('mousemove', function(e) {
                if (isDragging) {
                    translateX = e.clientX - startX;
                    translateY = e.clientY - startY;
                    updateImageTransform();
                }
            });

            document.addEventListener('mouseup', function() {
                if (isDragging) {
                    isDragging = false;
                    cropPreviewImg.style.cursor = 'move';
                }
            });

        
            cropPreviewImg.addEventListener('touchstart', function(e) {
                isDragging = true;
                const touch = e.touches[0];
                startX = touch.clientX - translateX;
                startY = touch.clientY - translateY;
            });

            document.addEventListener('touchmove', function(e) {
                if (isDragging) {
                    const touch = e.touches[0];
                    translateX = touch.clientX - startX;
                    translateY = touch.clientY - startY;
                    updateImageTransform();
                }
            });

            document.addEventListener('touchend', function() {
                isDragging = false;
            });
        }

        // Atualizar transformação da imagem
        function updateImageTransform() {
            const scale = currentZoom / 100;
            
            if (cropPreviewImg) {
                
                cropPreviewImg.style.transformOrigin = 'center center';
                cropPreviewImg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale}) rotate(${currentRotation}deg)`;
            }
            
            if (circlePreview) {
               
                const previewSize = circlePreview.offsetWidth || 96; 
                const mainSize = cropPreviewImg.parentElement?.offsetWidth || 400;
                const scaledTranslateX = (translateX * previewSize) / mainSize;
                const scaledTranslateY = (translateY * previewSize) / mainSize;
                
                circlePreview.style.transformOrigin = 'center center';
                circlePreview.style.transform = `translate(${scaledTranslateX}px, ${scaledTranslateY}px) scale(${scale}) rotate(${currentRotation}deg)`;
            }
        }

        // Resetar ajustes
        function resetAdjustments() {
            currentZoom = 100;
            currentRotation = 0;
            translateX = 0;
            translateY = 0;
            if (zoomSlider) zoomSlider.value = 100;
            if (rotationSlider) rotationSlider.value = 0;
            updateImageTransform();
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', resetAdjustments);
        }

        // Aplicar foto ajustada
        if (applyBtn) {
            console.log('Botão aplicar encontrado e evento registrado');
            applyBtn.addEventListener('click', function(e) {
                e.preventDefault(); 
                console.log('=== BOTÃO APLICAR CLICADO ===');
                
                if (!currentImageData) {
                    console.error('Nenhuma imagem carregada');
                    alert('Erro: Nenhuma imagem foi carregada. Tente novamente.');
                    return;
                }
                
                console.log('Zoom atual:', currentZoom);
                console.log('Rotação atual:', currentRotation);
                console.log('Posição X:', translateX, 'Y:', translateY);
                
                // FECHAR MODAL IMEDIATAMENTE ao clicar em aplicar
                console.log('=== FECHANDO MODAL IMEDIATAMENTE ===');
                if (photoCropModal) {
                    photoCropModal.classList.add('hidden');
                    photoCropModal.style.display = 'none';
                    photoCropModal.style.visibility = 'hidden';
                    photoCropModal.style.opacity = '0';
                    photoCropModal.style.pointerEvents = 'none';
                    console.log('=== MODAL FECHADO IMEDIATAMENTE ===');
                }
                
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const size = 300;
                canvas.width = size;
                canvas.height = size;

                const img = new Image();
                img.onload = function() {
                    console.log('Imagem carregada, processando...');
                    console.log('Aplicando transformações - Zoom:', currentZoom, '% Rotação:', currentRotation, '° Posição: (', translateX, ',', translateY, ')');
                    
                    // Limpar canvas
                    ctx.clearRect(0, 0, size, size);
                    
                    // Salvar estado do contexto
                    ctx.save();
                    
                    // Mover origem para o centro do canvas
                    ctx.translate(size / 2, size / 2);
                    
                    // Aplicar rotação (converter graus para radianos)
                    const rotationRad = (currentRotation * Math.PI) / 180;
                    ctx.rotate(rotationRad);
                    
                    // Aplicar zoom (escala)
                    const scale = currentZoom / 100;
                    ctx.scale(scale, scale);
                    
                    // Calcular dimensões para object-fit: cover
                    const aspectRatio = img.width / img.height;
                    let drawWidth, drawHeight;
                    
                    if (aspectRatio > 1) {
                        // Imagem horizontal - altura fixa, largura proporcional
                        drawHeight = size / scale;
                        drawWidth = drawHeight * aspectRatio;
                    } else {
                        // Imagem vertical - largura fixa, altura proporcional
                        drawWidth = size / scale;
                        drawHeight = drawWidth / aspectRatio;
                    }
                    
                    // Ajustar posição com o drag (translateX/Y)
                    const dragOffsetX = translateX / scale;
                    const dragOffsetY = translateY / scale;
                    
                    // Desenhar imagem centralizada com ajuste de drag
                    ctx.drawImage(
                        img,
                        -drawWidth / 2 + dragOffsetX,
                        -drawHeight / 2 + dragOffsetY,
                        drawWidth,
                        drawHeight
                    );
                    
                    // Restaurar estado do contexto
                    ctx.restore();

                    const finalImage = canvas.toDataURL('image/jpeg', 0.9);
                    console.log('Imagem processada com sucesso');
                    
                    // Salvar no localStorage PRIMEIRO
                    const currentUser = localStorage.getItem('current_user_email');
                    if (!currentUser) {
                        console.error('Usuário não encontrado!');
                        alert('Erro: usuário não está logado');
                        return;
                    }
                    
                    localStorage.setItem(`profile_photo_${currentUser}`, finalImage);
                    console.log('Foto salva no localStorage para:', currentUser);
                    
                    // Função helper para atualizar imagem
                    function updateProfileImage(element, imageData) {
                        if (!element) {
                            console.log('Elemento não encontrado');
                            return;
                        }
                        
                        console.log('Atualizando:', element.id, 'TagName:', element.tagName);
                        
                        if (element.tagName === 'DIV') {
                            // Substituir DIV por IMG
                            const img = document.createElement('img');
                            img.id = element.id;
                            img.src = imageData;
                            img.alt = 'Foto de perfil';
                            
                            if (element.id === 'header-profile-img') {
                                img.className = 'w-10 h-10 rounded-full object-cover border-2 border-primary';
                            } else if (element.id === 'profile-page-img') {
                                img.className = 'w-32 h-32 rounded-full object-cover border-4 border-primary';
                            } else {
                                img.className = 'w-32 h-32 rounded-full object-cover border-4 border-primary';
                            }
                            
                            element.parentNode.replaceChild(img, element);
                            console.log('Elemento', element.id, 'substituído por IMG');
                        } else if (element.tagName === 'IMG') {
                            // Apenas atualizar src
                            element.src = imageData;
                            if (!element.classList.contains('object-cover')) {
                                element.classList.add('object-cover');
                            }
                            console.log('IMG', element.id, 'atualizado');
                        }
                    }
                    
                    // Atualizar todos os elementos de foto - buscar elementos atualizados do DOM
                    const headerImg = document.getElementById('header-profile-img');
                    const modalImg = document.getElementById('profile-img');
                    const pageImg = document.getElementById('profile-page-img');
                    
                    console.log('Elementos encontrados - Header:', !!headerImg, 'Modal:', !!modalImg, 'Page:', !!pageImg);
                    
                    updateProfileImage(headerImg, finalImage);
                    updateProfileImage(modalImg, finalImage);
                    updateProfileImage(pageImg, finalImage);
                    
                    // Mostrar botões de remover
                    const removeBtns = [
                        removePhotoBtn,
                        document.getElementById('profile-page-remove-btn')
                    ];
                    
                    removeBtns.forEach(btn => {
                        if (btn) {
                            btn.classList.remove('hidden');
                            btn.style.display = 'block';
                            console.log('Botão remover visível:', btn.id);
                        }
                    });
                    
                    if (profilePhotoInput) {
                        profilePhotoInput.value = '';
                        console.log('Input de arquivo limpo');
                    }
                    
                    // Forçar reflow do DOM para garantir atualização visual imediata
                    setTimeout(() => {
                        const headerImg = document.getElementById('header-profile-img');
                        const modalImg = document.getElementById('profile-img');
                        const pageImg = document.getElementById('profile-page-img');
                        
                        if (headerImg && headerImg.tagName === 'IMG') {
                            headerImg.style.opacity = '0';
                            headerImg.offsetHeight; 
                            headerImg.style.transition = 'opacity 0.3s ease';
                            headerImg.style.opacity = '1';
                        }
                        
                        if (modalImg && modalImg.tagName === 'IMG') {
                            modalImg.style.opacity = '0';
                            modalImg.offsetHeight; 
                            modalImg.style.transition = 'opacity 0.3s ease';
                            modalImg.style.opacity = '1';
                        }
                        
                        if (pageImg && pageImg.tagName === 'IMG') {
                            pageImg.style.opacity = '0';
                            pageImg.offsetHeight; 
                            pageImg.style.transition = 'opacity 0.3s ease';
                            pageImg.style.opacity = '1';
                        }
                        
                        console.log('Imagens atualizadas com animação de fade');
                    }, 50);
                    
                    // Disparar evento de sincronização
                    window.dispatchEvent(new Event('profilePhotoUpdated'));
                    console.log('=== PROCESSO COMPLETO! FOTO SALVA E APARECENDO IMEDIATAMENTE ===');
                };
                
                img.onerror = function() {
                    console.error('Erro ao carregar imagem para processamento');
                    alert('Erro ao processar imagem. Tente novamente.');
                    // Fechar modal mesmo com erro
                    if (photoCropModal) {
                        photoCropModal.classList.add('hidden');
                        photoCropModal.style.display = 'none';
                    }
                };
                
                try {
                    img.src = currentImageData;
                } catch (error) {
                    console.error('Erro ao definir src da imagem:', error);
                    alert('Erro ao processar imagem. Tente novamente.');
                    // Fechar modal em caso de erro
                    if (photoCropModal) {
                        photoCropModal.classList.add('hidden');
                        photoCropModal.style.display = 'none';
                    }
                }
            });
        } else {
            console.error('Botão aplicar NÃO foi encontrado!');
        }

        // Remover foto de perfil
        if (removePhotoBtn) {
            const removePhotoModal = document.getElementById('remove-photo-confirm-modal');
            const cancelRemovePhotoBtn = document.getElementById('cancel-remove-photo-btn');
            const confirmRemovePhotoBtn = document.getElementById('confirm-remove-photo-btn');

            removePhotoBtn.addEventListener('click', function() {
                if (removePhotoModal) {
                    removePhotoModal.classList.remove('hidden');
                }
            });

            if (cancelRemovePhotoBtn) {
                cancelRemovePhotoBtn.addEventListener('click', () => {
                    if (removePhotoModal) removePhotoModal.classList.add('hidden');
                });
            }

            if (confirmRemovePhotoBtn) {
                confirmRemovePhotoBtn.addEventListener('click', () => {
                    if (removePhotoModal) removePhotoModal.classList.add('hidden');
                    removeProfilePhoto();
                });
            }

            if (removePhotoModal) {
                const overlay = removePhotoModal.querySelector('.modal-overlay');
                if (overlay) {
                    overlay.addEventListener('click', () => {
                        removePhotoModal.classList.add('hidden');
                    });
                }
            }
        }

        function removeProfilePhoto() {
            console.log('=== REMOVENDO FOTO DE PERFIL ===');
            const currentUser = localStorage.getItem('current_user_email');
            
            if (currentUser) {
                const photoKey = `profile_photo_${currentUser}`;
                localStorage.removeItem(photoKey);
                console.log('Foto removida do localStorage:', photoKey);
            } else {
                console.error('Usuário não encontrado ao tentar remover foto');
            }

            // Buscar elementos atualizados do DOM
            const headerImg = document.getElementById('header-profile-img');
            const modalImg = document.getElementById('profile-img');
            const pageImg = document.getElementById('profile-page-img');
            
            const allProfileImgs = [
                { el: headerImg, size: '2xl', parent: 'w-10 h-10 rounded-full flex items-center justify-center bg-gray-200 border-2 border-primary overflow-hidden' },
                { el: modalImg, size: '6xl', parent: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' },
                { el: pageImg, size: '6xl', parent: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' }
            ];

            console.log('Elementos encontrados para remoção - Header:', !!headerImg, 'Modal:', !!modalImg, 'Page:', !!pageImg);

            allProfileImgs.forEach(({ el, size, parent }) => {
                if (el) {
                    const avatarDiv = document.createElement('div');
                    avatarDiv.id = el.id;
                    avatarDiv.className = parent;
                    avatarDiv.innerHTML = `<i class="bi bi-person-fill text-gray-400 text-${size}"></i>`;
                    el.parentNode.replaceChild(avatarDiv, el);
                    console.log('Elemento', el.id, 'substituído por DIV com ícone');
                }
            });

            // Ocultar botões de remover
            const allRemoveBtns = [
                document.getElementById('remove-photo-btn'),
                document.getElementById('profile-page-remove-btn')
            ].filter(el => el);
            
            allRemoveBtns.forEach(btn => {
                if (btn) {
                    btn.classList.add('hidden');
                    btn.style.display = 'none';
                    console.log('Botão remover oculto:', btn.id);
                }
            });
            
            // Forçar atualização visual imediata
            setTimeout(() => {
                console.log('Verificando elementos após remoção...');
                const checkHeader = document.getElementById('header-profile-img');
                const checkModal = document.getElementById('profile-img');
                const checkPage = document.getElementById('profile-page-img');
                console.log('Header é DIV?', checkHeader?.tagName === 'DIV');
                console.log('Modal é DIV?', checkModal?.tagName === 'DIV');
                console.log('Page é DIV?', checkPage?.tagName === 'DIV');
            }, 100);
            
            
            window.dispatchEvent(new Event('profilePhotoUpdated'));
            console.log('Evento de sincronização disparado');
            console.log('=== FOTO REMOVIDA COM SUCESSO ===');
        }

        // Carregar foto salva ao iniciar
        function loadSavedPhoto() {
            const currentUser = localStorage.getItem('current_user_email');
            if (currentUser) {
                const savedPhoto = localStorage.getItem(`profile_photo_${currentUser}`);
                if (savedPhoto) {
                    const profilePageImg = document.getElementById('profile-page-img');
                    const allProfileImgs = [profileImg, headerProfileImg, profilePageImg].filter(el => el);
                    
                    allProfileImgs.forEach(imgEl => {
                        if (imgEl && imgEl.tagName === 'DIV') {
                            const newImg = document.createElement('img');
                            newImg.id = imgEl.id;
                           
                            if (imgEl.id === 'header-profile-img') {
                                newImg.className = 'w-10 h-10 rounded-full object-cover border-2 border-primary';
                            } else {
                                newImg.className = imgEl.className.replace('flex items-center justify-center bg-gray-200', 'object-cover');
                            }
                            newImg.src = savedPhoto;
                            imgEl.parentNode.replaceChild(newImg, imgEl);
                        } else if (imgEl) {
                            imgEl.src = savedPhoto;
                        
                            if (imgEl.id === 'header-profile-img' && !imgEl.classList.contains('object-cover')) {
                                imgEl.classList.add('object-cover');
                            }
                        }
                    });

                    // Sempre mostrar botões de remover quando houver foto
                    const allRemoveBtns = [
                        removePhotoBtn,
                        document.getElementById('profile-page-remove-btn')
                    ].filter(el => el);
                    
                    allRemoveBtns.forEach(btn => {
                        if (btn) {
                            btn.classList.remove('hidden');
                            btn.style.display = 'block';
                        }
                    });
                }
            }
        }

        loadSavedPhoto();
        
        console.log('=== PHOTO CROP INICIALIZADO ===');
        console.log('Modal encontrado:', !!photoCropModal);
        console.log('Input encontrado:', !!profilePhotoInput);
        console.log('Botão aplicar encontrado:', !!applyBtn);
        console.log('Preview encontrado:', !!cropPreviewImg);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPhotoCrop);
    } else {
        initPhotoCrop();
    }
})();



// 12. FUNCIONALIDADE DA PÁGINA DE PERFIL


(function setupProfilePage() {
    function initProfilePage() {
        console.log('🔷 INICIANDO PÁGINA DE PERFIL');
        
        const STORAGE_KEYS = {
            CURRENT_USER: 'current_user_email',
            USER_DATA: 'user_data_',
            PROFILE_PHOTO: 'profile_photo_',
            ACTIVITIES: 'user_activities_',
            WEEKLY_PROGRESS: 'weekly_progress_'
        };

        // Elementos
        const profilePageImg = document.getElementById('profile-page-img');
        const profilePageName = document.getElementById('profile-page-name');
        const profilePageJoinDate = document.getElementById('profile-page-join-date');
        const profilePageEditBtn = document.getElementById('profile-page-edit-btn');
        const profilePageRemoveBtn = document.getElementById('profile-page-remove-btn');
        
        // Conquistas
        const totalHoursEl = document.getElementById('total-hours');
        const totalActivitiesEl = document.getElementById('total-activities');
        const streakDaysEl = document.getElementById('streak-days');
        
        console.log('📊 Elementos encontrados:');
        console.log('- profilePageImg:', !!profilePageImg);
        console.log('- profilePageName:', !!profilePageName);
        console.log('- totalHoursEl:', !!totalHoursEl);
        console.log('- totalActivitiesEl:', !!totalActivitiesEl);
        console.log('- streakDaysEl:', !!streakDaysEl);
        
        // Configurações
        const darkModeToggle = document.getElementById('dark-mode-toggle');
        const notifPostsToggle = document.getElementById('notif-posts-toggle');
        const notifSuggestionsToggle = document.getElementById('notif-suggestions-toggle');
        const changeEmailBtn = document.getElementById('change-email-btn');
        const changePasswordBtn = document.getElementById('change-password-btn');
        const deleteAccountBtn = document.getElementById('delete-account-btn');
        const logoutProfileBtn = document.getElementById('logout-profile-btn');

        const currentUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        console.log('👤 Usuário atual:', currentUser);
        
        if (!currentUser) {
            console.error('❌ Nenhum usuário logado! Abortando inicialização do perfil.');
            return;
        }

        // Sincronizar foto com header e modal
        function syncProfilePhoto() {
            console.log('=== SINCRONIZANDO FOTO DE PERFIL ===');
            const photoKey = STORAGE_KEYS.PROFILE_PHOTO + currentUser;
            const savedPhoto = localStorage.getItem(photoKey);
            
            console.log('Usuário:', currentUser);
            console.log('Chave da foto:', photoKey);
            console.log('Foto encontrada no localStorage?', !!savedPhoto);
            
            const headerImg = document.getElementById('header-profile-img');
            const modalImg = document.getElementById('profile-img');
            
            if (savedPhoto) {
                console.log('Aplicando foto salva em todos os elementos');
                [profilePageImg, headerImg, modalImg].forEach(img => {
                    if (img) {
                        if (img.tagName === 'DIV') {
                            const newImg = document.createElement('img');
                            newImg.id = img.id;
                            if (img.id === 'header-profile-img') {
                                newImg.className = 'w-10 h-10 rounded-full object-cover border-2 border-primary';
                            } else {
                                newImg.className = img.className.replace('flex items-center justify-center bg-gray-200', 'object-cover');
                            }
                            newImg.src = savedPhoto;
                            newImg.alt = 'Foto de perfil';
                            img.parentNode.replaceChild(newImg, img);
                        } else {
                            img.src = savedPhoto;
                            if (!img.classList.contains('object-cover')) {
                                img.classList.add('object-cover');
                            }
                        }
                    }
                });
                
                if (profilePageRemoveBtn) {
                    profilePageRemoveBtn.classList.remove('hidden');
                    profilePageRemoveBtn.style.display = 'block';
                }
                const modalRemoveBtn = document.getElementById('remove-photo-btn');
                if (modalRemoveBtn) {
                    modalRemoveBtn.classList.remove('hidden');
                    modalRemoveBtn.style.display = 'block';
                }
            } else {
                console.log('Nenhuma foto salva, mostrando ícone padrão');
                // Remover foto - converter IMG de volta para DIV
                const allImgs = [
                    { el: profilePageImg, size: '6xl', classes: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' },
                    { el: headerImg, size: '2xl', classes: 'w-10 h-10 rounded-full flex items-center justify-center bg-gray-200 border-2 border-primary overflow-hidden' },
                    { el: modalImg, size: '6xl', classes: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' }
                ];
                
                allImgs.forEach(({ el, size, classes }) => {
                    if (el) {
                        const avatarDiv = document.createElement('div');
                        avatarDiv.id = el.id;
                        avatarDiv.className = classes;
                        avatarDiv.innerHTML = `<i class="bi bi-person-fill text-gray-400 text-${size}"></i>`;
                        el.parentNode.replaceChild(avatarDiv, el);
                        console.log('Elemento', el.id, 'substituído por ícone padrão');
                    }
                });
                
                if (profilePageRemoveBtn) {
                    profilePageRemoveBtn.classList.add('hidden');
                    profilePageRemoveBtn.style.display = 'none';
                }
                const modalRemoveBtn = document.getElementById('remove-photo-btn');
                if (modalRemoveBtn) {
                    modalRemoveBtn.classList.add('hidden');
                    modalRemoveBtn.style.display = 'none';
                }
            }
            console.log('=== SINCRONIZAÇÃO COMPLETA ===');
        }
        
        // Carregar progresso semanal do planejamento
        function loadWeeklyProgressFromPlanning() {
            console.log('📊 Carregando progresso semanal do planejamento...');
            
            const profileProgress = JSON.parse(localStorage.getItem(`profile_weekly_progress_${currentUser}`) || '{}');
            
            const days = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
            days.forEach(day => {
                const percentage = profileProgress[day] || 0;
                const progressBar = document.querySelector(`[data-day="${day}"]`);
                const progressText = document.querySelector(`[data-day-text="${day}"]`);
                
                if (progressBar) {
                    progressBar.style.width = percentage + '%';
                }
                if (progressText) {
                    progressText.textContent = percentage + '%';
                }
            });
            
            console.log('✅ Progresso semanal carregado:', profileProgress);
        }

        // Carregar dados do usuário
        function loadUserData() {
            console.log('📝 Carregando dados do usuário...');
            
            // Buscar nome do cadastro original (no array de usuários)
            const USERS_KEY = 'desconecte_se_users';
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            const currentUserData = users.find(user => user.email === currentUser);
            
            console.log('Total de usuários cadastrados:', users.length);
            console.log('Dados do usuário atual:', currentUserData);
            
            // Nome do cadastro original (prioridade máxima)
            let displayName = 'Usuário';
            if (currentUserData && currentUserData.name) {
                displayName = currentUserData.name;
            } else {
                
                displayName = currentUser.split('@')[0].charAt(0).toUpperCase() + 
                             currentUser.split('@')[0].slice(1);
            }
            
            console.log('Nome a ser exibido:', displayName);
            
            // Atualizar nome na página de perfil
            if (profilePageName) {
                profilePageName.textContent = displayName;
                console.log('✅ Nome atualizado na página de perfil');
            } else {
                console.error('❌ Elemento profilePageName não encontrado!');
            }
            
            // Atualizar nome no header também
            const headerNameEl = document.getElementById('header-name');
            if (headerNameEl) {
                headerNameEl.textContent = displayName;
                console.log('✅ Nome atualizado no header');
            }

            const userDataKey = STORAGE_KEYS.USER_DATA + currentUser;
            let userData = JSON.parse(localStorage.getItem(userDataKey) || '{}');
            
            if (!userData.joinDate) {
                userData.joinDate = new Date().toISOString();
                localStorage.setItem(userDataKey, JSON.stringify(userData));
            }

            const joinDate = new Date(userData.joinDate);
            const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                           'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
            if (profilePageJoinDate) {
                profilePageJoinDate.textContent = `Membro desde ${months[joinDate.getMonth()]} ${joinDate.getFullYear()}`;
            }

            syncProfilePhoto();
        }

        // Carregar conquistas baseadas nos posts E atividades planejadas
        function loadAchievements() {
            console.log('🏆 Carregando conquistas...');
            
            const postsKey = `desconecte_se_posts_${currentUser}`;
            const posts = JSON.parse(localStorage.getItem(postsKey) || '[]');
            
            // Buscar dados do perfil do usuário (atualizados pelas atividades planejadas)
            const userData = JSON.parse(localStorage.getItem(`user_data_${currentUser}`) || '{}');
            
            console.log('Total de posts encontrados:', posts.length);
            console.log('Dados do usuário:', userData);
            
            // Total de atividades (posts + atividades planejadas concluídas)
            const totalActivitiesCount = posts.length + (userData.totalActivities || 0);
            if (totalActivitiesEl) {
                totalActivitiesEl.textContent = totalActivitiesCount;
                console.log('✅ Total de atividades atualizado:', totalActivitiesCount);
            } else {
                console.error('❌ Elemento totalActivitiesEl não encontrado!');
            }

            // Calcular horas (1 hora por post + horas das atividades planejadas)
            const totalHoursCount = posts.length + (userData.totalHours || 0);
            if (totalHoursEl) {
                totalHoursEl.textContent = Math.round(totalHoursCount);
                console.log('✅ Total de horas atualizado:', Math.round(totalHoursCount));
            } else {
                console.error('❌ Elemento totalHoursEl não encontrado!');
            }

            // Calcular sequência de dias (usar dados salvos do planejamento)
            const streakFromPlanning = userData.streakDays || 0;
            
            if (posts.length > 0 || streakFromPlanning > 0) {
                let streak = streakFromPlanning; 
                
                
                if (posts.length > 0) {
                    const sortedDates = posts
                        .map(post => new Date(post.timestamp).toDateString())
                        .filter((date, index, self) => self.indexOf(date) === index)
                        .sort((a, b) => new Date(b) - new Date(a));

                    let postStreak = 1;
                    const today = new Date().toDateString();
                    const yesterday = new Date(Date.now() - 86400000).toDateString();

                    if (sortedDates[0] === today || sortedDates[0] === yesterday) {
                        for (let i = 1; i < sortedDates.length; i++) {
                            const current = new Date(sortedDates[i]);
                            const previous = new Date(sortedDates[i - 1]);
                            const diffDays = Math.floor((previous - current) / 86400000);
                            
                            if (diffDays === 1) {
                                postStreak++;
                            } else {
                                break;
                            }
                        }
                    }
                    
                    // Usar o maior entre as duas sequências
                    streak = Math.max(streak, postStreak);
                }
                
                if (streakDaysEl) {
                    streakDaysEl.textContent = streak;
                }
            } else {
                if (streakDaysEl) streakDaysEl.textContent = '0';
            }
        }

        // Carregar progresso semanal (DESABILITADO - usar progresso do planejamento)
        function loadWeeklyProgressOLD() {
            const postsKey = `desconecte_se_posts_${currentUser}`;
            const posts = JSON.parse(localStorage.getItem(postsKey) || '[]');
            
            const today = new Date();
            const dayOfWeek = today.getDay();
            
            const monday = new Date(today);
            monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
            monday.setHours(0, 0, 0, 0);

            const weekDays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
            const dailyCounts = {
                seg: 0, ter: 0, qua: 0, qui: 0, sex: 0, sab: 0, dom: 0
            };
            
            const dailyGoal = 2; 

            posts.forEach(post => {
                const postDate = new Date(post.timestamp);
                if (postDate >= monday) {
                    const postDay = postDate.getDay();
                    const dayKey = weekDays[postDay];
                    dailyCounts[dayKey]++;
                }
            });

            Object.keys(dailyCounts).forEach(day => {
                const count = dailyCounts[day];
                const percentage = Math.min(Math.round((count / dailyGoal) * 100), 100);
                
                const bar = document.querySelector(`[data-day="${day}"]`);
                const text = document.querySelector(`[data-day-text="${day}"]`);
                
                if (bar) bar.style.width = percentage + '%';
                if (text) text.textContent = percentage + '%';
            });
        }

        // Botão de editar foto
        if (profilePageEditBtn) {
            profilePageEditBtn.addEventListener('click', (e) => {
                e.stopPropagation(); 
                const photoInput = document.getElementById('profile-photo-input');
                if (photoInput) photoInput.click();
            });
        }

        // Clique na foto para visualizar (apenas se houver foto)
        if (profilePageImg) {
            profilePageImg.addEventListener('click', (e) => {
                // Verificar se o clique não foi no botão de editar ou remover
                if (e.target.closest('#profile-page-edit-btn') || e.target.closest('#profile-page-remove-btn')) {
                    return;
                }
                
                const photoKey = STORAGE_KEYS.PROFILE_PHOTO + currentUser;
                const savedPhoto = localStorage.getItem(photoKey);
                
                if (savedPhoto) {
                    const viewModal = document.getElementById('photo-view-modal');
                    const viewPhoto = document.getElementById('view-profile-photo');
                    const closeViewModal = document.getElementById('close-view-modal');
                    
                    if (viewModal && viewPhoto) {
                        viewPhoto.src = savedPhoto;
                        viewModal.classList.remove('hidden');
                        
                        // Fechar modal
                        const closeModal = () => {
                            viewModal.classList.add('hidden');
                        };
                        
                        if (closeViewModal) {
                            closeViewModal.onclick = closeModal;
                        }
                        
                        // Fechar ao clicar no overlay
                        viewModal.querySelector('.modal-overlay')?.addEventListener('click', closeModal);
                    }
                }
            });
        }

        // Botão de remover foto
        if (profilePageRemoveBtn) {
            const removePhotoModal = document.getElementById('remove-photo-confirm-modal');
            const cancelRemovePhotoBtn = document.getElementById('cancel-remove-photo-btn');
            const confirmRemovePhotoBtn = document.getElementById('confirm-remove-photo-btn');

            profilePageRemoveBtn.addEventListener('click', (e) => {
                e.stopPropagation();  
                if (removePhotoModal) {
                    removePhotoModal.classList.remove('hidden');
                }
            });

            if (cancelRemovePhotoBtn && !cancelRemovePhotoBtn.dataset.listenerAdded) {
                cancelRemovePhotoBtn.addEventListener('click', () => {
                    if (removePhotoModal) removePhotoModal.classList.add('hidden');
                });
                cancelRemovePhotoBtn.dataset.listenerAdded = 'true';
            }

            if (confirmRemovePhotoBtn && !confirmRemovePhotoBtn.dataset.listenerAddedProfile) {
                confirmRemovePhotoBtn.addEventListener('click', () => {
                    if (removePhotoModal) removePhotoModal.classList.add('hidden');
                    
                    // Remover do localStorage
                    const photoKey = STORAGE_KEYS.PROFILE_PHOTO + currentUser;
                    localStorage.removeItem(photoKey);
                    
                    // Buscar elementos atualizados do DOM
                    const headerImg = document.getElementById('header-profile-img');
                    const modalImg = document.getElementById('profile-img');
                    const pageImg = document.getElementById('profile-page-img');
                    
                    const allProfileImgs = [
                        { el: headerImg, size: '2xl', parent: 'w-10 h-10 rounded-full flex items-center justify-center bg-gray-200 border-2 border-primary overflow-hidden' },
                        { el: modalImg, size: '6xl', parent: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' },
                        { el: pageImg, size: '6xl', parent: 'w-32 h-32 rounded-full flex items-center justify-center bg-gray-200 border-4 border-primary overflow-hidden' }
                    ];

                    allProfileImgs.forEach(({ el, size, parent }) => {
                        if (el) {
                            const avatarDiv = document.createElement('div');
                            avatarDiv.id = el.id;
                            avatarDiv.className = parent;
                            avatarDiv.innerHTML = `<i class="bi bi-person-fill text-gray-400 text-${size}"></i>`;
                            el.parentNode.replaceChild(avatarDiv, el);
                        }
                    });

                    // Ocultar botões de remover
                    const removeBtns = [
                        document.getElementById('remove-photo-btn'),
                        document.getElementById('profile-page-remove-btn')
                    ];
                    
                    removeBtns.forEach(btn => {
                        if (btn) {
                            btn.classList.add('hidden');
                            btn.style.display = 'none';
                        }
                    });
                    
                    // Disparar evento de sincronização
                    window.dispatchEvent(new Event('profilePhotoUpdated'));
                });
                confirmRemovePhotoBtn.dataset.listenerAddedProfile = 'true';
            }

            if (removePhotoModal) {
                const overlay = removePhotoModal.querySelector('.modal-overlay');
                if (overlay && !overlay.dataset.listenerAddedProfile) {
                    overlay.addEventListener('click', () => {
                        removePhotoModal.classList.add('hidden');
                    });
                    overlay.dataset.listenerAddedProfile = 'true';
                }
            }
        }

        // Configurações - Tema Escuro
        if (darkModeToggle) {
            const darkModeEnabled = localStorage.getItem('dark_mode') === 'true';
            darkModeToggle.checked = darkModeEnabled;
            
            darkModeToggle.addEventListener('change', (e) => {
                localStorage.setItem('dark_mode', e.target.checked);
                if (e.target.checked) {
                    document.body.classList.add('dark-mode');
                } else {
                    document.body.classList.remove('dark-mode');
                }
            });
        }

        // Configurações - Notificações
        if (notifPostsToggle) {
            const postsEnabled = localStorage.getItem('notif_posts') !== 'false';
            notifPostsToggle.checked = postsEnabled;
            notifPostsToggle.addEventListener('change', (e) => {
                localStorage.setItem('notif_posts', e.target.checked);
            });
        }

        if (notifSuggestionsToggle) {
            const suggestionsEnabled = localStorage.getItem('notif_suggestions') !== 'false';
            notifSuggestionsToggle.checked = suggestionsEnabled;
            notifSuggestionsToggle.addEventListener('change', (e) => {
                localStorage.setItem('notif_suggestions', e.target.checked);
            });
        }

        // Botões de configuração - Toggle sub-abas
        const changeEmailForm = document.getElementById('change-email-form');
        const changePasswordForm = document.getElementById('change-password-form');
        const emailChevron = document.getElementById('email-chevron');
        const passwordChevron = document.getElementById('password-chevron');
        
        if (changeEmailBtn) {
            changeEmailBtn.addEventListener('click', () => {
                const isHidden = changeEmailForm.classList.contains('hidden');
                
                // Fechar formulário de senha se estiver aberto
                if (changePasswordForm && !changePasswordForm.classList.contains('hidden')) {
                    changePasswordForm.classList.add('hidden');
                    if (passwordChevron) passwordChevron.classList.remove('rotate-90');
                }
                
                // Toggle formulário de e-mail
                if (isHidden) {
                    changeEmailForm.classList.remove('hidden');
                    if (emailChevron) emailChevron.classList.add('rotate-90');
                    
                    // Preencher e-mail atual
                    const currentEmailDisplay = document.getElementById('current-email-display');
                    if (currentEmailDisplay) currentEmailDisplay.value = currentUser;
                } else {
                    changeEmailForm.classList.add('hidden');
                    if (emailChevron) emailChevron.classList.remove('rotate-90');
                }
            });
        }

        if (changePasswordBtn) {
            changePasswordBtn.addEventListener('click', () => {
                const isHidden = changePasswordForm.classList.contains('hidden');
                
                // Fechar formulário de e-mail se estiver aberto
                if (changeEmailForm && !changeEmailForm.classList.contains('hidden')) {
                    changeEmailForm.classList.add('hidden');
                    if (emailChevron) emailChevron.classList.remove('rotate-90');
                }
                
                // Toggle formulário de senha
                if (isHidden) {
                    changePasswordForm.classList.remove('hidden');
                    if (passwordChevron) passwordChevron.classList.add('rotate-90');
                } else {
                    changePasswordForm.classList.add('hidden');
                    if (passwordChevron) passwordChevron.classList.remove('rotate-90');
                }
            });
        }

        // Salvar novo e-mail
        const saveEmailBtn = document.getElementById('save-email-btn');
        if (saveEmailBtn) {
            saveEmailBtn.closest('form').addEventListener('submit', (e) => {
                e.preventDefault();
                
                const newEmail = document.getElementById('new-email-input').value.trim();
                const confirmEmail = document.getElementById('confirm-email-input').value.trim();
                
                if (!newEmail || !newEmail.includes('@')) {
                    alert('Por favor, insira um e-mail válido.');
                    return;
                }
                
                if (newEmail !== confirmEmail) {
                    alert('Os e-mails não coincidem. Tente novamente.');
                    return;
                }
                
                // Atualizar e-mail (aqui você implementaria a lógica real)
                alert('E-mail alterado com sucesso!');
                changeEmailForm.classList.add('hidden');
                if (emailChevron) emailChevron.classList.remove('rotate-90');
                
                // Limpar campos
                document.getElementById('new-email-input').value = '';
                document.getElementById('confirm-email-input').value = '';
            });
        }

        // Cancelar alteração de e-mail
        const cancelEmailBtn = document.getElementById('cancel-email-btn');
        if (cancelEmailBtn) {
            cancelEmailBtn.addEventListener('click', () => {
                changeEmailForm.classList.add('hidden');
                if (emailChevron) emailChevron.classList.remove('rotate-90');
                
                // Limpar campos
                document.getElementById('new-email-input').value = '';
                document.getElementById('confirm-email-input').value = '';
            });
        }

        // Salvar nova senha
        const savePasswordBtn = document.getElementById('save-password-btn');
        if (savePasswordBtn) {
            savePasswordBtn.closest('form').addEventListener('submit', (e) => {
                e.preventDefault();
                
                const currentPassword = document.getElementById('current-password-input').value;
                const newPassword = document.getElementById('new-password-input').value;
                const confirmPassword = document.getElementById('confirm-password-input').value;
                
                if (!currentPassword) {
                    alert('Por favor, insira sua senha atual.');
                    return;
                }
                
                if (newPassword.length < 6) {
                    alert('A nova senha deve ter pelo menos 6 caracteres.');
                    return;
                }
                
                if (newPassword !== confirmPassword) {
                    alert('As senhas não coincidem. Tente novamente.');
                    return;
                }
                
                // Atualizar senha (aqui você implementaria a lógica real)
                alert('Senha alterada com sucesso!');
                changePasswordForm.classList.add('hidden');
                if (passwordChevron) passwordChevron.classList.remove('rotate-90');
                
                // Limpar campos
                document.getElementById('current-password-input').value = '';
                document.getElementById('new-password-input').value = '';
                document.getElementById('confirm-password-input').value = '';
            });
        }

        // Cancelar alteração de senha
        const cancelPasswordBtn = document.getElementById('cancel-password-btn');
        if (cancelPasswordBtn) {
            cancelPasswordBtn.addEventListener('click', () => {
                changePasswordForm.classList.add('hidden');
                if (passwordChevron) passwordChevron.classList.remove('rotate-90');
                
                // Limpar campos
                document.getElementById('current-password-input').value = '';
                document.getElementById('new-password-input').value = '';
                document.getElementById('confirm-password-input').value = '';
            });
        }

        if (deleteAccountBtn) {
            // Modal de confirmação de exclusão de conta
            const deleteAccountModal = document.getElementById('delete-account-confirm-modal');
            const cancelDeleteAccountBtn = document.getElementById('cancel-delete-account-btn');
            const confirmDeleteAccountBtn = document.getElementById('confirm-delete-account-btn');

            function openDeleteAccountModal() {
                if (deleteAccountModal) {
                    deleteAccountModal.classList.remove('hidden');
                }
            }

            function closeDeleteAccountModal() {
                if (deleteAccountModal) {
                    deleteAccountModal.classList.add('hidden');
                }
            }

            function handleAccountDeletion() {
                try {
                    // Remover todos os dados do usuário do localStorage
                    const photoKey = `profile_photo_${currentUser}`;
                    const userDataKey = `user_data_${currentUser}`;
                    const postsKey = `desconecte_se_posts_${currentUser}`;
                    const profileKey = `desconecte_se_profile_${currentUser}`;
                    const metasKey = `desconecte_se_metas_${currentUser}`;
                    
                    console.log('Removendo dados do usuário...');
                    console.log('Keys a serem removidas:', [photoKey, userDataKey, postsKey, profileKey, metasKey]);
                    
                    // Remover dados específicos do usuário
                    localStorage.removeItem(photoKey);
                    localStorage.removeItem(userDataKey);
                    localStorage.removeItem(postsKey);
                    localStorage.removeItem(profileKey);
                    localStorage.removeItem(metasKey);
                    
                    // Remover usuário do array de usuários cadastrados
                    // IMPORTANTE: Usar a mesma chave que o index.html
                    const USERS_KEY = 'desconecte_se_users';
                    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                    console.log('Usuários antes da remoção:', users);
                    console.log('Total de usuários antes:', users.length);
                    
                    const updatedUsers = users.filter(user => {
                        console.log(`Comparando: ${user.email} !== ${currentUser} = ${user.email !== currentUser}`);
                        return user.email !== currentUser;
                    });
                    
                    console.log('Usuários depois da remoção:', updatedUsers);
                    console.log('Total de usuários depois:', updatedUsers.length);
                    
                    // Salvar array atualizado com a chave correta
                    localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
                    
                    // Verificar se foi salvo corretamente
                    const verificacao = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                    console.log('Verificação após salvar:', verificacao);
                    
                    // Remover todas as chaves de sessão possíveis
                    localStorage.removeItem('current_user_email');
                    localStorage.removeItem('desconecte_se_current_user');
                    
                    console.log('Conta deletada com sucesso!');
                    console.log('LocalStorage após exclusão:', { ...localStorage });
                    
                    // Feedback ao usuário
                    alert('Sua conta foi deletada com sucesso. Você não poderá mais fazer login com este e-mail.');
                    
                    // Redirecionar após um pequeno delay
                    setTimeout(() => {
                        window.location.href = './index.html';
                    }, 500);
                } catch (error) {
                    console.error('Erro ao deletar conta:', error);
                    alert('Ocorreu um erro ao deletar sua conta. Por favor, tente novamente.');
                }
            }

            deleteAccountBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Botão deletar conta clicado');
                console.log('Current User:', currentUser);
                openDeleteAccountModal();
            });

            if (cancelDeleteAccountBtn) {
                cancelDeleteAccountBtn.addEventListener('click', () => {
                    closeDeleteAccountModal();
                });
            }

            if (confirmDeleteAccountBtn) {
                confirmDeleteAccountBtn.addEventListener('click', () => {
                    closeDeleteAccountModal();
                    handleAccountDeletion();
                });
            }

            if (deleteAccountModal) {
                const overlay = deleteAccountModal.querySelector('.modal-overlay');
                if (overlay) {
                    overlay.addEventListener('click', closeDeleteAccountModal);
                }
            }
        } else {
            console.error('deleteAccountBtn não encontrado no DOM!');
        }

        // Logout com modal de confirmação
        const logoutConfirmModal = document.getElementById('logout-confirm-modal');
        const cancelLogoutBtn = document.getElementById('cancel-logout-btn');
        const confirmLogoutBtn = document.getElementById('confirm-logout-btn');
        
        if (logoutProfileBtn) {
            logoutProfileBtn.addEventListener('click', () => {
                if (logoutConfirmModal) {
                    logoutConfirmModal.classList.remove('hidden');
                }
            });
        }

        // Cancelar logout (fechar modal)
        if (cancelLogoutBtn) {
            cancelLogoutBtn.addEventListener('click', () => {
                if (logoutConfirmModal) {
                    logoutConfirmModal.classList.add('hidden');
                }
            });
        }

        // Confirmar logout
        if (confirmLogoutBtn) {
            confirmLogoutBtn.addEventListener('click', () => {
                localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
                window.location.href = './index.html';
            });
        }

        // Fechar modal ao clicar no overlay
        if (logoutConfirmModal) {
            const logoutOverlay = logoutConfirmModal.querySelector('.modal-overlay');
            if (logoutOverlay) {
                logoutOverlay.addEventListener('click', () => {
                    logoutConfirmModal.classList.add('hidden');
                });
            }
        }

        // Atualizar dados quando a página de perfil ficar visível
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.target.id === 'perfil-page' && 
                    !mutation.target.classList.contains('hidden-page')) {
                    loadUserData();
                    loadAchievements();
                    loadWeeklyProgress();
                }
            });
        });

        const perfilPage = document.getElementById('perfil-page');
        if (perfilPage) {
            observer.observe(perfilPage, {
                attributes: true,
                attributeFilter: ['class']
            });
        }

        // Carregar dados iniciais
        loadUserData();
        loadAchievements();
        loadWeeklyProgressFromPlanning(); 
        
        // Escutar evento de atualização de foto
        window.addEventListener('profilePhotoUpdated', function() {
            console.log('Evento de foto recebido, sincronizando...');
            syncProfilePhoto();
        });

        // Escutar evento de atualização de perfil (ao concluir atividades)
        window.addEventListener('profileUpdated', function() {
            console.log('🔔 Evento profileUpdated recebido!');
            console.log('Recarregando dados do perfil...');
            
            
            const profilePageNameRequery = document.getElementById('profile-page-name');
            const totalHoursRequery = document.getElementById('total-hours');
            const totalActivitiesRequery = document.getElementById('total-activities');
            const streakDaysRequery = document.getElementById('streak-days');
            
            console.log('Re-query dos elementos:');
            console.log('- profile-page-name:', !!profilePageNameRequery, profilePageNameRequery);
            console.log('- total-hours:', !!totalHoursRequery, totalHoursRequery);
            console.log('- total-activities:', !!totalActivitiesRequery, totalActivitiesRequery);
            console.log('- streak-days:', !!streakDaysRequery, streakDaysRequery);
            
            loadUserData();
            loadAchievements();
            loadWeeklyProgressFromPlanning();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProfilePage);
    } else {
        initProfilePage();
    }
})();


//13. PLANEJAMENTO SEMANAL

(function setupWeeklyPlanning() {
    function initWeeklyPlanning() {
        console.log('=== INICIANDO PLANEJAMENTO SEMANAL ===');
        
        const currentUser = localStorage.getItem('current_user_email');
        console.log('Usuário atual:', currentUser);
        
        if (!currentUser) {
            console.log('Nenhum usuário logado, não iniciando planejamento semanal');
            return;
        }

        // Chaves de storage
        const KEYS = {
            FREE_TIMES: `weekly_free_times_${currentUser}`,
            PLANNED_ACTIVITIES: `planned_activities_${currentUser}`,
            WEEKLY_PROGRESS: `weekly_progress_${currentUser}`
        };

        // Elementos DOM
        const freeTimeForm = document.getElementById('free-time-form');
        const daySelect = document.getElementById('day-select');
        const startTime = document.getElementById('start-time');
        const endTime = document.getElementById('end-time');
        const freeTimesList = document.getElementById('free-times-list');
        const activitySuggestions = document.getElementById('activity-suggestions');
        const noSuggestions = document.getElementById('no-suggestions');
        const plannedActivitiesList = document.getElementById('planned-activities-list');
        const noPlannedActivities = document.getElementById('no-activities');
        const weeklyProgressBar = document.getElementById('weekly-progress-bar');
        const weeklyProgressText = document.getElementById('weekly-progress-text');
        const completedActivitiesCount = document.getElementById('completed-count');
        const totalActivitiesCount = document.getElementById('total-count');

        console.log('Elementos encontrados:');
        console.log('- freeTimeForm:', !!freeTimeForm);
        console.log('- freeTimesList:', !!freeTimesList);
        console.log('- activitySuggestions:', !!activitySuggestions);
        console.log('- plannedActivitiesList:', !!plannedActivitiesList);

        if (!freeTimeForm) {
            console.error('Formulário free-time-form não encontrado!');
            return;
        }

        // Banco de sugestões de atividades com duração em minutos
        const activityDatabase = [
            { name: 'Fazer caminhada', duration: 30, category: 'esporte' },
            { name: 'Ler um livro', duration: 60, category: 'leitura' },
            { name: 'Assistir um documentário', duration: 90, category: 'outro' },
            { name: 'Organizar o espaço de trabalho', duration: 45, category: 'outro' },
            { name: 'Plantar algo', duration: 40, category: 'natureza' },
            { name: 'Meditar', duration: 20, category: 'meditacao' },
            { name: 'Fazer yoga', duration: 45, category: 'esporte' },
            { name: 'Cozinhar uma receita nova', duration: 60, category: 'outro' },
            { name: 'Desenhar ou pintar', duration: 50, category: 'arte' },
            { name: 'Tocar um instrumento', duration: 40, category: 'arte' },
            { name: 'Fazer alongamento', duration: 15, category: 'esporte' },
            { name: 'Escrever no diário', duration: 25, category: 'outro' },
            { name: 'Ligar para um amigo', duration: 30, category: 'social' },
            { name: 'Fazer exercícios em casa', duration: 45, category: 'esporte' },
            { name: 'Organizar fotos antigas', duration: 60, category: 'outro' },
            { name: 'Fazer jardinagem', duration: 50, category: 'natureza' },
            { name: 'Aprender algo novo offline', duration: 60, category: 'outro' },
            { name: 'Fazer artesanato', duration: 55, category: 'arte' },
            { name: 'Passear no parque', duration: 40, category: 'natureza' }
        ];

        const dayNames = {
            'segunda': 'Segunda-feira',
            'terca': 'Terça-feira',
            'quarta': 'Quarta-feira',
            'quinta': 'Quinta-feira',
            'sexta': 'Sexta-feira',
            'sabado': 'Sábado',
            'domingo': 'Domingo'
        };

        // Adicionar horário livre
        freeTimeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const day = daySelect.value;
            const start = startTime.value;
            const end = endTime.value;

            if (!day || !start || !end) {
                openAlert('Por favor, preencha todos os campos.');
                return;
            }

            if (start >= end) {
                openAlert('O horário de início deve ser anterior ao horário de fim.');
                return;
            }

            const freeTimes = loadFreeTimes();
            freeTimes.push({ id: Date.now(), day, start, end });
            saveFreeTimes(freeTimes);

            // Limpar form
            daySelect.value = '';
            startTime.value = '';
            endTime.value = '';

            renderFreeTimes();
            generateSuggestions();
        });

        // Carregar horários livres
        function loadFreeTimes() {
            return JSON.parse(localStorage.getItem(KEYS.FREE_TIMES) || '[]');
        }

        // Salvar horários livres
        function saveFreeTimes(times) {
            localStorage.setItem(KEYS.FREE_TIMES, JSON.stringify(times));
        }

        // Renderizar lista de horários
        function renderFreeTimes() {
            const freeTimes = loadFreeTimes();
            
            if (freeTimes.length === 0) {
                freeTimesList.innerHTML = '<p class="text-sm text-secondary italic">Nenhum horário adicionado ainda.</p>';
                return;
            }

            freeTimesList.innerHTML = freeTimes.map(time => `
                <div class="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <div class="flex items-center gap-3">
                        <i class="bi bi-calendar-event text-primary text-lg"></i>
                        <div>
                            <p class="text-sm font-medium text-gray-900">${dayNames[time.day]}</p>
                            <p class="text-xs text-gray-600">${time.start} às ${time.end}</p>
                        </div>
                    </div>
                    <button class="delete-free-time text-red-500 hover:text-red-700 transition-colors" data-id="${time.id}">
                        <i class="bi bi-trash text-lg"></i>
                    </button>
                </div>
            `).join('');

            // Event listeners para deletar
            document.querySelectorAll('.delete-free-time').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.dataset.id);
                    deleteFreeTimes(id);
                });
            });
        }

        // Deletar horário livre
        function deleteFreeTimes(id) {
            const removeTimeModal = document.getElementById('remove-time-confirm-modal');
            const cancelRemoveTimeBtn = document.getElementById('cancel-remove-time-btn');
            const confirmRemoveTimeBtn = document.getElementById('confirm-remove-time-btn');

            if (removeTimeModal) {
                removeTimeModal.classList.remove('hidden');

                // Handler para cancelar
                const cancelHandler = () => {
                    removeTimeModal.classList.add('hidden');
                    cancelRemoveTimeBtn.removeEventListener('click', cancelHandler);
                    confirmRemoveTimeBtn.removeEventListener('click', confirmHandler);
                };

                // Handler para confirmar
                const confirmHandler = () => {
                    removeTimeModal.classList.add('hidden');
                    
                    let freeTimes = loadFreeTimes();
                    freeTimes = freeTimes.filter(time => time.id !== id);
                    saveFreeTimes(freeTimes);
                    renderFreeTimes();
                    generateSuggestions();

                    cancelRemoveTimeBtn.removeEventListener('click', cancelHandler);
                    confirmRemoveTimeBtn.removeEventListener('click', confirmHandler);
                };

                // Adicionar listeners
                if (cancelRemoveTimeBtn) {
                    cancelRemoveTimeBtn.addEventListener('click', cancelHandler);
                }

                if (confirmRemoveTimeBtn) {
                    confirmRemoveTimeBtn.addEventListener('click', confirmHandler);
                }

                // Fechar ao clicar no overlay
                const overlay = removeTimeModal.querySelector('.modal-overlay');
                if (overlay) {
                    const overlayHandler = () => {
                        removeTimeModal.classList.add('hidden');
                        overlay.removeEventListener('click', overlayHandler);
                        cancelRemoveTimeBtn.removeEventListener('click', cancelHandler);
                        confirmRemoveTimeBtn.removeEventListener('click', confirmHandler);
                    };
                    overlay.addEventListener('click', overlayHandler);
                }
            }
        }

        // Calcular tempo disponível total em minutos
        function calculateAvailableTime() {
            const freeTimes = loadFreeTimes();
            let totalMinutes = 0;

            freeTimes.forEach(time => {
                const [startHour, startMin] = time.start.split(':').map(Number);
                const [endHour, endMin] = time.end.split(':').map(Number);
                const minutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
                totalMinutes += minutes;
            });

            return totalMinutes;
        }

        // Gerar sugestões de atividades
        function generateSuggestions() {
            const availableTime = calculateAvailableTime();
            
            if (availableTime === 0) {
                activitySuggestions.classList.add('hidden');
                noSuggestions.classList.remove('hidden');
                return;
            }

            activitySuggestions.classList.remove('hidden');
            noSuggestions.classList.add('hidden');

            // Filtrar atividades que cabem no tempo disponível
            const suitableActivities = activityDatabase.filter(activity => 
                activity.duration <= availableTime
            );

            // Embaralhar e pegar 6 sugestões
            const shuffled = suitableActivities.sort(() => Math.random() - 0.5).slice(0, 6);

            activitySuggestions.innerHTML = shuffled.map(activity => `
                <div class="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200 hover:shadow-md transition-all">
                    <div class="flex justify-between items-start mb-2">
                        <h5 class="font-semibold text-gray-900 text-sm">${activity.name}</h5>
                        <span class="text-xs bg-primary text-white px-2 py-1 rounded-full">${activity.duration}min</span>
                    </div>
                    <p class="text-xs text-gray-600 mb-3">Categoria: ${getCategoryName(activity.category)}</p>
                    <button class="add-to-plan-btn w-full bg-primary text-white py-2 rounded-lg hover:bg-green-700 transition-all text-xs font-medium" 
                            data-activity='${JSON.stringify(activity)}'>
                        <i class="bi bi-plus-circle mr-1"></i>Adicionar ao Plano
                    </button>
                </div>
            `).join('');

            // Event listeners para adicionar atividade
            document.querySelectorAll('.add-to-plan-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const activity = JSON.parse(this.dataset.activity);
                    addActivityToPlan(activity);
                });
            });
        }

        // Obter nome da categoria
        function getCategoryName(category) {
            const names = {
                'esporte': 'Esporte',
                'leitura': 'Leitura',
                'natureza': 'Natureza',
                'arte': 'Arte',
                'social': 'Social',
                'meditacao': 'Meditação',
                'outro': 'Outro'
            };
            return names[category] || category;
        }

        // Adicionar atividade ao plano
        function addActivityToPlan(activity) {
            console.log('🎯 Adicionando atividade ao plano:', activity);
            const activities = loadPlannedActivities();
            console.log('📋 Atividades atuais:', activities);
            
            // Verificar se já existe
            const exists = activities.some(a => a.name === activity.name && a.status !== 'completed');
            if (exists) {
                alert('Esta atividade já está no seu plano!');
                return;
            }

            const newActivity = {
                id: Date.now(),
                name: activity.name,
                duration: activity.duration,
                category: activity.category,
                status: 'planned', 
                addedAt: new Date().toISOString()
            };

            console.log('✨ Nova atividade criada:', newActivity);
            activities.push(newActivity);
            savePlannedActivities(activities);
            console.log('💾 Atividades salvas:', activities);
            console.log('📍 Chamando renderPlannedActivities...');
            renderPlannedActivities();
            updatePlanningProgress();
            console.log('✅ Atividade adicionada com sucesso!');
        }

        // Carregar atividades planejadas
        function loadPlannedActivities() {
            return JSON.parse(localStorage.getItem(KEYS.PLANNED_ACTIVITIES) || '[]');
        }

        // Salvar atividades planejadas
        function savePlannedActivities(activities) {
            localStorage.setItem(KEYS.PLANNED_ACTIVITIES, JSON.stringify(activities));
        }

        // Renderizar atividades planejadas
        function renderPlannedActivities() {
            console.log('🎨 RENDERIZANDO ATIVIDADES PLANEJADAS');
            const activities = loadPlannedActivities();
            console.log('📊 Total de atividades:', activities.length);
            console.log('📋 Atividades:', activities);
            
            console.log('🔍 Elemento plannedActivitiesList:', plannedActivitiesList);
            console.log('🔍 Elemento noPlannedActivities:', noPlannedActivities);
            
            if (activities.length === 0) {
                console.log('❌ Nenhuma atividade, mostrando mensagem vazia');
                if (plannedActivitiesList) plannedActivitiesList.classList.add('hidden');
                if (noPlannedActivities) noPlannedActivities.classList.remove('hidden');
                return;
            }

            console.log('✅ Tem atividades, renderizando...');
            if (plannedActivitiesList) plannedActivitiesList.classList.remove('hidden');
            if (noPlannedActivities) noPlannedActivities.classList.add('hidden');

            const grouped = {
                planned: activities.filter(a => a.status === 'planned'),
                inProgress: activities.filter(a => a.status === 'in-progress'),
                completed: activities.filter(a => a.status === 'completed')
            };

            let html = '';

            // Atividades Planejadas
            if (grouped.planned.length > 0) {
                html += '<div class="mb-4"><h5 class="text-sm font-semibold text-gray-700 mb-2 flex items-center"><i class="bi bi-circle text-blue-500 mr-2"></i>Planejadas</h5>';
                html += grouped.planned.map(activity => createActivityCard(activity)).join('');
                html += '</div>';
            }

            // Atividades Em Andamento
            if (grouped.inProgress.length > 0) {
                html += '<div class="mb-4"><h5 class="text-sm font-semibold text-gray-700 mb-2 flex items-center"><i class="bi bi-play-circle-fill text-yellow-500 mr-2"></i>Em Andamento</h5>';
                html += grouped.inProgress.map(activity => createActivityCard(activity)).join('');
                html += '</div>';
            }

            // Atividades Concluídas
            if (grouped.completed.length > 0) {
                html += '<div class="mb-4"><h5 class="text-sm font-semibold text-gray-700 mb-2 flex items-center"><i class="bi bi-check-circle-fill text-green-500 mr-2"></i>Concluídas</h5>';
                html += grouped.completed.map(activity => createActivityCard(activity)).join('');
                html += '</div>';
            }

            console.log('📝 HTML gerado:', html.substring(0, 200) + '...');
            plannedActivitiesList.innerHTML = html;
            console.log('✅ HTML inserido no DOM');

            // Event listeners
            document.querySelectorAll('.start-activity-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.dataset.id);
                    startActivity(id);
                });
            });

            document.querySelectorAll('.complete-activity-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.dataset.id);
                    completeActivity(id);
                });
            });

            document.querySelectorAll('.uncomplete-activity-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.dataset.id);
                    uncompleteActivity(id);
                });
            });

            document.querySelectorAll('.delete-activity-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.dataset.id);
                    deleteActivity(id);
                });
            });
        }

        // Criar card de atividade
        function createActivityCard(activity) {
            const statusColors = {
                'planned': 'bg-blue-50 border-blue-200',
                'in-progress': 'bg-yellow-50 border-yellow-200',
                'completed': 'bg-green-50 border-green-200'
            };

            const statusIcons = {
                'planned': 'bi-circle',
                'in-progress': 'bi-play-circle-fill',
                'completed': 'bi-check-circle-fill'
            };

            let actions = '';
            if (activity.status === 'planned') {
                actions = `<button class="start-activity-btn flex-1 bg-yellow-500 text-white py-2 rounded-lg hover:bg-yellow-600 transition-all text-xs font-medium" data-id="${activity.id}">
                    <i class="bi bi-play-fill mr-1"></i>Fazer Atividade
                </button>`;
            } else if (activity.status === 'in-progress') {
                actions = `<button class="complete-activity-btn flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-all text-xs font-medium" data-id="${activity.id}">
                    <i class="bi bi-check-lg mr-1"></i>Concluir
                </button>`;
            } else if (activity.status === 'completed') {
                actions = `<button class="uncomplete-activity-btn flex-1 bg-gray-400 text-white py-2 rounded-lg hover:bg-gray-500 transition-all text-xs font-medium" data-id="${activity.id}">
                    <i class="bi bi-arrow-counterclockwise mr-1"></i>Desmarcar
                </button>`;
            }

            return `
                <div class="p-3 rounded-lg border ${statusColors[activity.status]} mb-2">
                    <div class="flex justify-between items-start mb-2">
                        <div class="flex-1">
                            <div class="flex items-center gap-2 mb-1">
                                <i class="bi ${statusIcons[activity.status]} text-sm"></i>
                                <h6 class="font-semibold text-sm text-gray-900">${activity.name}</h6>
                            </div>
                            <p class="text-xs text-gray-600">
                                ${activity.duration} minutos • ${getCategoryName(activity.category)}
                            </p>
                        </div>
                        <button class="delete-activity-btn text-red-500 hover:text-red-700 ml-2" data-id="${activity.id}">
                            <i class="bi bi-trash text-sm"></i>
                        </button>
                    </div>
                    ${actions ? `<div class="flex gap-2">${actions}</div>` : ''}
                </div>
            `;
        }

        // Iniciar atividade
        function startActivity(id) {
            let activities = loadPlannedActivities();
            const activity = activities.find(a => a.id === id);
            if (!activity) return;

            activity.status = 'in-progress';
            activity.startedAt = new Date().toISOString();
            savePlannedActivities(activities);
            renderPlannedActivities();
        }

        // Concluir atividade
        function completeActivity(id) {
            let activities = loadPlannedActivities();
            const activity = activities.find(a => a.id === id);
            if (!activity) return;

            activity.status = 'completed';
            activity.completedAt = new Date().toISOString();
            savePlannedActivities(activities);
            
            // Salvar atividade para publicação futura
            saveCompletedActivityForPost(activity);
            
            // Atualizar perfil do usuário
            updateUserProfile(activity);
            
            renderPlannedActivities();
            updatePlanningProgress();
        }

        // Desmarcar atividade concluída
        function uncompleteActivity(id) {
            let activities = loadPlannedActivities();
            const activity = activities.find(a => a.id === id);
            if (!activity) return;

            // Remover estatísticas do perfil antes de desmarcar
            removeActivityFromProfile(activity);
            
            // Remover da lista de atividades para publicação
            removeCompletedActivityForPost(activity.id);
            
            activity.status = 'planned';
            delete activity.completedAt;
            savePlannedActivities(activities);
            
            // Atualizar progresso semanal no perfil
            updateProfileWeeklyProgress();
            
            // Disparar evento de atualização do perfil
            window.dispatchEvent(new CustomEvent('profileUpdated'));
            
            renderPlannedActivities();
            updatePlanningProgress();
        }

        // Deletar atividade
        function deleteActivity(id) {
            const removeActivityModal = document.getElementById('remove-activity-confirm-modal');
            const cancelRemoveActivityBtn = document.getElementById('cancel-remove-activity-btn');
            const confirmRemoveActivityBtn = document.getElementById('confirm-remove-activity-btn');

            if (removeActivityModal) {
                removeActivityModal.classList.remove('hidden');

                // Handler para cancelar
                const cancelHandler = () => {
                    removeActivityModal.classList.add('hidden');
                    cancelRemoveActivityBtn.removeEventListener('click', cancelHandler);
                    confirmRemoveActivityBtn.removeEventListener('click', confirmHandler);
                };

                // Handler para confirmar
                const confirmHandler = () => {
                    removeActivityModal.classList.add('hidden');
                    
                    let activities = loadPlannedActivities();
                    const activityToDelete = activities.find(a => a.id === id);
                    
                    // Se a atividade estava concluída, remover do perfil e da lista de publicações
                    if (activityToDelete && activityToDelete.status === 'completed') {
                        removeActivityFromProfile(activityToDelete);
                        removeCompletedActivityForPost(id);
                    }
                    
                    activities = activities.filter(a => a.id !== id);
                    savePlannedActivities(activities);
                    renderPlannedActivities();
                    updatePlanningProgress();
                    
                    // Disparar evento para atualizar perfil
                    window.dispatchEvent(new Event('profileUpdated'));

                    cancelRemoveActivityBtn.removeEventListener('click', cancelHandler);
                    confirmRemoveActivityBtn.removeEventListener('click', confirmHandler);
                };

                // Adicionar listeners
                if (cancelRemoveActivityBtn) {
                    cancelRemoveActivityBtn.addEventListener('click', cancelHandler);
                }

                if (confirmRemoveActivityBtn) {
                    confirmRemoveActivityBtn.addEventListener('click', confirmHandler);
                }

                // Fechar ao clicar no overlay
                const overlay = removeActivityModal.querySelector('.modal-overlay');
                if (overlay) {
                    const overlayHandler = () => {
                        removeActivityModal.classList.add('hidden');
                        overlay.removeEventListener('click', overlayHandler);
                        cancelRemoveActivityBtn.removeEventListener('click', cancelHandler);
                        confirmRemoveActivityBtn.removeEventListener('click', confirmHandler);
                    };
                    overlay.addEventListener('click', overlayHandler);
                }
            }
        }
        
        // Remover atividade da lista de publicações
        function removeCompletedActivityForPost(activityId) {
            let completedActivities = JSON.parse(localStorage.getItem(`completed_activities_${currentUser}`) || '[]');
            completedActivities = completedActivities.filter(a => a.activityId !== activityId);
            localStorage.setItem(`completed_activities_${currentUser}`, JSON.stringify(completedActivities));
            console.log('🗑️ Atividade removida da lista de publicações');
        }
        
        // Remover atividade concluída do perfil ao excluir
        function removeActivityFromProfile(activity) {
            const userData = JSON.parse(localStorage.getItem(`user_data_${currentUser}`) || '{}');
            
            // Decrementar total de atividades
            if (userData.totalActivities && userData.totalActivities > 0) {
                userData.totalActivities -= 1;
            }
            
            // Subtrair horas desconectadas (converter minutos para horas)
            const hours = activity.duration / 60;
            if (userData.totalHours && userData.totalHours >= hours) {
                userData.totalHours -= hours;
            }
            
            localStorage.setItem(`user_data_${currentUser}`, JSON.stringify(userData));
            console.log('✅ Atividade removida do perfil:', activity.name);
        }

        // Atualizar progresso semanal do planejamento
        function updatePlanningProgress() {
            const activities = loadPlannedActivities();
            const total = activities.length;
            const completed = activities.filter(a => a.status === 'completed').length;
            const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

            if (weeklyProgressBar) {
                weeklyProgressBar.style.width = percentage + '%';
            }
            if (weeklyProgressText) {
                weeklyProgressText.textContent = percentage + '%';
            }
            if (completedActivitiesCount) {
                completedActivitiesCount.textContent = completed;
            }
            if (totalActivitiesCount) {
                totalActivitiesCount.textContent = total;
            }
            
            // Atualizar também o progresso semanal no perfil
            updateProfileWeeklyProgress();
            
            // Salvar progresso no localStorage
            localStorage.setItem(`weekly_progress_${currentUser}`, JSON.stringify({
                total: total,
                completed: completed,
                percentage: percentage
            }));
        }
        
        // Salvar atividade concluída para publicação futura
        function saveCompletedActivityForPost(activity) {
            const completedActivities = JSON.parse(localStorage.getItem(`completed_activities_${currentUser}`) || '[]');
            
            const activityRecord = {
                id: Date.now(),
                activityId: activity.id,
                name: activity.name,
                duration: activity.duration,
                category: activity.category,
                day: activity.day,
                completedAt: activity.completedAt || new Date().toISOString(),
                userName: currentUser,
                published: false
            };
            
            completedActivities.push(activityRecord);
            localStorage.setItem(`completed_activities_${currentUser}`, JSON.stringify(completedActivities));
            console.log('✅ Atividade salva para publicação:', activityRecord);
        }

        // Atualizar perfil do usuário ao concluir atividade
        function updateUserProfile(activity) {
            const userData = JSON.parse(localStorage.getItem(`user_data_${currentUser}`) || '{}');
            
            // Incrementar total de atividades
            userData.totalActivities = (userData.totalActivities || 0) + 1;
            
            // Somar horas desconectadas (converter minutos para horas)
            const hours = activity.duration / 60;
            userData.totalHours = (userData.totalHours || 0) + hours;
            
            // Atualizar sequência de dias
            const today = new Date().toDateString();
            const lastActivity = userData.lastActivityDate;
            
            if (lastActivity) {
                const lastDate = new Date(lastActivity);
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                
                if (lastDate.toDateString() === yesterday.toDateString() || lastDate.toDateString() === today) {
                    // Continua a sequência
                    if (lastDate.toDateString() !== today) {
                        userData.streakDays = (userData.streakDays || 1) + 1;
                    }
                } else {
                    // Quebra a sequência
                    userData.streakDays = 1;
                }
            } else {
                userData.streakDays = 1;
            }
            
            userData.lastActivityDate = today;
            localStorage.setItem(`user_data_${currentUser}`, JSON.stringify(userData));
            
            // Atualizar progresso semanal no perfil por dia
            updateProfileWeeklyProgress(activity);
            
            // Disparar evento para atualizar página de perfil
            window.dispatchEvent(new Event('profileUpdated'));
        }
        
        // Atualizar progresso semanal no perfil baseado nas atividades planejadas
        function updateProfileWeeklyProgress(activity) {
            console.log('📊 Atualizando progresso semanal no perfil...');
            
            const activities = loadPlannedActivities();
            const profileProgress = {};
            
            // Mapeamento de dias
            const dayMap = {
                'segunda': 'seg',
                'terca': 'ter',
                'quarta': 'qua',
                'quinta': 'qui',
                'sexta': 'sex',
                'sabado': 'sab',
                'domingo': 'dom'
            };
            
            // Calcular progresso para CADA dia da semana
            Object.keys(dayMap).forEach(dayKey => {
                const mappedDay = dayMap[dayKey];
                const dayActivities = activities.filter(a => a.day === dayKey);
                const dayCompleted = dayActivities.filter(a => a.status === 'completed').length;
                const dayTotal = dayActivities.length;
                const dayPercentage = dayTotal > 0 ? Math.round((dayCompleted / dayTotal) * 100) : 0;
                
                // Salvar no objeto de progresso
                profileProgress[mappedDay] = dayPercentage;
                
                // Atualizar visualmente se os elementos existirem
                const progressBar = document.querySelector(`[data-day="${mappedDay}"]`);
                const progressText = document.querySelector(`[data-day-text="${mappedDay}"]`);
                
                if (progressBar) {
                    progressBar.style.width = dayPercentage + '%';
                    console.log(`✅ ${dayKey} (${mappedDay}): ${dayPercentage}% (${dayCompleted}/${dayTotal})`);
                }
                if (progressText) {
                    progressText.textContent = dayPercentage + '%';
                }
            });
            
            // Salvar todo o progresso no localStorage
            localStorage.setItem(`profile_weekly_progress_${currentUser}`, JSON.stringify(profileProgress));
            console.log('💾 Progresso salvo:', profileProgress);
        }

        // Inicialização
        console.log('Renderizando horários livres...');
        renderFreeTimes();
        console.log('Gerando sugestões...');
        generateSuggestions();
        console.log('Renderizando atividades planejadas...');
        renderPlannedActivities();
        console.log('Atualizando progresso semanal...');
        updatePlanningProgress();
        console.log('=== PLANEJAMENTO SEMANAL INICIALIZADO COM SUCESSO ===');

        // Listener para quando a página de planejamento ficar visível
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if ((mutation.target.id === 'rotina-page' || mutation.target.id === 'planejamento-page') && 
                    !mutation.target.classList.contains('hidden-page')) {
                    console.log('Página de planejamento visível, atualizando...');
                    renderFreeTimes();
                    generateSuggestions();
                    renderPlannedActivities();
                    updatePlanningProgress();
                }
            });
        });

        const planejamentoPage = document.getElementById('planejamento-page');
        const rotinaPage = document.getElementById('rotina-page');
        
        if (planejamentoPage) {
            console.log('Observer configurado para planejamento-page');
            observer.observe(planejamentoPage, {
                attributes: true,
                attributeFilter: ['class']
            });
        }
        
        if (rotinaPage) {
            console.log('Observer também configurado para rotina-page');
            observer.observe(rotinaPage, {
                attributes: true,
                attributeFilter: ['class']
            });
        }
        
        if (!planejamentoPage && !rotinaPage) {
            console.error('Nenhuma página de planejamento encontrada!');
        }

        // Listener adicional para quando a página for aberta manualmente
        document.addEventListener('planejamentoPageOpened', () => {
            console.log('🎯 Evento planejamentoPageOpened disparado!');
            renderFreeTimes();
            generateSuggestions();
            renderPlannedActivities();
            updatePlanningProgress();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initWeeklyPlanning);
    } else {
        initWeeklyPlanning();
    }
})();



//14. PLANEJAMENTO SEMANAL - ABA MINHAS METAS


(function setupMetasPlanning() {
    console.log('=== INICIANDO PLANEJAMENTO METAS ===');

    function initMetasPlanning() {
        console.log('🎯 initMetasPlanning chamado!');
        
        const freeTimeForm = document.getElementById('metas-free-time-form');
        const daySelect = document.getElementById('metas-day-select');
        const startTime = document.getElementById('metas-start-time');
        const endTime = document.getElementById('metas-end-time');
        const freeTimesList = document.getElementById('metas-free-times-list');
        const activitySuggestions = document.getElementById('metas-activity-suggestions');
        const noSuggestions = document.getElementById('metas-no-suggestions');
        const plannedActivitiesList = document.getElementById('metas-planned-activities-list');
        const noPlannedActivities = document.getElementById('metas-no-activities');
        const weeklyProgressBar = document.getElementById('metas-weekly-progress-bar');
        const weeklyProgressText = document.getElementById('metas-weekly-progress-text');
        const completedActivitiesCount = document.getElementById('metas-completed-count');
        const totalActivitiesCount = document.getElementById('metas-total-count');

        console.log('Elementos encontrados:');
        console.log('- freeTimeForm:', !!freeTimeForm);
        console.log('- freeTimesList:', !!freeTimesList);
        console.log('- activitySuggestions:', !!activitySuggestions);
        console.log('- plannedActivitiesList:', !!plannedActivitiesList);

        if (!freeTimeForm) {
            console.error('❌ Formulário metas-free-time-form não encontrado!');
            return;
        }

        // Banco de sugestões de atividades com duração em minutos
        const activityDatabase = [
            { name: 'Fazer caminhada', duration: 30, category: 'esporte' },
            { name: 'Ler um livro', duration: 60, category: 'leitura' },
            { name: 'Assistir um documentário', duration: 90, category: 'outro' },
            { name: 'Organizar o espaço de trabalho', duration: 45, category: 'outro' },
            { name: 'Plantar algo', duration: 40, category: 'natureza' },
            { name: 'Meditar', duration: 20, category: 'meditacao' },
            { name: 'Fazer yoga', duration: 45, category: 'esporte' },
            { name: 'Cozinhar uma receita nova', duration: 60, category: 'outro' },
            { name: 'Desenhar ou pintar', duration: 50, category: 'arte' },
            { name: 'Tocar um instrumento', duration: 40, category: 'arte' },
            { name: 'Fazer alongamento', duration: 15, category: 'esporte' },
            { name: 'Escrever diário', duration: 30, category: 'leitura' },
            { name: 'Fazer exercícios físicos', duration: 60, category: 'esporte' },
            { name: 'Visitar um parque', duration: 90, category: 'natureza' },
            { name: 'Fazer artesanato', duration: 50, category: 'arte' },
            { name: 'Conversar com amigos', duration: 45, category: 'outro' },
            { name: 'Aprender algo novo', duration: 60, category: 'leitura' },
            { name: 'Fazer voluntariado', duration: 120, category: 'outro' },
            { name: 'Praticar respiração consciente', duration: 10, category: 'meditacao' }
        ];

        const userEmail = localStorage.getItem('current_user_email');
        if (!userEmail) {
            console.error('Usuário não logado!');
            return;
        }

        const FREE_TIMES_KEY = `metas_weekly_free_times_${userEmail}`;
        const PLANNED_ACTIVITIES_KEY = `metas_planned_activities_${userEmail}`;

        // Adicionar horário livre
        freeTimeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const day = daySelect.value;
            const start = startTime.value;
            const end = endTime.value;

            if (!day || !start || !end) {
                openAlert('Por favor, preencha todos os campos.');
                return;
            }

            if (start >= end) {
                openAlert('O horário de início deve ser antes do horário de fim!');
                return;
            }

            const freeTime = { day, start, end, id: Date.now() };
            
            let freeTimes = JSON.parse(localStorage.getItem(FREE_TIMES_KEY)) || [];
            freeTimes.push(freeTime);
            localStorage.setItem(FREE_TIMES_KEY, JSON.stringify(freeTimes));

            daySelect.value = '';
            startTime.value = '';
            endTime.value = '';

            renderFreeTimes();
            generateSuggestions();
        });

        // Renderizar horários livres
        function renderFreeTimes() {
            const freeTimes = JSON.parse(localStorage.getItem(FREE_TIMES_KEY)) || [];
            
            if (freeTimes.length === 0) {
                freeTimesList.innerHTML = '';
                return;
            }

            const dayNames = {
                'segunda': 'Segunda-feira',
                'terca': 'Terça-feira',
                'quarta': 'Quarta-feira',
                'quinta': 'Quinta-feira',
                'sexta': 'Sexta-feira',
                'sabado': 'Sábado',
                'domingo': 'Domingo'
            };

            freeTimesList.innerHTML = freeTimes.map(ft => `
                <div class="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <span class="text-sm text-gray-700">
                        <strong>${dayNames[ft.day]}</strong>: ${ft.start} às ${ft.end}
                    </span>
                    <button onclick="window.removeMetasFreeTime(${ft.id})" class="text-red-500 hover:text-red-700">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            `).join('');
        }

        // Remover horário livre
        window.removeMetasFreeTime = function(id) {
            let freeTimes = JSON.parse(localStorage.getItem(FREE_TIMES_KEY)) || [];
            freeTimes = freeTimes.filter(ft => ft.id !== id);
            localStorage.setItem(FREE_TIMES_KEY, JSON.stringify(freeTimes));
            renderFreeTimes();
            generateSuggestions();
        };

        // Gerar sugestões baseadas no tempo disponível
        function generateSuggestions() {
            const freeTimes = JSON.parse(localStorage.getItem(FREE_TIMES_KEY)) || [];
            
            if (freeTimes.length === 0) {
                activitySuggestions.classList.add('hidden');
                noSuggestions.classList.remove('hidden');
                return;
            }

            activitySuggestions.classList.remove('hidden');
            noSuggestions.classList.add('hidden');

            const totalMinutes = freeTimes.reduce((acc, ft) => {
                const [startH, startM] = ft.start.split(':').map(Number);
                const [endH, endM] = ft.end.split(':').map(Number);
                const duration = (endH * 60 + endM) - (startH * 60 + startM);
                return acc + duration;
            }, 0);

            const maxDuration = Math.max(...freeTimes.map(ft => {
                const [startH, startM] = ft.start.split(':').map(Number);
                const [endH, endM] = ft.end.split(':').map(Number);
                return (endH * 60 + endM) - (startH * 60 + startM);
            }));

            const suitableActivities = activityDatabase.filter(act => act.duration <= maxDuration);

            if (suitableActivities.length === 0) {
                activitySuggestions.innerHTML = '<p class="text-sm text-gray-500 col-span-2">Adicione mais tempo livre para ver sugestões.</p>';
                return;
            }

            const categoryIcons = {
                'esporte': 'bi-lightning-charge',
                'leitura': 'bi-book',
                'natureza': 'bi-tree',
                'meditacao': 'bi-peace',
                'arte': 'bi-palette',
                'outro': 'bi-star'
            };

            const categoryColors = {
                'esporte': 'bg-blue-50 border-blue-200',
                'leitura': 'bg-purple-50 border-purple-200',
                'natureza': 'bg-green-50 border-green-200',
                'meditacao': 'bg-yellow-50 border-yellow-200',
                'arte': 'bg-pink-50 border-pink-200',
                'outro': 'bg-gray-50 border-gray-200'
            };

            activitySuggestions.innerHTML = suitableActivities.slice(0, 6).map(act => `
                <div class="border ${categoryColors[act.category]} rounded-lg p-3">
                    <div class="flex items-start justify-between mb-2">
                        <h5 class="font-semibold text-sm text-gray-800">
                            <i class="bi ${categoryIcons[act.category]} mr-1"></i>${act.name}
                        </h5>
                        <span class="text-xs bg-white px-2 py-1 rounded-full text-gray-600">${act.duration} min</span>
                    </div>
                    <button onclick="window.addMetasActivityToPlan('${act.name}', ${act.duration}, '${act.category}')" 
                            class="w-full text-xs bg-primary text-white py-1.5 rounded-lg hover:bg-green-700 transition-all">
                        <i class="bi bi-plus-circle mr-1"></i>Adicionar ao Plano
                    </button>
                </div>
            `).join('');
        }

        // Adicionar atividade ao plano
        window.addMetasActivityToPlan = function(name, duration, category) {
            const plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            
            const exists = plannedActivities.find(act => act.name === name && act.status !== 'completed');
            if (exists) {
                alert('Esta atividade já está no seu plano!');
                return;
            }

            const activity = {
                id: Date.now(),
                name,
                duration,
                category,
                status: 'planned',
                addedAt: new Date().toISOString()
            };

            plannedActivities.push(activity);
            localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(plannedActivities));
            
            renderPlannedActivities();
            updateMetasProgress();
        };

        // Renderizar atividades planejadas
        function renderPlannedActivities() {
            const plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            
            if (plannedActivities.length === 0) {
                plannedActivitiesList.classList.add('hidden');
                noPlannedActivities.classList.remove('hidden');
                return;
            }

            plannedActivitiesList.classList.remove('hidden');
            noPlannedActivities.classList.add('hidden');

            const planned = plannedActivities.filter(a => a.status === 'planned');
            const inProgress = plannedActivities.filter(a => a.status === 'in-progress');
            const completed = plannedActivities.filter(a => a.status === 'completed');

            let html = '';

            if (planned.length > 0) {
                html += '<div class="mb-4"><h5 class="text-xs font-semibold text-gray-500 uppercase mb-2">📋 Planejadas</h5>';
                html += planned.map(act => renderActivityCard(act)).join('');
                html += '</div>';
            }

            if (inProgress.length > 0) {
                html += '<div class="mb-4"><h5 class="text-xs font-semibold text-gray-500 uppercase mb-2">⏳ Em Andamento</h5>';
                html += inProgress.map(act => renderActivityCard(act)).join('');
                html += '</div>';
            }

            if (completed.length > 0) {
                html += '<div><h5 class="text-xs font-semibold text-gray-500 uppercase mb-2">✅ Concluídas</h5>';
                html += completed.map(act => renderActivityCard(act)).join('');
                html += '</div>';
            }

            plannedActivitiesList.innerHTML = html;
        }

        function renderActivityCard(activity) {
            const statusColors = {
                'planned': 'bg-gray-50 border-gray-200',
                'in-progress': 'bg-yellow-50 border-yellow-300',
                'completed': 'bg-green-50 border-green-300'
            };

            const statusIcons = {
                'planned': 'bi-circle',
                'in-progress': 'bi-arrow-repeat',
                'completed': 'bi-check-circle-fill'
            };

            const categoryIcons = {
                'esporte': 'bi-lightning-charge',
                'leitura': 'bi-book',
                'natureza': 'bi-tree',
                'meditacao': 'bi-peace',
                'arte': 'bi-palette',
                'outro': 'bi-star'
            };

            let buttons = '';
            if (activity.status === 'planned') {
                buttons = `
                    <button onclick="window.startMetasActivity(${activity.id})" class="text-xs bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600">
                        Iniciar
                    </button>
                    <button onclick="window.removeMetasActivity(${activity.id})" class="text-xs text-red-500 hover:text-red-700">
                        <i class="bi bi-trash"></i>
                    </button>
                `;
            } else if (activity.status === 'in-progress') {
                buttons = `
                    <button onclick="window.completeMetasActivity(${activity.id})" class="text-xs bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600">
                        Concluir
                    </button>
                `;
            } else if (activity.status === 'completed') {
                buttons = `<span class="text-xs text-green-600 font-semibold">✓ Completa</span>`;
            }

            return `
                <div class="border ${statusColors[activity.status]} rounded-lg p-3 flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <i class="bi ${statusIcons[activity.status]} text-lg"></i>
                        <div>
                            <p class="text-sm font-semibold text-gray-800">
                                <i class="bi ${categoryIcons[activity.category]} mr-1"></i>${activity.name}
                            </p>
                            <p class="text-xs text-gray-500">${activity.duration} minutos</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        ${buttons}
                    </div>
                </div>
            `;
        }

        // Iniciar atividade
        window.startMetasActivity = function(id) {
            let plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            const activity = plannedActivities.find(a => a.id === id);
            if (activity) {
                activity.status = 'in-progress';
                activity.startedAt = new Date().toISOString();
                localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(plannedActivities));
                renderPlannedActivities();
            }
        };

        // Concluir atividade
        window.completeMetasActivity = function(id) {
            let plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            const activity = plannedActivities.find(a => a.id === id);
            
            if (activity) {
                activity.status = 'completed';
                activity.completedAt = new Date().toISOString();
                localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(plannedActivities));
                
                updateUserProfile(activity);
                renderPlannedActivities();
                updateMetasProgress();
            }
        };

        // Remover atividade
        window.removeMetasActivity = function(id) {
            if (!confirm('Deseja remover esta atividade?')) return;
            
            let plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            plannedActivities = plannedActivities.filter(a => a.id !== id);
            localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(plannedActivities));
            renderPlannedActivities();
            updateMetasProgress();
        };

        // Atualizar perfil do usuário
        function updateUserProfile(activity) {
            const users = JSON.parse(localStorage.getItem('desconecte_se_users')) || [];
            const userIndex = users.findIndex(u => u.email === userEmail);
            
            if (userIndex !== -1) {
                if (!users[userIndex].totalActivities) users[userIndex].totalActivities = 0;
                if (!users[userIndex].totalHours) users[userIndex].totalHours = 0;
                
                users[userIndex].totalActivities += 1;
                users[userIndex].totalHours += (activity.duration / 60);
                users[userIndex].streakDays = (users[userIndex].streakDays || 0) + 1;
                
                localStorage.setItem('desconecte_se_users', JSON.stringify(users));
                
                window.dispatchEvent(new Event('profileUpdated'));
            }
        }

        // Atualizar progresso semanal
        function updateMetasProgress() {
            const plannedActivities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY)) || [];
            const total = plannedActivities.length;
            const completed = plannedActivities.filter(a => a.status === 'completed').length;
            
            const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            if (weeklyProgressBar) weeklyProgressBar.style.width = percentage + '%';
            if (weeklyProgressText) weeklyProgressText.textContent = percentage + '%';
            if (completedActivitiesCount) completedActivitiesCount.textContent = completed;
            if (totalActivitiesCount) totalActivitiesCount.textContent = total;
        }

        // Inicialização
        renderFreeTimes();
        generateSuggestions();
        renderPlannedActivities();
        updateMetasProgress();

        // Observer para detectar quando a aba é aberta
        const metasPage = document.getElementById('metas-page');
        const metasRotinaPage = document.getElementById('metas-rotina-page');
        
        console.log('📊 Configurando observers...');
        console.log('- metasPage encontrado:', !!metasPage);
        console.log('- metasRotinaPage encontrado:', !!metasRotinaPage);
        
        if (metasPage) {
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                        if (!metasPage.classList.contains('hidden-page')) {
                            console.log('🎯 Aba Metas aberta via observer!');
                            renderFreeTimes();
                            generateSuggestions();
                            renderPlannedActivities();
                            updateMetasProgress();
                        }
                    }
                });
            });

            observer.observe(metasPage, { attributes: true });
        }

        if (metasRotinaPage) {
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                        const isVisible = metasRotinaPage.offsetParent !== null;
                        if (isVisible) {
                            console.log('🎯 metas-rotina-page visível via observer!');
                            renderFreeTimes();
                            generateSuggestions();
                            renderPlannedActivities();
                            updateMetasProgress();
                        }
                    }
                });
            });

            observer.observe(metasRotinaPage, { attributes: true });
        }

        // Event listener para quando a página é aberta via showPage
        document.addEventListener('metasPageOpened', function() {
            console.log('🎯 Evento metasPageOpened disparado!');
            renderFreeTimes();
            generateSuggestions();
            renderPlannedActivities();
            updateMetasProgress();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMetasPlanning);
    } else {
        initMetasPlanning();
    }
})();



//15. FEED DE ATIVIDADES (PÁGINA INICIAL)


(function setupFeed() {
    function initFeed() {
        const feedPostText = document.getElementById('feed-post-text');
        const feedPostImage = document.getElementById('feed-post-image');
        const feedUploadBtn = document.getElementById('feed-upload-btn');
        const feedPublishBtn = document.getElementById('feed-publish-btn');
        const feedImagePreview = document.getElementById('feed-image-preview');
        const feedRemoveImage = document.getElementById('feed-remove-image');
        const feedContainer = document.getElementById('feed-container');
        const feedActivityBtn = document.getElementById('feed-activity-btn');
        const feedActivitySelector = document.getElementById('feed-activity-selector');
        const feedCompletedActivitiesList = document.getElementById('feed-completed-activities-list');
        const feedCancelActivity = document.getElementById('feed-cancel-activity');
        const feedSelectedActivity = document.getElementById('feed-selected-activity');
        const feedSelectedActivityName = document.getElementById('feed-selected-activity-name');
        const feedSelectedActivityDuration = document.getElementById('feed-selected-activity-duration');
        const feedRemoveActivity = document.getElementById('feed-remove-activity');
        const feedUserAvatar = document.getElementById('feed-user-avatar');

        if (!feedContainer) return;

        let selectedImage = null;
        let selectedActivity = null;
        const FEED_KEY = 'desconecte_se_feed';

        // Atualizar avatar do usuário na caixa de criação de post
        function updateFeedUserAvatar() {
            if (!feedUserAvatar) return;
            
            const currentUser = localStorage.getItem('current_user_email') || '';
            const savedPhoto = localStorage.getItem(`profile_photo_${currentUser}`);
            
            if (savedPhoto) {
                feedUserAvatar.innerHTML = `<img src="${savedPhoto}" alt="Foto de perfil" class="w-10 h-10 rounded-full object-cover border-2 border-primary">`;
            } else {
                feedUserAvatar.innerHTML = `<i class="bi bi-person-fill text-gray-400 text-2xl"></i>`;
            }
        }

        // Atualizar avatar ao carregar o feed
        updateFeedUserAvatar();

        // Escutar mudanças no perfil para atualizar o avatar
        window.addEventListener('profileUpdated', function() {
            updateFeedUserAvatar();
        });
        
        window.addEventListener('profilePhotoUpdated', function() {
            updateFeedUserAvatar();
        });
        
        window.addEventListener('homePageOpened', function() {
            updateFeedUserAvatar();
        });

        // Migrar posts existentes para incluir authorEmail
        migrateExistingPosts();

        // Remover placeholder quando clicar
        if (feedPostText) {
            feedPostText.addEventListener('focus', function() {
                if (this.placeholder === 'Publique sua primeira atividade') {
                    this.placeholder = '';
                }
            });

            feedPostText.addEventListener('blur', function() {
                if (this.value === '' && this.placeholder === '') {
                    this.placeholder = 'Publique sua primeira atividade';
                }
            });
        }

        // Upload de imagem
        if (feedUploadBtn && feedPostImage) {
            feedUploadBtn.addEventListener('click', () => feedPostImage.click());

            feedPostImage.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(event) {
                        selectedImage = event.target.result;
                        if (feedImagePreview) {
                            const img = feedImagePreview.querySelector('img');
                            if (img) img.src = selectedImage;
                            feedImagePreview.classList.remove('hidden');
                        }
                        checkPublishButton();
                    };
                    reader.readAsDataURL(file);
                }
            });
        }

        // Remover imagem
        if (feedRemoveImage) {
            feedRemoveImage.addEventListener('click', function() {
                selectedImage = null;
                if (feedImagePreview) feedImagePreview.classList.add('hidden');
                if (feedPostImage) feedPostImage.value = '';
                checkPublishButton();
            });
        }

        // Botão adicionar atividade
        if (feedActivityBtn) {
            feedActivityBtn.addEventListener('click', function() {
                loadCompletedActivitiesForPost();
                if (feedActivitySelector) feedActivitySelector.classList.remove('hidden');
            });
        }

        // Cancelar seleção de atividade
        if (feedCancelActivity) {
            feedCancelActivity.addEventListener('click', function() {
                if (feedActivitySelector) feedActivitySelector.classList.add('hidden');
            });
        }

        // Remover atividade selecionada
        if (feedRemoveActivity) {
            feedRemoveActivity.addEventListener('click', function() {
                selectedActivity = null;
                if (feedSelectedActivity) feedSelectedActivity.classList.add('hidden');
                checkPublishButton();
            });
        }

        // Carregar atividades concluídas para publicação
        function loadCompletedActivitiesForPost() {
            const currentUserEmail = localStorage.getItem('current_user_email') || 'user1';
            const completedActivities = JSON.parse(localStorage.getItem(`completed_activities_${currentUserEmail}`) || '[]');

            if (!feedCompletedActivitiesList) return;

            if (completedActivities.length === 0) {
                feedCompletedActivitiesList.innerHTML = '<p class="text-sm text-gray-500 text-center py-4">Nenhuma atividade concluída disponível para publicar.</p>';
                return;
            }

            feedCompletedActivitiesList.innerHTML = completedActivities.map(activity => {
                const categoryIcons = {
                    'esporte': 'bi-bicycle',
                    'arte': 'bi-palette',
                    'social': 'bi-people',
                    'natureza': 'bi-tree',
                    'mindfulness': 'bi-peace',
                    'leitura': 'bi-book',
                    'musica': 'bi-music-note-beamed',
                    'outro': 'bi-star'
                };
                const icon = categoryIcons[activity.category] || 'bi-star';
                
                return `
                    <button type="button" class="w-full text-left p-2 hover:bg-blue-100 rounded-lg transition-colors activity-select-btn" data-activity-id="${activity.id}">
                        <div class="flex items-center gap-2">
                            <i class="bi ${icon} text-primary"></i>
                            <div class="flex-1">
                                <p class="text-sm font-medium text-gray-800">${activity.name}</p>
                                <p class="text-xs text-gray-600">${activity.duration} minutos</p>
                            </div>
                            <i class="bi bi-chevron-right text-gray-400"></i>
                        </div>
                    </button>
                `;
            }).join('');

            // Event listeners para seleção
            document.querySelectorAll('.activity-select-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const activityId = parseInt(this.dataset.activityId);
                    selectActivityForPost(activityId, completedActivities);
                });
            });
        }

        // Selecionar atividade para publicação
        function selectActivityForPost(activityId, activities) {
            const activity = activities.find(a => a.id === activityId);
            if (!activity) return;

            selectedActivity = activity;
            
            if (feedSelectedActivityName) feedSelectedActivityName.textContent = activity.name;
            if (feedSelectedActivityDuration) feedSelectedActivityDuration.textContent = `${activity.duration} minutos`;
            if (feedSelectedActivity) feedSelectedActivity.classList.remove('hidden');
            if (feedActivitySelector) feedActivitySelector.classList.add('hidden');
            
            checkPublishButton();
        }

        // Verificar se pode publicar
        function checkPublishButton() {
            if (feedPublishBtn) {
                if (selectedImage || selectedActivity) {
                    feedPublishBtn.disabled = false;
                    feedPublishBtn.className = 'px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-green-700 transition-all cursor-pointer';
                } else {
                    feedPublishBtn.disabled = true;
                    feedPublishBtn.className = 'px-6 py-2 bg-gray-300 text-white font-semibold rounded-lg cursor-not-allowed';
                }
            }
        }

        // Publicar post
        if (feedPublishBtn) {
            feedPublishBtn.addEventListener('click', function() {
                if (!selectedImage && !selectedActivity) return;

                let text = feedPostText.value.trim();
                const currentUser = localStorage.getItem('current_user_email') || 'Usuário';
                
                // Se tiver atividade selecionada, incluir no texto
                if (selectedActivity) {
                    text = text || `Atividade concluída: ${selectedActivity.name}`;
                }
                
                // Obter nome do usuário
                let userName = 'Usuário';
                if (currentUser !== 'Usuário') {
                    // Buscar nome do cadastro original (no array de usuários)
                    const USERS_KEY = 'desconecte_se_users';
                    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                    const currentUserData = users.find(user => user.email === currentUser);
                    
                    // Nome do cadastro original (prioridade máxima)
                    if (currentUserData && currentUserData.name) {
                        userName = currentUserData.name;
                    } else {
                        // Fallback: primeira letra maiúscula da parte antes do @
                        userName = currentUser.split('@')[0].charAt(0).toUpperCase() + 
                                   currentUser.split('@')[0].slice(1);
                    }
                }

                const newPost = {
                    id: Date.now(),
                    name: userName,
                    avatar: userName.substring(0, 2).toUpperCase(),
                    activity: selectedActivity ? selectedActivity.name : 'Atividade concluída',
                    text: text,
                    image: selectedImage,
                    completedActivity: selectedActivity || null,
                    likes: 0,
                    likedBy: [],
                    comments: [],
                    timestamp: new Date().toISOString(),
                    authorEmail: currentUser
                };

                // Salvar no localStorage
                const feed = JSON.parse(localStorage.getItem(FEED_KEY) || '[]');
                feed.unshift(newPost);
                localStorage.setItem(FEED_KEY, JSON.stringify(feed));

                // Limpar formulário
                feedPostText.value = '';
                selectedImage = null;
                selectedActivity = null;
                if (feedImagePreview) feedImagePreview.classList.add('hidden');
                if (feedSelectedActivity) feedSelectedActivity.classList.add('hidden');
                if (feedPostImage) feedPostImage.value = '';
                checkPublishButton();

                // Recarregar feed
                loadFeed();
            });
        }

        // Criar HTML de um post do feed
        function createFeedPostHTML(post) {
            const currentUser = localStorage.getItem('current_user_email') || '';
            const isAuthor = post.authorEmail === currentUser;

            return `
                <div class="feed-post bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden" data-post-id="${post.id}">
                    <div class="p-4">
                        <div class="flex items-center gap-3 mb-3">
                            ${getUserAvatarHTML(post.authorEmail, post.name)}
                            <div class="flex-1">
                                <p class="font-semibold text-gray-900">${post.name}</p>
                            </div>
                            ${isAuthor ? `
                            <div class="flex gap-2">
                                <button class="edit-post-btn text-gray-400 hover:text-blue-500 transition-colors" data-post-id="${post.id}" title="Editar publicação">
                                    <i class="bi bi-pencil text-sm"></i>
                                </button>
                                <button class="delete-post-btn text-gray-400 hover:text-red-500 transition-colors" data-post-id="${post.id}" title="Excluir publicação">
                                    <i class="bi bi-trash text-sm"></i>
                                </button>
                            </div>
                            ` : ''}
                        </div>

                        ${post.completedActivity ? `
                        <div class="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                            <div class="flex items-center gap-2">
                                <i class="bi bi-check-circle-fill text-green-600 text-xl"></i>
                                <div>
                                    <p class="text-sm font-semibold text-green-800">Atividade concluída</p>
                                    <p class="text-xs text-green-700">${post.completedActivity.name}</p>
                                </div>
                            </div>
                        </div>
                        ` : ''}
                        
                        <p class="text-gray-800 mb-3">${post.text}</p>

                        ${post.image ? `<img src="${post.image}" alt="Atividade" class="w-full h-64 object-cover mb-3" />` : ''}

                        <div class="flex items-center gap-4">
                            <button class="like-btn flex items-center gap-1 text-gray-600 hover:text-red-500 transition-colors" data-post-id="${post.id}">
                                <i class="bi bi-heart text-lg"></i>
                                <span class="like-count text-sm">0</span>
                            </button>
                            <button class="comment-toggle flex items-center gap-1 text-gray-600 hover:text-blue-500 transition-colors">
                                <i class="bi bi-chat text-lg"></i>
                                <span class="comment-count text-sm">0</span>
                            </button>
                        </div>
                    </div>

                    <div class="comments-section hidden border-t border-gray-200">
                        <div class="p-4">
                            <div class="comments-list space-y-3 mb-3">
                                <!-- Comentários serão inseridos aqui -->
                            </div>

                            <div class="flex gap-2">
                                <input type="text" class="comment-input flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm" placeholder="Escreva um comentário...">
                                <button class="comment-submit px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm">
                                    Enviar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        // Carregar feed
        // Migrar posts existentes para incluir authorEmail
        function migrateExistingPosts() {
            const feed = JSON.parse(localStorage.getItem(FEED_KEY) || '[]');
            const currentUser = localStorage.getItem('current_user_email') || '';
            
            let needsMigration = false;
            feed.forEach(post => {
                if (!post.authorEmail) {
                    post.authorEmail = currentUser;  
                    needsMigration = true;
                }
            });
            
            if (needsMigration) {
                localStorage.setItem(FEED_KEY, JSON.stringify(feed));
                console.log('Posts migrados com sucesso para incluir authorEmail');
            }
        }

        // ATUALIZAR CONTADORES DE LIKES DOS POSTS HARDCODED
        function updateHardcodedPostLikes() {
            const likesData = JSON.parse(localStorage.getItem('feed_likes') || '{}');
            const currentUser = localStorage.getItem('current_user_email') || '';

            // Para cada post hardcoded, atualizar contador de likes
            for (let postId = 1; postId <= 5; postId++) {
                const postElement = document.querySelector(`.feed-post[data-post-id="post-${postId}"]`);
                if (postElement) {
                    const likeCountElement = postElement.querySelector('.like-count');
                    const likeBtnElement = postElement.querySelector('.like-btn');

                    if (likeCountElement && likeBtnElement) {
                        const postLikes = likesData[`post-${postId}`] || [];
                        const currentCount = postLikes.length;

                        // Atualizar contador
                        likeCountElement.textContent = currentCount;

                        // Atualizar aparência do botão (curtido ou não)
                        const isLiked = postLikes.includes(currentUser);
                        const likeIcon = likeBtnElement.querySelector('i');

                        if (isLiked) {
                            likeIcon.classList.remove('bi-heart');
                            likeIcon.classList.add('bi-heart-fill');
                            likeBtnElement.classList.add('text-red-500');
                            likeBtnElement.classList.remove('text-gray-600');
                        } else {
                            likeIcon.classList.remove('bi-heart-fill');
                            likeIcon.classList.add('bi-heart');
                            likeBtnElement.classList.remove('text-red-500');
                            likeBtnElement.classList.add('text-gray-600');
                        }
                    }
                }
            }
        }

        function loadFeed() {
            if (!feedContainer) return;

            // Limpar posts anteriores do usuário (evitar duplicatas)
            const existingUserPosts = feedContainer.querySelectorAll('.feed-post:not([data-post-id^="post-"])');
            existingUserPosts.forEach(post => post.remove());

            // Carregar posts do usuário
            const userPosts = JSON.parse(localStorage.getItem(FEED_KEY) || '[]');
            const currentUser = localStorage.getItem('current_user_email') || '';

            // Filtrar apenas posts do usuário atual
            const userOwnPosts = userPosts.filter(post => post.authorEmail === currentUser);

            // Se houver posts do usuário, renderizar no topo
            if (userOwnPosts.length > 0) {
                const userPostsHTML = userOwnPosts
                    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                    .map(post => createFeedPostHTML(post))
                    .join('');

                // Inserir posts do usuário no início do feed
                const firstHardcodedPost = feedContainer.querySelector('.feed-post[data-post-id^="post-"]');
                if (firstHardcodedPost) {
                    firstHardcodedPost.insertAdjacentHTML('beforebegin', userPostsHTML);
                } else {
                    // Se não há posts hardcoded, adicionar no início
                    feedContainer.insertAdjacentHTML('afterbegin', userPostsHTML);
                }
            }

            // ATUALIZAR CONTADORES DE LIKES DOS POSTS HARDCODED
            updateHardcodedPostLikes();

            // Adicionar event listeners APÓS inserir novos posts
            setupPostListeners();
        }

        // Configurar listeners dos posts
        function setupPostListeners() {
            console.log('Configurando event listeners...');

            // Toggle de comentários
            document.querySelectorAll('.comment-toggle').forEach(btn => {
                btn.removeEventListener('click', toggleComments);
                btn.addEventListener('click', toggleComments);
            });

            // Curtir post
            document.querySelectorAll('.like-btn').forEach(btn => {
                btn.removeEventListener('click', handleLike);
                btn.addEventListener('click', handleLike);
            });

            // Enviar comentário
            document.querySelectorAll('.comment-submit').forEach(btn => {
                btn.removeEventListener('click', handleComment);
                btn.addEventListener('click', handleComment);
            });

            // Enter para enviar comentário
            document.querySelectorAll('.comment-input').forEach(input => {
                input.removeEventListener('keypress', handleCommentEnter);
                input.addEventListener('keypress', handleCommentEnter);
            });

            // Excluir comentário
            document.querySelectorAll('.delete-comment-btn').forEach(btn => {
                btn.removeEventListener('click', handleDeleteComment);
                btn.addEventListener('click', handleDeleteComment);
            });

            // Editar publicação
            const editButtons = document.querySelectorAll('.edit-post-btn');
            console.log('Botões de editar encontrados:', editButtons.length);
            editButtons.forEach(btn => {
                btn.removeEventListener('click', handleEditPost);
                btn.addEventListener('click', handleEditPost);
            });

            // Excluir publicação
            const deleteButtons = document.querySelectorAll('.delete-post-btn');
            console.log('Botões de excluir encontrados:', deleteButtons.length);
            deleteButtons.forEach(btn => {
                console.log('Configurando botão de excluir com postId:', btn.dataset.postId);
                btn.removeEventListener('click', handleDeletePost);
                btn.addEventListener('click', handleDeletePost);
            });

            // Link de atividade - Salvar atividade dos posts fictícios
            document.querySelectorAll('.activity-link').forEach(link => {
                link.removeEventListener('click', handleActivityClick);
                link.addEventListener('click', handleActivityClick);
            });
        }

        function handleActivityClick(e) {
            e.preventDefault();
            const activityName = this.dataset.activityName;
            const activityDuration = parseInt(this.dataset.activityDuration);
            const activityCategory = this.dataset.activityCategory;

            if (!activityName || !activityDuration || !activityCategory) {
                console.error('Dados da atividade incompletos');
                return;
            }

            // Mostrar modal de confirmação
            const modal = document.getElementById('save-activity-modal');
            const modalActivityName = document.getElementById('modal-activity-name');
            const modalConfirmBtn = document.getElementById('modal-confirm-btn');
            const modalCancelBtn = document.getElementById('modal-cancel-btn');

            if (!modal || !modalActivityName) return;

            modalActivityName.textContent = activityName;
            modal.style.display = 'flex';
            modal.classList.remove('hidden');

            // Handler para confirmar
            const confirmHandler = function() {
                saveActivityFromFeed(activityName, activityDuration, activityCategory);
                closeModal();
            };

            // Handler para cancelar
            const cancelHandler = function() {
                closeModal();
            };

            function closeModal() {
                modal.style.display = 'none';
                modal.classList.add('hidden');
                modalConfirmBtn.removeEventListener('click', confirmHandler);
                modalCancelBtn.removeEventListener('click', cancelHandler);
            }

            // Remover listeners antigos antes de adicionar novos
            modalConfirmBtn.removeEventListener('click', confirmHandler);
            modalCancelBtn.removeEventListener('click', cancelHandler);
            
            modalConfirmBtn.addEventListener('click', confirmHandler);
            modalCancelBtn.addEventListener('click', cancelHandler);
        }

        function saveActivityFromFeed(name, duration, category) {
            const currentUser = localStorage.getItem('current_user_email');
            if (!currentUser) {
                alert('Você precisa estar logado para salvar atividades.');
                return;
            }

            const PLANNED_ACTIVITIES_KEY = `planned_activities_${currentUser}`;
            let activities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY) || '[]');

            // Verificar se a atividade já existe
            const exists = activities.some(a => 
                a.name.toLowerCase() === name.toLowerCase() && 
                a.status !== 'completed'
            );

            if (exists) {
                // Mostrar notificação de que já existe
                showNotification('Esta atividade já está nas suas atividades planejadas!', 'info');
                return;
            }

            // Criar nova atividade
            const newActivity = {
                id: Date.now(),
                name: name,
                duration: duration,
                category: category,
                status: 'planned',
                addedAt: new Date().toISOString()
            };

            activities.push(newActivity);
            localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(activities));

            // Mostrar notificação de sucesso
            showNotification(`"${name}" foi adicionada às suas atividades planejadas!`, 'success');

            // Disparar evento para atualizar a página de planejamento
            window.dispatchEvent(new Event('planejamentoPageOpened'));
        }

        function showNotification(message, type = 'success') {
            // Criar elemento de notificação
            const notification = document.createElement('div');
            notification.className = `fixed top-20 right-4 z-50 px-6 py-4 rounded-lg shadow-lg transform transition-all duration-300 ${
                type === 'success' ? 'bg-green-500' : 'bg-blue-500'
            } text-white font-medium max-w-md`;
            notification.innerHTML = `
                <div class="flex items-center gap-3">
                    <i class="bi ${type === 'success' ? 'bi-check-circle-fill' : 'bi-info-circle-fill'} text-2xl"></i>
                    <span>${message}</span>
                </div>
            `;
            
            document.body.appendChild(notification);

            // Animar entrada
            setTimeout(() => {
                notification.style.opacity = '1';
                notification.style.transform = 'translateY(0)';
            }, 10);

            // Remover após 3 segundos
            setTimeout(() => {
                notification.style.opacity = '0';
                notification.style.transform = 'translateY(-20px)';
                setTimeout(() => {
                    document.body.removeChild(notification);
                }, 300);
            }, 3000);
        }

        function toggleComments() {
            const commentsSection = this.closest('.feed-post').querySelector('.comments-section');
            if (commentsSection) {
                commentsSection.classList.toggle('hidden');
            }
        }

        function handleLike() {
            const postId = this.dataset.postId;
            if (!postId) return;

            const currentUser = localStorage.getItem('current_user_email') || '';
            if (!currentUser) return;

            console.log('=== HANDLE LIKE DEBUG ===');
            console.log('Post ID:', postId);
            console.log('Current User:', currentUser);

            // Carregar dados atuais
            const likesData = JSON.parse(localStorage.getItem('feed_likes') || '{}');
            console.log('Likes data before:', JSON.stringify(likesData));

            
            if (!likesData[postId]) {
                likesData[postId] = [];
                console.log('Created new likes array for post:', postId);
            }

            const currentLikes = likesData[postId];
            console.log('Current likes array:', currentLikes);
            console.log('Current likes count:', currentLikes.length);

            const likedIndex = currentLikes.indexOf(currentUser);
            console.log('User liked index:', likedIndex);

            // Elementos da UI
            const likeIcon = this.querySelector('i');
            const likeCount = this.querySelector('.like-count');
            console.log('UI elements found:', !!likeIcon, !!likeCount);

            if (likedIndex > -1) {
                // DESCURTIR: remover usuário da lista
                console.log('REMOVING like');
                currentLikes.splice(likedIndex, 1);
                likeIcon.classList.remove('bi-heart-fill');
                likeIcon.classList.add('bi-heart');
                this.classList.remove('text-red-500');
                this.classList.add('text-gray-600');
            } else {
                // CURTIR: adicionar usuário à lista
                console.log('ADDING like');
                currentLikes.push(currentUser);
                likeIcon.classList.remove('bi-heart');
                likeIcon.classList.add('bi-heart-fill');
                this.classList.add('text-red-500');
                this.classList.remove('text-gray-600');
            }

            const newCount = currentLikes.length;
            console.log('New count:', newCount);
            likeCount.textContent = newCount;

            // Salvar no localStorage
            localStorage.setItem('feed_likes', JSON.stringify(likesData));
            console.log('Saved data:', JSON.stringify(likesData));
            console.log('=== END HANDLE LIKE ===');
        }

        function handleComment() {
            const post = this.closest('.feed-post');
            const postId = post.dataset.postId;
            const input = post.querySelector('.comment-input');
            const commentText = input.value.trim();

            if (!commentText || !postId) return;

            const currentUser = localStorage.getItem('current_user_email') || '';
            if (!currentUser) {
                alert('Você precisa estar logado para comentar.');
                return;
            }

            // Obter nome do usuário
            let userName = 'Usuário';
            if (currentUser) {
                // Buscar nome do cadastro original (no array de usuários)
                const USERS_KEY = 'desconecte_se_users';
                const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                const currentUserData = users.find(user => user.email === currentUser);
                
                // Nome do cadastro original (prioridade máxima)
                if (currentUserData && currentUserData.name) {
                    userName = currentUserData.name;
                } else {
                    // Fallback: primeira letra maiúscula da parte antes do @
                    userName = currentUser.split('@')[0].charAt(0).toUpperCase() + 
                               currentUser.split('@')[0].slice(1);
                }
            }

            // Carregar dados atuais do localStorage
            const commentsData = JSON.parse(localStorage.getItem('feed_comments') || '{}');

            // Inicializar array se não existir
            if (!commentsData[postId]) {
                commentsData[postId] = [];
            }

            const newComment = {
                user: userName,
                userEmail: currentUser,
                text: commentText,
                timestamp: new Date().toISOString()
            };

            // Adicionar comentário ao array
            commentsData[postId].push(newComment);

            // Salvar no localStorage
            localStorage.setItem('feed_comments', JSON.stringify(commentsData));

            // Atualizar UI - adicionar novo comentário
            const commentsList = post.querySelector('.comments-list');
            const commentIdx = commentsData[postId].length - 1;
            const isCommentAuthor = true;  

            const commentHTML = `
                <div class="flex gap-2 items-start comment-item" data-comment-idx="${commentIdx}" data-post-id="${postId}">
                    ${getUserAvatarHTML(currentUser, userName, '8')}
                    <div class="flex-1 bg-gray-50 rounded-lg p-2">
                        <div class="flex justify-between items-start">
                            <div class="flex-1">
                                <p class="font-semibold text-sm text-gray-900">${userName}</p>
                                <p class="text-sm text-gray-700">${commentText}</p>
                            </div>
                            ${isCommentAuthor ? `
                            <button class="delete-comment-btn text-gray-400 hover:text-red-500 transition-colors ml-2 flex-shrink-0"
                                    data-post-id="${postId}"
                                    data-comment-idx="${commentIdx}"
                                    title="Excluir comentário">
                                <i class="bi bi-x text-sm"></i>
                            </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;

            commentsList.innerHTML += commentHTML;

            // Atualizar contador de comentários
            const commentCount = post.querySelector('.comment-count');
            commentCount.textContent = commentsData[postId].length;

            // Limpar input
            input.value = '';

            // Configurar event listener para o novo botão de excluir
            const newDeleteBtn = commentsList.lastElementChild.querySelector('.delete-comment-btn');
            if (newDeleteBtn) {
                newDeleteBtn.addEventListener('click', handleDeleteComment);
            }
        }

        function handleCommentEnter(e) {
            if (e.key === 'Enter') {
                const submitBtn = this.closest('.feed-post').querySelector('.comment-submit');
                if (submitBtn) submitBtn.click();
            }
        }

        function handleDeleteComment(event) {
            event.preventDefault();
            event.stopPropagation();

            const button = event.currentTarget;
            const postId = button.dataset.postId;
            const commentIdx = parseInt(button.dataset.commentIdx);

            if (!postId || isNaN(commentIdx)) return;

            const currentUser = localStorage.getItem('current_user_email') || '';
            if (!currentUser) return;

            // Carregar dados atuais
            const commentsData = JSON.parse(localStorage.getItem('feed_comments') || '{}');

            if (!commentsData[postId] || !commentsData[postId][commentIdx]) return;

            // Verificar se o usuário é o autor do comentário
            const comment = commentsData[postId][commentIdx];
            if (comment.userEmail !== currentUser) {
                alert('Você só pode excluir seus próprios comentários.');
                return;
            }

            if (!confirm('Tem certeza que deseja excluir este comentário?')) return;

            // Remover comentário do array
            commentsData[postId].splice(commentIdx, 1);

            // Se não há mais comentários, remover a chave inteira
            if (commentsData[postId].length === 0) {
                delete commentsData[postId];
            }

            // Salvar no localStorage
            localStorage.setItem('feed_comments', JSON.stringify(commentsData));

            // Remover do DOM
            const commentElement = button.closest('.comment-item');
            if (commentElement) {
                commentElement.remove();
            }

            // Atualizar contador de comentários
            const postElement = document.querySelector(`.feed-post[data-post-id="${postId}"]`);
            if (postElement) {
                const commentCount = postElement.querySelector('.comment-count');
                const newCount = commentsData[postId]?.length || 0;
                if (commentCount) {
                    commentCount.textContent = newCount;
                }

                // Reordenar índices dos comentários restantes
                const remainingComments = postElement.querySelectorAll('.comment-item');
                remainingComments.forEach((commentEl, newIndex) => {
                    const deleteBtn = commentEl.querySelector('.delete-comment-btn');
                    if (deleteBtn) {
                        deleteBtn.dataset.commentIdx = newIndex;
                    }
                    commentEl.dataset.commentIdx = newIndex;
                });
            }
        }

        // Editar publicação
        function handleEditPost() {
            const postId = this.dataset.postId;
            if (!postId) return;

            const feed = JSON.parse(localStorage.getItem(FEED_KEY) || '[]');
            const postIndex = feed.findIndex(p => p.id == postId);

            if (postIndex === -1) return;

            const post = feed[postIndex];

            // Criar modal de edição
            const editModal = document.createElement('div');
            editModal.className = 'modal fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
            editModal.innerHTML = `
                <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                    <h3 class="text-lg font-semibold mb-4">Editar Publicação</h3>
                    <div class="space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Texto da publicação</label>
                            <textarea id="edit-post-text" rows="3" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-primary focus:ring-1 focus:ring-primary resize-none">${post.text || ''}</textarea>
                        </div>
                        <div class="flex gap-3">
                            <button id="cancel-edit" class="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors">
                                Cancelar
                            </button>
                            <button id="save-edit" class="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-green-700 transition-colors">
                                Salvar
                            </button>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(editModal);

            // Focar no textarea
            setTimeout(() => {
                document.getElementById('edit-post-text').focus();
            }, 100);

            // Cancelar edição
            document.getElementById('cancel-edit').addEventListener('click', () => {
                document.body.removeChild(editModal);
            });

            // Salvar edição
            document.getElementById('save-edit').addEventListener('click', () => {
                const newText = document.getElementById('edit-post-text').value.trim();
                post.text = newText || 'Atividade concluída';
                post.timestamp = new Date().toISOString(); 

                feed[postIndex] = post;
                localStorage.setItem(FEED_KEY, JSON.stringify(feed));

                document.body.removeChild(editModal);

                // Recarregar feed
                loadFeed();
            });

            // Fechar modal ao clicar fora
            editModal.addEventListener('click', (e) => {
                if (e.target === editModal) {
                    document.body.removeChild(editModal);
                }
            });
        }

        // Excluir publicação
        function handleDeletePost(event) {
            event.preventDefault();
            event.stopPropagation();

            const button = event.currentTarget;
            const postId = button.dataset.postId;

            console.log('Botão de excluir clicado:', button);
            console.log('Post ID do botão:', postId);

            if (!postId) {
                console.log('ERRO: Post ID não encontrado no botão');
                return;
            }

            const deletePostModal = document.getElementById('delete-post-confirm-modal');
            const cancelDeletePostBtn = document.getElementById('cancel-delete-post-btn');
            const confirmDeletePostBtn = document.getElementById('confirm-delete-post-btn');

            if (deletePostModal) {
                deletePostModal.classList.remove('hidden');

                // Handler para cancelar
                const cancelHandler = () => {
                    console.log('Usuário cancelou a exclusão');
                    deletePostModal.classList.add('hidden');
                    cancelDeletePostBtn.removeEventListener('click', cancelHandler);
                    confirmDeletePostBtn.removeEventListener('click', confirmHandler);
                };

                // Handler para confirmar
                const confirmHandler = () => {
                    deletePostModal.classList.add('hidden');
                    console.log('Confirmando exclusão do post:', postId);

            const feed = JSON.parse(localStorage.getItem(FEED_KEY) || '[]');
            console.log('Posts antes da exclusão:', feed.length);

            const filteredFeed = feed.filter(p => p.id != postId);
            console.log('Posts após filtro:', filteredFeed.length);

            localStorage.setItem(FEED_KEY, JSON.stringify(filteredFeed));

            // Remover do DOM - múltiplas tentativas
            let postElement = button.closest('.feed-post');
            console.log('Tentativa 1 - Elemento encontrado:', !!postElement);

            if (!postElement) {
                // Tentar encontrar por data-post-id
                postElement = document.querySelector(`.feed-post[data-post-id="${postId}"]`);
                console.log('Tentativa 2 - Elemento encontrado por seletor:', !!postElement);
            }

            if (!postElement) {
                // Tentar encontrar por ID numérico
                postElement = document.querySelector(`[data-post-id="${postId}"]`);
                console.log('Tentativa 3 - Elemento encontrado por data-post-id:', !!postElement);
            }

            if (postElement) {
                postElement.remove();
                console.log('✅ Post removido do DOM com sucesso');
            } else {
                console.log('❌ ERRO: Não foi possível encontrar o elemento do post no DOM');
                console.log('Post ID procurado:', postId);
                console.log('Elementos .feed-post encontrados:', document.querySelectorAll('.feed-post').length);
            }

                    cancelDeletePostBtn.removeEventListener('click', cancelHandler);
                    confirmDeletePostBtn.removeEventListener('click', confirmHandler);
                };

                // Adicionar listeners
                if (cancelDeletePostBtn) {
                    cancelDeletePostBtn.addEventListener('click', cancelHandler);
                }

                if (confirmDeletePostBtn) {
                    confirmDeletePostBtn.addEventListener('click', confirmHandler);
                }

                // Fechar ao clicar no overlay
                const overlay = deletePostModal.querySelector('.modal-overlay');
                if (overlay) {
                    const overlayHandler = () => {
                        console.log('Usuário cancelou a exclusão (overlay)');
                        deletePostModal.classList.add('hidden');
                        overlay.removeEventListener('click', overlayHandler);
                        cancelDeletePostBtn.removeEventListener('click', cancelHandler);
                        confirmDeletePostBtn.removeEventListener('click', confirmHandler);
                    };
                    overlay.addEventListener('click', overlayHandler);
                }
            }
        }

        // Inicializar feed
        loadFeed();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFeed);
    } else {
        initFeed();
    }
})();



//16. SUGESTÕES DA COMUNIDADE


(function setupSuggestions() {
    function initSuggestions() {
        const suggestionForm = document.getElementById('user-suggestion-form');
        const suggestionText = document.getElementById('suggestion-text');
        const suggestionDuration = document.getElementById('suggestion-duration');
        const suggestionCategory = document.getElementById('suggestion-category');
        const suggestionsList = document.getElementById('community-suggestions-list');
        const saveActivityModal = document.getElementById('save-activity-modal');
        const modalActivityName = document.getElementById('modal-activity-name');
        const modalConfirmBtn = document.getElementById('modal-confirm-btn');
        const modalCancelBtn = document.getElementById('modal-cancel-btn');
        // Alert modal (padronizado)
        const alertModal = document.getElementById('alert-modal');
        const alertMessage = document.getElementById('alert-modal-message');
        const alertOkBtn = document.getElementById('alert-ok-btn');
        const alertOverlay = alertModal ? alertModal.querySelector('.modal-overlay') : null;

        function openAlert(message) {
            if (alertMessage) alertMessage.textContent = message;
            if (alertModal) alertModal.classList.remove('hidden');
        }

        if (alertOkBtn) {
            alertOkBtn.addEventListener('click', () => {
                if (alertModal) alertModal.classList.add('hidden');
            });
        }
        if (alertOverlay) {
            alertOverlay.addEventListener('click', () => {
                if (alertModal) alertModal.classList.add('hidden');
            });
        }

        if (!suggestionsList) return;

        const SUGGESTIONS_KEY = 'community_suggestions';
        let pendingSuggestion = null;

        // Sugestões iniciais (usuários falsos)
        const defaultSuggestions = [
            {
                id: 1,
                author: 'João Mendes',
                authorEmail: 'joao.mendes@email.com',
                text: 'Aprender a fazer pão caseiro',
                duration: 90,
                category: 'criatividade',
                timestamp: new Date('2025-01-10').toISOString()
            },
            {
                id: 2,
                author: 'Ana Costa',
                authorEmail: 'ana.costa@email.com',
                text: 'Visitar um museu local',
                duration: 120,
                category: 'aprendizado',
                timestamp: new Date('2025-01-12').toISOString()
            },
            {
                id: 3,
                author: 'Pedro Silva',
                authorEmail: 'pedro.silva@email.com',
                text: 'Organizar um piquenique',
                duration: 120,
                category: 'natureza',
                timestamp: new Date('2025-01-15').toISOString()
            },
            {
                id: 4,
                author: 'Maria Rodrigues',
                authorEmail: 'maria.rodrigues@email.com',
                text: 'Começar um diário de gratidão',
                duration: 20,
                category: 'mindfulness',
                timestamp: new Date('2025-01-18').toISOString()
            },
            {
                id: 5,
                author: 'Lucas Santos',
                authorEmail: 'lucas.santos@email.com',
                text: 'Praticar origami',
                duration: 45,
                category: 'criatividade',
                timestamp: new Date('2025-01-20').toISOString()
            }
        ];

        // Inicializar sugestões se não existirem
        function initDefaultSuggestions() {
            const existing = localStorage.getItem(SUGGESTIONS_KEY);
            if (!existing) {
                localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(defaultSuggestions));
            } else {
                // Atualizar apenas as sugestões dos usuários falsos, mantendo as do usuário
                const currentSuggestions = JSON.parse(existing);
                const userSuggestions = currentSuggestions.filter(s => s.id > 5); 
                const updatedSuggestions = [...defaultSuggestions, ...userSuggestions];
                localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(updatedSuggestions));
            }
        }

        // Carregar sugestões
        function loadSuggestions() {
            const suggestions = JSON.parse(localStorage.getItem(SUGGESTIONS_KEY) || '[]');
            
            if (suggestions.length === 0) {
                suggestionsList.innerHTML = '<p class="text-sm text-gray-500 text-center py-4">Nenhuma sugestão ainda. Seja o primeiro a compartilhar!</p>';
                return;
            }

            // Ordenar por data (mais recentes primeiro)
            suggestions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            suggestionsList.innerHTML = suggestions.map(suggestion => {
                const isCurrentUser = suggestion.authorEmail === localStorage.getItem('current_user_email');
                return `
                    <div class="suggestion-item-container flex items-start gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-primary transition-all">
                        <div class="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                            <i class="bi bi-person-fill text-gray-500 text-xl"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-bold text-gray-900">${suggestion.author}${isCurrentUser ? ' (Você)' : ''}</p>
                            <p class="text-sm text-gray-700 mt-1">"${suggestion.text}"</p>
                            <div class="flex items-center gap-3 mt-2 text-xs text-gray-500">
                                <span><i class="bi bi-clock mr-1"></i>${suggestion.duration} min</span>
                                <span><i class="bi bi-tag mr-1"></i>${getCategoryName(suggestion.category)}</span>
                            </div>
                        </div>
                        <button class="save-suggestion-btn flex-shrink-0 px-4 py-2 bg-primary text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium flex items-center gap-2"
                                data-suggestion-text="${suggestion.text.replace(/"/g, '&quot;')}"
                                data-suggestion-duration="${suggestion.duration}"
                                data-suggestion-category="${suggestion.category}">
                            <i class="bi bi-bookmark-plus"></i>
                            Salvar
                        </button>
                    </div>
                `;
            }).join('');

            // Adicionar event listeners aos botões de salvar
            const saveBtns = document.querySelectorAll('.save-suggestion-btn');
            
            saveBtns.forEach(btn => {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    
                    const text = this.dataset.suggestionText;
                    const duration = parseInt(this.dataset.suggestionDuration);
                    const category = this.dataset.suggestionCategory;

                    pendingSuggestion = { name: text, duration, category };
                    
                    if (modalActivityName) {
                        modalActivityName.textContent = text;
                    }
                    
                    if (saveActivityModal) {
                        saveActivityModal.style.display = 'flex';
                    }
                });
            });
        }

        // Nome legível da categoria
        function getCategoryName(category) {
            const names = {
                'esporte': 'Esporte',
                'criatividade': 'Criatividade',
                'social': 'Social',
                'natureza': 'Natureza',
                'mindfulness': 'Autopercepção',
                'aprendizado': 'Aprendizado',
                'musica': 'Música',
                'outros': 'Outros'
            };
            return names[category] || category;
        }

        // Enviar nova sugestão
        if (suggestionForm) {
            suggestionForm.addEventListener('submit', function(e) {
                e.preventDefault();

                const text = suggestionText.value.trim();
                const duration = parseInt(suggestionDuration.value) || 30;
                const category = suggestionCategory.value;

                if (!text) {
                    openAlert('Por favor, escreva sua sugestão!');
                    return;
                }

                const currentUser = localStorage.getItem('current_user_email');
                if (!currentUser) {
                    alert('Você precisa estar logado para enviar sugestões!');
                    return;
                }

                // Buscar nome do usuário
                const USERS_KEY = 'desconecte_se_users';
                const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                const userData = users.find(u => u.email === currentUser);
                const userName = userData?.name || currentUser.split('@')[0];

                const newSuggestion = {
                    id: Date.now(),
                    author: userName,
                    authorEmail: currentUser,
                    text: text,
                    duration: duration,
                    category: category,
                    timestamp: new Date().toISOString()
                };

                const suggestions = JSON.parse(localStorage.getItem(SUGGESTIONS_KEY) || '[]');
                suggestions.push(newSuggestion);
                localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(suggestions));

                // Limpar formulário
                suggestionText.value = '';
                suggestionDuration.value = '';
                suggestionCategory.value = 'esporte';

                // Recarregar lista
                loadSuggestions();

                // Mostrar notificação
                showNotification('Sugestão enviada com sucesso!', 'success');
            });
        }

        // Modal - Confirmar salvar
        if (modalConfirmBtn) {
            modalConfirmBtn.addEventListener('click', function() {
                if (pendingSuggestion) {
                    saveActivityFromSuggestion(pendingSuggestion);
                    if (saveActivityModal) {
                        saveActivityModal.style.display = 'none';
                    }
                    pendingSuggestion = null;
                }
            });
        }

        // Modal - Cancelar
        if (modalCancelBtn) {
            modalCancelBtn.addEventListener('click', function() {
                if (saveActivityModal) {
                    saveActivityModal.style.display = 'none';
                }
                pendingSuggestion = null;
            });
        }

        // Fechar modal ao clicar fora
        if (saveActivityModal) {
            saveActivityModal.addEventListener('click', function(e) {
                if (e.target === saveActivityModal) {
                    saveActivityModal.style.display = 'none';
                    pendingSuggestion = null;
                }
            });
        }

        // Salvar sugestão como atividade planejada
        function saveActivityFromSuggestion(activity) {
            const currentUser = localStorage.getItem('current_user_email');
            if (!currentUser) {
                alert('Você precisa estar logado!');
                return;
            }

            const PLANNED_ACTIVITIES_KEY = `planned_activities_${currentUser}`;
            const activities = JSON.parse(localStorage.getItem(PLANNED_ACTIVITIES_KEY) || '[]');

            // Verificar duplicatas
            const exists = activities.some(a => a.name === activity.name && a.status !== 'completed');
            if (exists) {
                showNotification('Esta atividade já está no seu planejamento!', 'info');
                return;
            }

            const newActivity = {
                id: Date.now(),
                name: activity.name,
                duration: activity.duration,
                category: activity.category,
                status: 'planned',
                addedAt: new Date().toISOString()
            };

            activities.push(newActivity);
            localStorage.setItem(PLANNED_ACTIVITIES_KEY, JSON.stringify(activities));

            // Disparar evento para atualizar página de planejamento
            window.dispatchEvent(new CustomEvent('planejamentoPageOpened'));

            showNotification('Sugestão adicionada ao planejamento!', 'success');
        }

        // Função de notificação (reutilizando do feed)
        function showNotification(message, type = 'success') {
            const notification = document.createElement('div');
            notification.className = `fixed top-20 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 transform transition-all duration-300 ${
                type === 'success' ? 'bg-green-500' : 'bg-blue-500'
            }`;
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            notification.textContent = message;

            document.body.appendChild(notification);

            setTimeout(() => {
                notification.style.opacity = '1';
                notification.style.transform = 'translateX(0)';
            }, 10);

            setTimeout(() => {
                notification.style.opacity = '0';
                notification.style.transform = 'translateX(100%)';
                setTimeout(() => document.body.removeChild(notification), 300);
            }, 3000);
        }

        // Inicializar
        initDefaultSuggestions();
        loadSuggestions();

        // Recarregar ao abrir a página
        window.addEventListener('pageChanged', function(e) {
            if (e.detail === 'sugestoes') {
                loadSuggestions();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSuggestions);
    } else {
        initSuggestions();
    }
})();



//17.EQUILÍBRIO DIGITAL - SISTEMA DE NAVEGAÇÃO


(function setupEquilibrioDigital() {
    
    function initEquilibrioDigital() {
        // Elementos principais
        const mainContent = document.getElementById('equilibrio-main-content');
        const subsections = document.getElementById('equilibrio-subsections');
        const backBtn = document.getElementById('equilibrio-back-btn');
        
        // Botões de sentimento
        const feelingBtns = document.querySelectorAll('.feeling-btn');
        
        // Cards de categoria
        const categoryCards = document.querySelectorAll('.category-card');
        
        if (!mainContent || !subsections || !backBtn) return;
        
        // Mapeamento de sentimentos para categorias
        const feelingToCategory = {
            'ansioso': 'ansioso',
            'estressado': 'estressado',
            'distraido': 'distraido',
            'cansado': 'cansado'
        };
        
        // Função para mostrar sub-seção
        function showSubsection(categoryId) {
            // Oculta conteúdo principal
            mainContent.classList.add('hidden');
            
            // Mostra container de sub-seções
            subsections.classList.remove('hidden');
            
            // Oculta todas as sub-seções
            const allSubsections = document.querySelectorAll('.subsection');
            allSubsections.forEach(sub => sub.classList.add('hidden'));
            
            // Mostra a sub-seção específica
            const targetSubsection = document.getElementById('subsection-' + categoryId);
            if (targetSubsection) {
                targetSubsection.classList.remove('hidden');
                
                // Scroll suave para o topo
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }
        }
        
        // Função para voltar ao conteúdo principal
        function backToMain() {
            // Oculta sub-seções
            subsections.classList.add('hidden');
            
            // Mostra conteúdo principal
            mainContent.classList.remove('hidden');
            
            // Oculta todas as sub-seções
            const allSubsections = document.querySelectorAll('.subsection');
            allSubsections.forEach(sub => sub.classList.add('hidden'));
            
            
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
        
        
        feelingBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const feeling = this.getAttribute('data-feeling');
                const categoryId = feelingToCategory[feeling];
                if (categoryId) {
                    showSubsection(categoryId);
                }
            });
        });
        
        
        categoryCards.forEach(card => {
            card.addEventListener('click', function() {
                const categoryId = this.getAttribute('data-category');
                if (categoryId) {
                    showSubsection(categoryId);
                }
            });
        });
        
        
        backBtn.addEventListener('click', backToMain);
        
        // Resetar ao trocar de página
        window.addEventListener('pageChanged', function(e) {
            if (e.detail === 'metas') {
                backToMain();
            }
        });
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEquilibrioDigital);
    } else {
        initEquilibrioDigital();
    }
})();



//18.SISTEMA DE NOTIFICAÇÕES


(function() {
    const notificationsBtn = document.getElementById('notifications-btn');
    const notificationsDropdown = document.getElementById('notifications-dropdown');
    const notificationsList = document.getElementById('notifications-list');
    const notificationBadge = document.getElementById('notification-badge');
    const markAllReadBtn = document.getElementById('mark-all-read');
    
    // Notificações fake
    const fakeNotifications = [
        {
            id: 1,
            type: 'post',
            user: 'Clara Ferreira',
            userEmail: 'clara.ferreira@email.com',
            message: 'fez uma nova publicação',
            time: '5 min atrás',
            read: false,
            icon: 'bi-chat-square-text-fill',
            color: 'text-blue-500'
        },
        {
            id: 2,
            type: 'suggestion',
            message: 'Sugestão de atividade: Pintar um quadro',
            time: '15 min atrás',
            read: false,
            icon: 'bi-lightbulb-fill',
            color: 'text-yellow-500'
        },
        {
            id: 3,
            type: 'post',
            user: 'Mariana Saraiva',
            userEmail: 'mariana.saraiva@email.com',
            message: 'compartilhou uma experiência de leitura',
            time: '1 hora atrás',
            read: false,
            icon: 'bi-book-fill',
            color: 'text-purple-500'
        },
        {
            id: 4,
            type: 'suggestion',
            message: 'Sugestão de atividade: Caminhar no parque',
            time: '2 horas atrás',
            read: false,
            icon: 'bi-tree-fill',
            color: 'text-green-500'
        },
        {
            id: 5,
            type: 'post',
            user: 'Rafael Melquiades',
            userEmail: 'rafael.melquiades@email.com',
            message: 'postou sobre uma sessão de meditação',
            time: '3 horas atrás',
            read: false,
            icon: 'bi-peace',
            color: 'text-indigo-500'
        },
        {
            id: 6,
            type: 'suggestion',
            message: 'Sugestão de atividade: Aprender violão',
            time: '5 horas atrás',
            read: false,
            icon: 'bi-music-note-beamed',
            color: 'text-pink-500'
        },
        {
            id: 7,
            type: 'post',
            user: 'Yohan Costa',
            userEmail: 'yohan.costa@email.com',
            message: 'compartilhou fotos de uma trilha',
            time: '6 horas atrás',
            read: false,
            icon: 'bi-image-fill',
            color: 'text-orange-500'
        },
        {
            id: 8,
            type: 'suggestion',
            message: 'Sugestão de atividade: Fazer origami',
            time: '8 horas atrás',
            read: false,
            icon: 'bi-scissors',
            color: 'text-red-500'
        }
    ];
    
    let notifications = [...fakeNotifications];
    
    // Renderizar notificações
    function renderNotifications() {
        notificationsList.innerHTML = '';
        const unreadCount = notifications.filter(n => !n.read).length;
        
        if (unreadCount > 0) {
            notificationBadge.textContent = unreadCount;
            notificationBadge.classList.remove('hidden');
        } else {
            notificationBadge.classList.add('hidden');
        }
        
        if (notifications.length === 0) {
            notificationsList.innerHTML = `
                <div class="p-8 text-center text-gray-500">
                    <i class="bi bi-bell-slash text-4xl mb-2"></i>
                    <p class="text-sm">Nenhuma notificação</p>
                </div>
            `;
            return;
        }
        
        notifications.forEach(notification => {
            const notifDiv = document.createElement('div');
            notifDiv.className = `p-4 border-b border-gray-100 hover:bg-gray-50 transition-all cursor-pointer ${!notification.read ? 'bg-blue-50' : ''}`;
            notifDiv.dataset.notificationId = notification.id;
            
            if (notification.type === 'post') {
                notifDiv.innerHTML = `
                    <div class="flex items-start gap-3">
                        ${getUserAvatar(notification.userEmail, notification.user, 'w-10 h-10')}
                        <div class="flex-1">
                            <p class="text-sm">
                                <span class="font-semibold text-secondary-foreground">${notification.user}</span>
                                <span class="text-gray-600"> ${notification.message}</span>
                            </p>
                            <p class="text-xs text-gray-500 mt-1">
                                <i class="bi bi-clock mr-1"></i>${notification.time}
                            </p>
                        </div>
                        ${!notification.read ? '<div class="w-2 h-2 bg-blue-500 rounded-full"></div>' : ''}
                    </div>
                `;
            } else {
                notifDiv.innerHTML = `
                    <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style="background: #64c46f;">
                            <i class="bi ${notification.icon} text-white"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm text-gray-700">${notification.message}</p>
                            <p class="text-xs text-gray-500 mt-1">
                                <i class="bi bi-clock mr-1"></i>${notification.time}
                            </p>
                        </div>
                        ${!notification.read ? '<div class="w-2 h-2 bg-blue-500 rounded-full"></div>' : ''}
                    </div>
                `;
            }
            
            notifDiv.addEventListener('click', () => handleNotificationClick(notification));
            notificationsList.appendChild(notifDiv);
        });
    }
    
    
    function handleNotificationClick(notification) {
        notification.read = true;
        renderNotifications();
    
        notificationsDropdown.classList.add('hidden');
        
        if (notification.type === 'post') {
            showPage('home');
            setTimeout(() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 100);
        } else if (notification.type === 'suggestion') {
            showPage('sugestoes');
        }
    }
    
    
    if (notificationsBtn) {
        notificationsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notificationsDropdown.classList.toggle('hidden');
        });
    }
    
    // Marcar todas como lidas
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', () => {
            notifications.forEach(n => n.read = true);
            renderNotifications();
        });
    }
    
    
    document.addEventListener('click', (e) => {
        if (!notificationsBtn?.contains(e.target) && !notificationsDropdown?.contains(e.target)) {
            notificationsDropdown?.classList.add('hidden');
        }
    });
    
    renderNotifications();
})();
 //E FINALMENTE CHEGAMOS AO FIM!!! ass: evedpxd