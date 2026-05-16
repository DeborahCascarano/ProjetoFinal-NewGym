/* ============================================================
   NEW GYM - Frontend Completo (SPA)
   ============================================================ */

// ===================== CONFIG =====================
const API_BASE = '';

// ===================== HELPERS =====================
async function request(path, options = {}) {
  const fetchOptions = { ...options };
  const res = await fetch(`${API_BASE}${path}`, {
    headers: fetchOptions.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...fetchOptions,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro HTTP ${res.status}`);
  return data;
}

function $(id) { return document.getElementById(id); }

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

function formatCurrency(v) {
  return `R$ ${Number(v).toFixed(2).replace('.', ',')}`;
}

// ===================== TOAST =====================
function showToast(message, type = 'success') {
  const container = $('toastContainer');
  const icons = {
    success: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `${icons[type] || icons.info} ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ===================== MODAL =====================
function openModal({ title, body, footer, size = '' }) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modalOverlay';
  const modal = document.createElement('div');
  modal.className = `modal ${size}`;
  modal.innerHTML = `<div class="modal-header"><h3>${title}</h3><button class="modal-close" onclick="closeModal()"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>`;
  const bodyEl = document.createElement('div');
  bodyEl.className = 'modal-body';
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else bodyEl.appendChild(body);
  modal.appendChild(bodyEl);
  if (footer) {
    const footerEl = document.createElement('div');
    footerEl.className = 'modal-footer';
    if (typeof footer === 'string') footerEl.innerHTML = footer;
    else footerEl.appendChild(footer);
    modal.appendChild(footerEl);
  }
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
}

function closeModal() {
  const el = $('modalOverlay');
  if (el) el.remove();
}

// ===================== CONFIRM =====================
function showConfirm({ title, message, type = 'warning', confirmText = 'Confirmar', cancelText = 'Cancelar', onConfirm }) {
  const icons = {
    warning: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    danger: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
  };
  const body = document.createElement('div');
  body.className = 'confirm-dialog';
  body.innerHTML = `<div class="confirm-icon ${type}">${icons[type] || icons.warning}</div><h3>${title}</h3><p>${message}</p>`;
  const actions = document.createElement('div');
  actions.className = 'confirm-actions';
  actions.innerHTML = `<button class="btn btn-secondary" onclick="closeModal()">${cancelText}</button><button class="btn ${type === 'danger' ? 'btn-danger' : 'btn-primary'}" id="confirmBtn">${confirmText}</button>`;
  body.appendChild(actions);
  openModal({ title: 'Confirmação', body, size: 'modal-sm' });
  $('confirmBtn').addEventListener('click', () => { closeModal(); onConfirm(); });
}

// ===================== THEME =====================
function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem('newgym-theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const icon = $('themeIcon');
  if (!icon) return;
  if (theme === 'dark') {
    icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  } else {
    icon.innerHTML = '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>';
  }
}

// ===================== SIDEBAR =====================
function toggleSidebar() {
  $('sidebar').classList.toggle('open');
  $('sidebarOverlay').classList.toggle('open');
}

// ===================== NAVIGATION =====================
let currentSection = 'dashboard';

function navigateTo(section) {
  currentSection = section;
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.section === section);
  });
  if (window.innerWidth <= 768) {
    $('sidebar').classList.remove('open');
    $('sidebarOverlay').classList.remove('open');
  }
  window.location.hash = section;
  renderSection(section);
}

function handleHashChange() {
  const hash = window.location.hash.slice(1) || 'dashboard';
  navigateTo(hash);
}

// ===================== RENDER ENGINE =====================
function renderSection(section) {
  const content = $('pageContent');
  content.innerHTML = '<div class="loading-container"><div class="spinner"></div><p>Carregando...</p></div>';
  const renderers = {
    dashboard: renderDashboard,
    alunos: () => renderCrudPage('alunos', 'Alunos', 'Gerenciamento de alunos', alunosConfig),
    planos: () => renderCrudPage('planos', 'Planos', 'Gerenciamento de planos', planosConfig),
    instrutores: () => renderCrudPage('instrutores', 'Instrutores', 'Gerenciamento de instrutores', instrutoresConfig),
    treinos: () => renderCrudPage('treinos', 'Treinos', 'Gerenciamento de treinos', treinosConfig),
    exercicios: () => renderCrudPage('exercicios', 'Exercícios', 'Gerenciamento de exercícios', exerciciosConfig),
    turmas: () => renderCrudPage('turmas', 'Turmas', 'Gerenciamento de turmas', turmasConfig),
    modalidades: () => renderCrudPage('modalidades', 'Modalidades', 'Gerenciamento de modalidades', modalidadesConfig),
    equipamentos: () => renderCrudPage('equipamentos', 'Equipamentos', 'Gerenciamento de equipamentos', equipamentosConfig),
    avaliacoes: () => renderCrudPage('avaliacoes-fisicas', 'Avaliações Físicas', 'Gerenciamento de avaliações físicas', avaliacoesConfig),
    relatorios: renderRelatorios,
  };
  const fn = renderers[section] || renderDashboard;
  setTimeout(() => fn(content), 50);
}

// ===================== CRUD CONFIGS =====================
const alunosConfig = {
  fields: [
    { name: 'nome', label: 'Nome', type: 'text', required: true },
    { name: 'cpf', label: 'CPF', type: 'text', required: true, placeholder: 'Somente números' },
    { name: 'datanasc', label: 'Data de Nascimento', type: 'date', required: true },
    { name: 'codplanofk', label: 'Plano', type: 'select', required: true, endpoint: '/planos', valueKey: 'codplano', textKey: 'nome' },
  ],
  hasPhoto: true,
  tableColumns: ['#', 'Nome', 'CPF', 'Nascimento', 'Plano'],
  itemName: 'Aluno',
  idKey: 'codaluno',
  createEndpoint: '/alunos',
  updateEndpoint: (id) => `/alunos/${id}`,
  deleteEndpoint: (id) => `/alunos/${id}`,
  loadEndpoint: '/alunos',
  mapItem: (item) => [item.codaluno, item.nome, item.cpf, formatDate(item.datanasc), item.plano],
};

const planosConfig = {
  fields: [
    { name: 'nome', label: 'Nome do Plano', type: 'text', required: true },
    { name: 'mensalidade', label: 'Mensalidade (R$)', type: 'number', required: true, step: '0.01' },
    { name: 'codnivelfk', label: 'Nível de Acesso', type: 'select', required: true, endpoint: '/niveis-acesso', valueKey: 'codnivel', textKey: 'descricao' },
  ],
  tableColumns: ['#', 'Nome', 'Mensalidade', 'Nível'],
  itemName: 'Plano',
  idKey: 'codplano',
  createEndpoint: '/planos',
  updateEndpoint: (id) => `/planos/${id}`,
  deleteEndpoint: (id) => `/planos/${id}`,
  loadEndpoint: '/planos',
  mapItem: (item) => [item.codplano, item.nome, formatCurrency(item.mensalidade), item.nivel],
};

const instrutoresConfig = {
  fields: [
    { name: 'nome', label: 'Nome', type: 'text', required: true },
    { name: 'cref', label: 'CREF', type: 'text', required: true },
  ],
  hasPhoto: true,
  tableColumns: ['#', 'Nome', 'CREF'],
  itemName: 'Instrutor',
  idKey: 'codinstrutor',
  createEndpoint: '/instrutores',
  updateEndpoint: (id) => `/instrutores/${id}`,
  deleteEndpoint: (id) => `/instrutores/${id}`,
  loadEndpoint: '/instrutores',
  mapItem: (item) => [item.codinstrutor, item.nome, item.cref],
};

const treinosConfig = {
  fields: [
    { name: 'nome', label: 'Nome do Treino', type: 'text', required: true },
    { name: 'objetivo', label: 'Objetivo', type: 'text', required: true },
    { name: 'codinstrutorfk', label: 'Instrutor', type: 'select', required: true, endpoint: '/instrutores', valueKey: 'codinstrutor', textKey: 'nome' },
  ],
  tableColumns: ['#', 'Nome', 'Objetivo', 'Instrutor'],
  itemName: 'Treino',
  idKey: 'codtreino',
  createEndpoint: '/treinos',
  updateEndpoint: (id) => `/treinos/${id}`,
  deleteEndpoint: (id) => `/treinos/${id}`,
  loadEndpoint: '/treinos',
  mapItem: (item) => [item.codtreino, item.nome, item.objetivo, item.instrutor],
};

const exerciciosConfig = {
  fields: [
    { name: 'nome', label: 'Nome do Exercício', type: 'text', required: true },
    { name: 'grupomuscular', label: 'Grupo Muscular', type: 'text', required: true },
  ],
  hasPhoto: true,
  tableColumns: ['#', 'Nome', 'Grupo Muscular'],
  itemName: 'Exercício',
  idKey: 'codexercicio',
  createEndpoint: '/exercicios',
  updateEndpoint: (id) => `/exercicios/${id}`,
  deleteEndpoint: (id) => `/exercicios/${id}`,
  loadEndpoint: '/exercicios',
  mapItem: (item) => [item.codexercicio, item.nome, item.grupomuscular],
};

const turmasConfig = {
  fields: [
    { name: 'horario', label: 'Horário', type: 'text', required: true, placeholder: 'Ex: Seg e Qua 08:00-09:00' },
    { name: 'vagas', label: 'Vagas', type: 'number', required: true },
    { name: 'codmodalidadefk', label: 'Modalidade', type: 'select', required: true, endpoint: '/modalidades', valueKey: 'codmodalidade', textKey: 'nome' },
  ],
  tableColumns: ['#', 'Horário', 'Vagas', 'Modalidade'],
  itemName: 'Turma',
  idKey: 'codturma',
  createEndpoint: '/turmas',
  updateEndpoint: (id) => `/turmas/${id}`,
  deleteEndpoint: (id) => `/turmas/${id}`,
  loadEndpoint: '/turmas',
  mapItem: (item) => [item.codturma, item.horario, item.vagas, item.modalidade],
};

const modalidadesConfig = {
  fields: [
    { name: 'nome', label: 'Nome da Modalidade', type: 'text', required: true },
  ],
  hasPhoto: true,
  tableColumns: ['#', 'Nome'],
  itemName: 'Modalidade',
  idKey: 'codmodalidade',
  createEndpoint: '/modalidades',
  updateEndpoint: (id) => `/modalidades/${id}`,
  deleteEndpoint: (id) => `/modalidades/${id}`,
  loadEndpoint: '/modalidades',
  mapItem: (item) => [item.codmodalidade, item.nome],
};

const equipamentosConfig = {
  fields: [
    { name: 'nome', label: 'Nome do Equipamento', type: 'text', required: true },
    { name: 'datamanutencao', label: 'Data de Manutenção', type: 'date' },
  ],
  hasPhoto: true,
  tableColumns: ['#', 'Nome', 'Data Manutenção'],
  itemName: 'Equipamento',
  idKey: 'codequipamento',
  createEndpoint: '/equipamentos',
  updateEndpoint: (id) => `/equipamentos/${id}`,
  deleteEndpoint: (id) => `/equipamentos/${id}`,
  loadEndpoint: '/equipamentos',
  mapItem: (item) => [item.codequipamento, item.nome, formatDate(item.datamanutencao)],
};

const avaliacoesConfig = {
  fields: [
    { name: 'codalunofk', label: 'Aluno', type: 'select', required: true, endpoint: '/alunos', valueKey: 'codaluno', textKey: 'nome' },
    { name: 'peso', label: 'Peso (kg)', type: 'number', required: true, step: '0.1' },
    { name: 'bfpercentual', label: '% Gordura', type: 'number', required: true, step: '0.1' },
    { name: 'dataavaliacao', label: 'Data da Avaliação', type: 'date' },
  ],
  tableColumns: ['#', 'Aluno', 'Peso', '% Gordura', 'Data'],
  itemName: 'Avaliação',
  idKey: 'codavaliacao',
  createEndpoint: '/avaliacoes-fisicas',
  updateEndpoint: (id) => `/avaliacoes-fisicas/${id}`,
  deleteEndpoint: (id) => `/avaliacoes-fisicas/${id}`,
  loadEndpoint: '/avaliacoes-fisicas',
  mapItem: (item) => [item.codavaliacao, item.aluno, `${item.peso} kg`, `${item.bfpercentual}%`, formatDate(item.dataavaliacao)],
};

// ===================== CRUD RENDERER =====================
function renderCrudPage(endpoint, title, description, config) {
  const container = $('pageContent');
  let data = [];
  let searchTerm = '';
  let currentPage = 1;
  const perPage = 10;

  async function loadData() {
    try {
      const result = await request(config.loadEndpoint);
      data = result.items || [];
      render();
    } catch (err) {
      container.innerHTML = '';
      container.appendChild(renderError(err.message, loadData));
    }
  }

  function getFiltered() {
    if (!searchTerm) return data;
    const term = searchTerm.toLowerCase();
    return data.filter(item =>
      Object.values(item).some(v => String(v).toLowerCase().includes(term))
    );
  }

  function render() {
    const filtered = getFiltered();
    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const paginated = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h2>${title}</h2>
          <p>${description}</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" onclick="openCrudForm('${endpoint}')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Novo ${config.itemName}
          </button>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3>${title}</h3>
          <span class="badge badge-primary">${filtered.length} registro(s)</span>
        </div>
        <div class="card-body">
          <div class="search-bar">
            <div class="search-input-wrapper">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="search" placeholder="Buscar ${config.itemName.toLowerCase()}..." oninput="crudSearch('${endpoint}', this.value)" value="${searchTerm}">
            </div>
          </div>
          ${paginated.length === 0
            ? `<div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                <h3>Nenhum ${config.itemName.toLowerCase()} encontrado</h3>
                <p>Cadastre novos registros para visualizá-los aqui.</p>
                <button class="btn btn-primary" onclick="openCrudForm('${endpoint}')">Novo ${config.itemName}</button>
              </div>`
            : `<div class="table-container"><table>
                <thead><tr>${config.tableColumns.map(c => `<th>${c}</th>`).join('')}<th style="text-align:right">Ações</th></tr></thead>
                <tbody>${paginated.map((item, idx) => {
                  const id = item[config.idKey];
                  const rowData = config.mapItem(item);
                  // Replace first column (ID) with sequential number
                  rowData[0] = idx + 1;
                  return `<tr>
                    ${rowData.map(v => `<td>${v}</td>`).join('')}
                    <td class="table-actions">
                      <button class="btn btn-sm btn-secondary" onclick="viewCrudItem('${endpoint}', ${id})" title="Visualizar">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      <button class="btn btn-sm btn-warning" onclick="editCrudItem('${endpoint}', ${id})" title="Editar">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button class="btn btn-sm btn-danger" onclick="deleteCrudItem('${endpoint}', ${id})" title="Excluir">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </td>
                  </tr>`;
                }).join('')}</tbody></table></div>
                ${totalPages > 1 ? `<div class="pagination">
                  <button onclick="crudPage('${endpoint}', ${currentPage - 1})" ${currentPage <= 1 ? 'disabled' : ''}>&laquo;</button>
                  <span class="pagination-info">Página ${currentPage} de ${totalPages}</span>
                  <button onclick="crudPage('${endpoint}', ${currentPage + 1})" ${currentPage >= totalPages ? 'disabled' : ''}>&raquo;</button>
                </div>` : ''}`
          }
        </div>
      </div>
    `;
  }

  // Store state globally for this endpoint
  window[`_crud_${endpoint}`] = { loadData, search: (v) => { searchTerm = v; currentPage = 1; render(); }, page: (p) => { currentPage = p; render(); } };

  loadData();
}

// Global CRUD helpers
function crudSearch(ep, val) {
  const state = window[`_crud_${ep}`];
  if (state) state.search(val);
}

function crudPage(ep, p) {
  const state = window[`_crud_${ep}`];
  if (state && p >= 1) state.page(p);
}

// ===================== PHOTO UPLOAD COMPONENT =====================
function createPhotoUploader(currentPhoto, onPhotoChange) {
  const container = document.createElement('div');
  container.className = 'photo-uploader';

  const preview = document.createElement('div');
  preview.className = 'photo-preview';

  const img = document.createElement('img');
  img.alt = 'Foto';
  if (currentPhoto) {
    img.src = currentPhoto;
    img.style.display = 'block';
  } else {
    img.style.display = 'none';
  }
  preview.appendChild(img);

  const placeholder = document.createElement('div');
  placeholder.className = 'photo-placeholder';
  placeholder.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
    <span>Adicionar Foto</span>
  `;
  if (!currentPhoto) placeholder.style.display = 'flex';
  preview.appendChild(placeholder);

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/jpeg,image/png,image/gif,image/webp';
  fileInput.style.display = 'none';

  const actions = document.createElement('div');
  actions.className = 'photo-actions';

  const uploadBtn = document.createElement('button');
  uploadBtn.type = 'button';
  uploadBtn.className = 'btn btn-sm btn-primary';
  uploadBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Upload';
  uploadBtn.title = 'Enviar foto';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn btn-sm btn-danger';
  removeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> Remover';
  removeBtn.title = 'Remover foto';
  if (!currentPhoto) removeBtn.style.display = 'none';

  actions.appendChild(uploadBtn);
  actions.appendChild(removeBtn);
  container.appendChild(preview);
  container.appendChild(fileInput);
  container.appendChild(actions);

  // Upload handler
  uploadBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 5MB', 'error');
      return;
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Apenas imagens (jpg, png, gif, webp) são permitidas', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('foto', file);

    try {
      uploadBtn.disabled = true;
      uploadBtn.textContent = 'Enviando...';
      const result = await request('/upload', { method: 'POST', body: formData });
      const photoUrl = result.url;
      img.src = photoUrl;
      img.style.display = 'block';
      placeholder.style.display = 'none';
      removeBtn.style.display = '';
      if (onPhotoChange) onPhotoChange(photoUrl);
      showToast('Foto enviada com sucesso!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      uploadBtn.disabled = false;
      uploadBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Upload';
    }
  });

  // Remove handler
  removeBtn.addEventListener('click', async () => {
    const oldUrl = img.src;
    img.src = '';
    img.style.display = 'none';
    placeholder.style.display = 'flex';
    removeBtn.style.display = 'none';
    if (onPhotoChange) onPhotoChange(null);

    // Try to delete the file from server
    if (oldUrl) {
      try {
        await request('/upload', { method: 'DELETE', body: JSON.stringify({ url: oldUrl }) });
      } catch {}
    }
  });

  return container;
}

// ===================== CRUD FORM =====================
function openCrudForm(endpoint) {
  const configs = { alunos: alunosConfig, planos: planosConfig, instrutores: instrutoresConfig, treinos: treinosConfig, exercicios: exerciciosConfig, turmas: turmasConfig, modalidades: modalidadesConfig, equipamentos: equipamentosConfig, 'avaliacoes-fisicas': avaliacoesConfig };
  const config = configs[endpoint];
  if (!config) return;
  renderCrudForm(null, config, endpoint);
}

function editCrudItem(endpoint, id) {
  const configs = { alunos: alunosConfig, planos: planosConfig, instrutores: instrutoresConfig, treinos: treinosConfig, exercicios: exerciciosConfig, turmas: turmasConfig, modalidades: modalidadesConfig, equipamentos: equipamentosConfig, 'avaliacoes-fisicas': avaliacoesConfig };
  const config = configs[endpoint];
  if (!config) return;
  request(`${config.loadEndpoint}/${id}`).then(result => {
    const item = result.item || result;
    renderCrudForm(item, config, endpoint);

  }).catch(err => {
    showToast(err.message, 'error');
  });
}

function renderCrudForm(item, config, endpoint) {
  const isEditing = !!item;
  const title = isEditing ? `Editar ${config.itemName}` : `Novo ${config.itemName}`;

  const form = document.createElement('form');
  form.id = 'crudForm';
  form.style.display = 'flex';
  form.style.flexDirection = 'column';
  form.style.gap = '16px';

  // Photo uploader (if config.hasPhoto)
  let currentPhoto = null;
  if (config.hasPhoto) {
    currentPhoto = item ? item.foto || null : null;
    const photoUploader = createPhotoUploader(currentPhoto, (url) => {
      currentPhoto = url;
    });
    form.appendChild(photoUploader);
  }

  // Fields
  config.fields.forEach(field => {
    const group = document.createElement('div');
    group.className = 'form-group';

    const label = document.createElement('label');
    label.htmlFor = `field_${field.name}`;
    label.textContent = field.label;
    if (field.required) {
      const req = document.createElement('span');
      req.style.color = 'var(--error)';
      req.textContent = ' *';
      label.appendChild(req);
    }
    group.appendChild(label);

    if (field.type === 'select') {
      const select = document.createElement('select');
      select.id = `field_${field.name}`;
      if (field.required) select.required = true;
      select.innerHTML = '<option value="">Carregando...</option>';
      group.appendChild(select);

      (async () => {
        try {
          const result = await request(field.endpoint);
          const options = result.items || [];
          select.innerHTML = '<option value="">Selecione...</option>';
          options.forEach(opt => {
            const el = document.createElement('option');
            el.value = opt[field.valueKey];
            el.textContent = opt[field.textKey];
            if (isEditing && item[field.name] == opt[field.valueKey]) {
              el.selected = true;
            }
            select.appendChild(el);
          });
        } catch (err) {
          select.innerHTML = '<option value="">Erro ao carregar</option>';
        }
      })();
    } else {
      const input = document.createElement('input');
      input.type = field.type;
      input.id = `field_${field.name}`;
      if (field.required) input.required = true;
      if (field.placeholder) input.placeholder = field.placeholder;
      if (field.step) input.step = field.step;
      if (isEditing && item[field.name] != null) {
        input.value = field.type === 'date'
          ? item[field.name] ? item[field.name].split('T')[0] : ''
          : item[field.name];
      }
      group.appendChild(input);
    }

    form.appendChild(group);
  });

  const footer = document.createElement('div');
  footer.style.display = 'flex';
  footer.style.justifyContent = 'flex-end';
  footer.style.gap = '8px';
  footer.style.marginTop = '8px';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-secondary';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.onclick = closeModal;

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn-primary';
  saveBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> ${isEditing ? 'Atualizar' : 'Salvar'}`;

  footer.appendChild(cancelBtn);
  footer.appendChild(saveBtn);
  form.appendChild(footer);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBtn.disabled = true;
    saveBtn.textContent = 'Salvando...';

    try {
      const body = {};
      config.fields.forEach(field => {
        const el = document.getElementById(`field_${field.name}`);
        if (el) {
          const val = el.value;
          body[field.name] = field.type === 'number' ? (val === '' ? null : Number(val)) : val;
        }
      });

      if (config.hasPhoto) {
        body.foto = currentPhoto || null;
      }

      if (isEditing) {
        await request(config.updateEndpoint(item[config.idKey]), {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        showToast(`${config.itemName} atualizado com sucesso!`);
      } else {
        await request(config.createEndpoint, {
          method: 'POST',
          body: JSON.stringify(body),
        });
        showToast(`${config.itemName} cadastrado com sucesso!`);
      }

      closeModal();
      const state = window[`_crud_${endpoint}`];
      if (state) state.loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> ${isEditing ? 'Atualizar' : 'Salvar'}`;
    }
  });

  openModal({ title, body: form, size: 'modal-lg' });
}

// ===================== VIEW ITEM =====================
function viewCrudItem(endpoint, id) {
  const configs = { alunos: alunosConfig, planos: planosConfig, instrutores: instrutoresConfig, treinos: treinosConfig, exercicios: exerciciosConfig, turmas: turmasConfig, modalidades: modalidadesConfig, equipamentos: equipamentosConfig, 'avaliacoes-fisicas': avaliacoesConfig };
  const config = configs[endpoint];
  if (!config) return;

  request(`${config.loadEndpoint}/${id}`).then(result => {
    const item = result.item || result;

    const body = document.createElement('div');

    // Photo display
    if (config.hasPhoto && item.foto) {
      const photoDiv = document.createElement('div');
      photoDiv.style.textAlign = 'center';
      photoDiv.style.marginBottom = '20px';
      const photoImg = document.createElement('img');
      photoImg.src = item.foto;
      photoImg.alt = `Foto do ${config.itemName}`;
      photoImg.style.width = '150px';
      photoImg.style.height = '150px';
      photoImg.style.borderRadius = '12px';
      photoImg.style.objectFit = 'cover';
      photoImg.style.border = '3px solid var(--border)';
      photoDiv.appendChild(photoImg);
      body.appendChild(photoDiv);
    }

    const grid = document.createElement('div');
    grid.className = 'detail-grid';

    config.fields.forEach(field => {
      const div = document.createElement('div');
      div.className = 'detail-item';
      const label = document.createElement('label');
      label.textContent = field.label;
      const span = document.createElement('span');
      let val = item[field.name];
      if (field.type === 'date' && val) {
        val = formatDate(val);
      }
      span.textContent = val != null ? val : '-';
      div.appendChild(label);
      div.appendChild(span);
      grid.appendChild(div);
    });

    body.appendChild(grid);

    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.justifyContent = 'flex-end';
    footer.style.gap = '8px';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-warning';
    editBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Editar';
    editBtn.onclick = () => { closeModal(); editCrudItem(endpoint, id); };

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-secondary';
    closeBtn.textContent = 'Fechar';
    closeBtn.onclick = closeModal;

    footer.appendChild(editBtn);
    footer.appendChild(closeBtn);

    openModal({ title: `${config.itemName} #${id}`, body, footer, size: 'modal-lg' });
  }).catch(err => {
    showToast(err.message, 'error');
  });
}

// ===================== DELETE ITEM =====================
function deleteCrudItem(endpoint, id) {
  const configs = { alunos: alunosConfig, planos: planosConfig, instrutores: instrutoresConfig, treinos: treinosConfig, exercicios: exerciciosConfig, turmas: turmasConfig, modalidades: modalidadesConfig, equipamentos: equipamentosConfig, 'avaliacoes-fisicas': avaliacoesConfig };
  const config = configs[endpoint];
  if (!config) return;

  showConfirm({
    title: `Excluir ${config.itemName}`,
    message: `Tem certeza que deseja excluir este ${config.itemName.toLowerCase()}? Esta ação não pode ser desfeita.`,
    type: 'danger',
    confirmText: 'Excluir',
    onConfirm: async () => {
      try {
        await request(config.deleteEndpoint(id), { method: 'DELETE' });
        showToast(`${config.itemName} excluído com sucesso!`);
        const state = window[`_crud_${endpoint}`];
        if (state) state.loadData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
  });
}

// ===================== DASHBOARD =====================
async function renderDashboard(container) {
  try {
    const [alunosRes, planosRes, instrutoresRes, treinosRes, turmasRes, modalidadesRes, equipamentosRes] = await Promise.all([
      request('/alunos'),
      request('/planos'),
      request('/instrutores'),
      request('/treinos'),
      request('/turmas'),
      request('/modalidades'),
      request('/equipamentos'),
    ]);

    const alunos = alunosRes.items || [];
    const planos = planosRes.items || [];
    const instrutores = instrutoresRes.items || [];
    const treinos = treinosRes.items || [];
    const turmas = turmasRes.items || [];
    const modalidades = modalidadesRes.items || [];
    const equipamentos = equipamentosRes.items || [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Visão geral do sistema</p>
        </div>
      </div>
      <div class="dashboard-grid">
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div class="stat-card-value">${alunos.length}</div>
          <div class="stat-card-label">Alunos</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          </div>
          <div class="stat-card-value">${planos.length}</div>
          <div class="stat-card-label">Planos</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>
          </div>
          <div class="stat-card-value">${instrutores.length}</div>
          <div class="stat-card-label">Instrutores</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>
          </div>
          <div class="stat-card-value">${treinos.length}</div>
          <div class="stat-card-label">Treinos</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          </div>
          <div class="stat-card-value">${turmas.length}</div>
          <div class="stat-card-label">Turmas</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div class="stat-card-value">${modalidades.length}</div>
          <div class="stat-card-label">Modalidades</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </div>
          <div class="stat-card-value">${equipamentos.length}</div>
          <div class="stat-card-label">Equipamentos</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3>Distribuição de Alunos por Plano</h3>
        </div>
        <div class="card-body">
          <div class="chart-container" id="dashboardChart">
            ${planos.map(plano => {
              const count = alunos.filter(a => a.codplanofk === plano.codplano).length;
              const max = Math.max(1, ...planos.map(p => alunos.filter(a => a.codplanofk === p.codplano).length));
              const pct = (count / max) * 100;
              const colors = ['blue', 'green', 'purple', 'orange', 'red', 'teal'];
              const color = colors[planos.indexOf(plano) % colors.length];
              return `
                <div class="chart-bar">
                  <div class="chart-bar-label">${plano.nome}</div>
                  <div class="chart-bar-track">
                    <div class="chart-bar-fill ${color}" style="width: ${pct}%">${count}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = '';
    container.appendChild(renderError(err.message, () => renderDashboard(container)));
  }
}

// ===================== RELATÓRIOS =====================
function renderRelatorios(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2>Relatórios</h2>
        <p>Relatórios do sistema</p>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <h3>Relatórios Disponíveis</h3>
      </div>
      <div class="card-body">
        <p style="color: var(--text-secondary); margin-bottom: 20px;">Selecione um relatório para visualizar:</p>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
          <div class="card" style="cursor: pointer;" onclick="showToast('Relatório de turmas - em breve', 'info')">
            <div class="card-body" style="text-align: center;">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--primary); margin-bottom: 12px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              <h4 style="margin-bottom: 4px;">Relatório de Turmas</h4>
              <p style="font-size: 13px; color: var(--text-secondary);">Visualize alunos matriculados por turma</p>
            </div>
          </div>
          <div class="card" style="cursor: pointer;" onclick="showToast('Relatório de instrutores - em breve', 'info')">
            <div class="card-body" style="text-align: center;">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--success); margin-bottom: 12px;"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>
              <h4 style="margin-bottom: 4px;">Relatório de Instrutores</h4>
              <p style="font-size: 13px; color: var(--text-secondary);">Visualize treinos por instrutor</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ===================== ERROR STATE =====================
function renderError(message, onRetry) {
  const div = document.createElement('div');
  div.className = 'error-state';
  div.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
    <h3>Erro ao carregar dados</h3>
    <p>${message}</p>
    <button class="btn btn-primary" onclick="(${onRetry.toString()})()">Tentar novamente</button>
  `;
  return div;
}

// ===================== INIT =====================
(async () => {
  // Load theme
  const savedTheme = localStorage.getItem('newgym-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  // Check API status
  try {
    await request('/health');
    const statusEl = $('apiStatus');
    statusEl.className = 'api-status online';
    statusEl.innerHTML = '<span class="dot"></span> API: online';
  } catch {
    const statusEl = $('apiStatus');
    statusEl.className = 'api-status offline';
    statusEl.innerHTML = '<span class="dot"></span> API: offline';
  }

  // Handle hash navigation
  window.addEventListener('hashchange', handleHashChange);

  // Initial render
  const hash = window.location.hash.slice(1) || 'dashboard';
  navigateTo(hash);
})();
