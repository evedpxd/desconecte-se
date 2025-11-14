// 1. Seleção dos Elementos
const elements = {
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
};

// 2. Funções Gerais

// Alternar visibilidade da sidebar (modo mobile)
function toggleSidebar(open) {
    if (open) {
        elements.sidebar.classList.add('open');
        elements.sidebarOverlay.classList.remove('hidden');
        elements.sidebarOverlay.classList.add('opacity-100');
    } else {
        elements.sidebar.classList.remove('open');
        elements.sidebarOverlay.classList.add('hidden');
        elements.sidebarOverlay.classList.remove('opacity-100');
    }
}

// Alternar entre páginas
function showPage(pageId) {
    elements.allPages.forEach(page => page.classList.add('hidden-page'));
    document.getElementById(`${pageId}-page`).classList.remove('hidden-page');

    elements.sidebarLinks.forEach(link => link.classList.remove('active'));
    const activeLink = document.querySelector(`[data-page="${pageId}"]`);
    if (activeLink) activeLink.classList.add('active');

    // Fechar sidebar automaticamente em mobile
    toggleSidebar(false);
}

// Mudar imagem do perfil
function updateProfilePhoto(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        elements.profileImg.src = e.target.result;
        elements.headerProfileImg.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// 3. Eventos Gerais

// Abrir e fechar sidebar
elements.menuToggleBtn?.addEventListener('click', () => toggleSidebar(true));
elements.closeSidebarBtn?.addEventListener('click', () => toggleSidebar(false));
elements.sidebarOverlay?.addEventListener('click', () => toggleSidebar(false));

// Navegação entre páginas
elements.sidebarLinks.forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        const pageId = link.getAttribute('data-page');
        showPage(pageId);
    });
});

// Abrir página de perfil (em vez de modal)
elements.profileBtn?.addEventListener('click', () => {
    showPage('perfil');
});

// Fechar modal de perfil
elements.closeModalBtn?.addEventListener('click', () => {
    elements.profileModal.classList.add('hidden');
});

// Atualizar foto de perfil
elements.editPhotoBtn?.addEventListener('click', () => {
    elements.profilePhotoInput.click();
});
elements.profilePhotoInput?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) updateProfilePhoto(file);
});

// Salvar perfil
elements.profileForm?.addEventListener('submit', e => {
    e.preventDefault();
    const name = elements.profileNameInput.value.trim();
    const email = elements.profileEmailInput.value.trim();
    elements.headerName.textContent = name || 'Usuário';
    elements.profileModal.classList.add('hidden');
});

// Logout
elements.logoutBtn?.addEventListener('click', () => {
    // Limpar sessão do localStorage
    localStorage.removeItem('current_user_email');
    // Redirecionar para a página de login
    window.location.href = './index.html';
});

// 4. Rotina (Posts)

elements.uploadBtn?.addEventListener('click', () => {
    elements.postImageInput.click();
});

elements.postImageInput?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = event => {
            elements.previewImg.src = event.target.result;
            elements.imagePreview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
});

elements.removeImageBtn?.addEventListener('click', () => {
    elements.imagePreview.classList.add('hidden');
    elements.postImageInput.value = '';
});

// Criar novo post
elements.postForm?.addEventListener('submit', e => {
    e.preventDefault();
    const text = document.getElementById('post-text').value.trim();
    const category = document.getElementById('post-category').value;
    const imgSrc = elements.previewImg.src;

    if (!text) {
        alert('Descreva sua atividade antes de publicar!');
        return;
    }

    const post = document.createElement('div');
    post.className = 'p-4 border rounded-lg bg-gray-50';
    post.innerHTML = `
        <p class="text-sm font-semibold text-primary mb-2">${category || 'Atividade'}</p>
        <p class="text-gray-700 mb-3">${text}</p>
        ${imgSrc ? `<img src="${imgSrc}" class="w-full h-48 object-cover rounded-lg mb-2">` : ''}
    `;
    elements.postsContainer.prepend(post);

    elements.emptyPosts.classList.add('hidden');
    e.target.reset();
    elements.imagePreview.classList.add('hidden');
    elements.previewImg.src = '';
});

// 5. Metas

elements.metasForm?.addEventListener('submit', e => {
    e.preventDefault();
    const horas = elements.horasOfflineInput.value;
    const horarios = elements.horariosLivresInput.value.trim();

    alert(`Meta salva!\nHoras offline: ${horas}\nHorários livres: ${horarios}`);
});

// 6. Inicialização

document.addEventListener('DOMContentLoaded', () => {
    showPage('home');
});
