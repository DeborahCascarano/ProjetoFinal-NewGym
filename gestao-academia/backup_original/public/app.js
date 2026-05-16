async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

function showToast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.style.background = isError ? '#991b1b' : '#111827';
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

function setApiStatus(ok) {
  const el = document.getElementById('apiStatus');
  el.textContent = ok ? 'API: online' : 'API: offline';
  el.style.background = ok ? '#065f46' : '#7f1d1d';
}

async function loadModalidades() {
  const { items } = await request('/modalidades');
  const list = document.getElementById('modalidadesList');
  list.innerHTML = '';
  for (const row of items) {
    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.innerHTML = `<span>#${row.codmodalidade} - ${row.nome}</span>
      <button class="delete-btn" data-id="${row.codmodalidade}" data-type="modalidades" style="background: #991b1b; padding: 2px 8px; font-size: 0.8em; margin-left: 10px;">Apagar</button>`;
    list.appendChild(li);
  }
}

async function loadPlanos() {
  const { items } = await request('/planos');
  const list = document.getElementById('planosList');
  const select = document.getElementById('alunoPlano');
  list.innerHTML = '';
  select.innerHTML = '<option value="">Selecione um plano</option>';

  for (const row of items) {
    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.innerHTML = `<span>#${row.codplano} - ${row.nome} (R$ ${Number(row.mensalidade).toFixed(2)}) - ${row.nivel}</span>
      <button class="delete-btn" data-id="${row.codplano}" data-type="planos" style="background: #991b1b; padding: 2px 8px; font-size: 0.8em; margin-left: 10px;">Apagar</button>`;
    list.appendChild(li);

    const opt = document.createElement('option');
    opt.value = String(row.codplano);
    opt.textContent = `${row.nome} - R$ ${Number(row.mensalidade).toFixed(2)}`;
    select.appendChild(opt);
  }
}

async function loadAlunos() {
  const { items } = await request('/alunos');
  const list = document.getElementById('alunosList');
  list.innerHTML = '';
  for (const row of items) {
    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.innerHTML = `<span>#${row.codaluno} - ${row.nome} - CPF ${row.cpf} - Plano: ${row.plano}</span>
      <button class="delete-btn" data-id="${row.codaluno}" data-type="alunos" style="background: #991b1b; padding: 2px 8px; font-size: 0.8em; margin-left: 10px;">Apagar</button>`;
    list.appendChild(li);
  }
}

async function refreshAll() {
  await Promise.all([loadModalidades(), loadPlanos(), loadAlunos()]);
}

document.getElementById('modalidadeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const nome = document.getElementById('modalidadeNome').value.trim();
    await request('/modalidades', { method: 'POST', body: JSON.stringify({ nome }) });
    document.getElementById('modalidadeNome').value = '';
    await loadModalidades();
    showToast('Modalidade cadastrada com sucesso');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('planoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const nome = document.getElementById('planoNome').value.trim();
    const mensalidade = Number(document.getElementById('planoMensalidade').value);
    const codnivelfk = Number(document.getElementById('planoNivel').value);
    await request('/planos', {
      method: 'POST',
      body: JSON.stringify({ nome, mensalidade, codnivelfk }),
    });
    document.getElementById('planoForm').reset();
    await loadPlanos();
    showToast('Plano cadastrado com sucesso');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('alunoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const nome = document.getElementById('alunoNome').value.trim();
    const cpf = document.getElementById('alunoCpf').value.trim();
    const datanasc = document.getElementById('alunoDataNasc').value;
    const codplanofk = Number(document.getElementById('alunoPlano').value);
    await request('/alunos', {
      method: 'POST',
      body: JSON.stringify({ nome, cpf, datanasc, codplanofk }),
    });
    document.getElementById('alunoForm').reset();
    await loadAlunos();
    showToast('Aluno cadastrado com sucesso');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('reloadData').addEventListener('click', async () => {
  try {
    await refreshAll();
    showToast('Listas atualizadas');
  } catch (err) {
    showToast(err.message, true);
  }
});

// Event delegation for delete buttons
document.addEventListener('click', async (e) => {
  if (e.target.classList.contains('delete-btn')) {
    const type = e.target.getAttribute('data-type');
    const id = e.target.getAttribute('data-id');
    const msgMap = {
      modalidades: 'Tem certeza que deseja apagar esta modalidade? (Isso apagará as turmas associadas)',
      planos: 'Tem certeza que deseja apagar este plano? (Isso apagará os alunos associados)',
      alunos: 'Tem certeza que deseja apagar este aluno?'
    };
    if (!confirm(msgMap[type] || 'Tem certeza que deseja apagar este item?')) return;
    
    try {
      await request(`/${type}/${id}`, { method: 'DELETE' });
      await refreshAll();
      showToast('Item apagado com sucesso');
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

(async () => {
  try {
    await request('/health');
    setApiStatus(true);
    await refreshAll();
  } catch {
    setApiStatus(false);
  }
})();

