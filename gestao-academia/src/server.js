const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { initDb, run, get, all } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));

// ---- Multer config for photo upload ----
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens (jpg, jpeg, png, gif, webp) são permitidas'));
    }
  },
});

// ---- Upload endpoint ----
app.post('/upload', upload.single('foto'), (req, res) => {
  if (!req.file) return sendError(res, 400, 'Nenhum arquivo enviado');
  const url = '/uploads/' + req.file.filename;
  res.json({ url });
});

// ---- Delete uploaded file ----
app.delete('/upload', (req, res) => {
  const filePath = path.join(uploadsDir, path.basename(req.body?.url || ''));
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.status(204).send();
});

function toNumber(v, fb = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
}

function requiredString(v) {
  const s = v != null ? String(v).trim() : '';
  return s;
}

function asIsoDateString(v) {
  const s = requiredString(v);
  if (!s) return '';
  // aceita YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/', (_req, res) => {
  res.json({
    app: 'New Gym API',
    status: 'online',
    health: '/health',
    docs: '/health (status) e docs/EXAMPLES.md no projeto local',
  });
});
app.get('/app', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ---- Relatórios
app.get('/relatorios/turmas/:codturma', async (req, res) => {
  const codturma = toNumber(req.params.codturma, NaN);
  if (!Number.isFinite(codturma) || codturma <= 0) return sendError(res, 400, 'codturma inválido');

  const turma = await get(
    `SELECT t.codturma, t.horario, t.vagas, t.codmodalidadefk, m.nome AS modalidade
     FROM turmas t
     JOIN modalidades m ON m.codmodalidade = t.codmodalidadefk
     WHERE t.codturma = ?`,
    [codturma]
  );
  if (!turma) return sendError(res, 404, 'Turma não encontrada');

  const alunos = await all(
    `SELECT a.codaluno, a.nome, a.cpf, ta.datamatricula
     FROM turmaalunos ta
     JOIN alunos a ON a.codaluno = ta.codalunofk
     WHERE ta.codturmafk = ?
     ORDER BY a.nome ASC`,
    [codturma]
  );
  const totalMatriculados = alunos.length;
  const vagasRestantes = Math.max(0, toNumber(turma.vagas) - totalMatriculados);
  return res.json({
    turma,
    totalMatriculados,
    vagasRestantes,
    alunos,
  });
});

app.get('/relatorios/instrutores/:codinstrutor/treinos', async (req, res) => {
  const codinstrutor = toNumber(req.params.codinstrutor, NaN);
  if (!Number.isFinite(codinstrutor) || codinstrutor <= 0) return sendError(res, 400, 'codinstrutor inválido');

  const instrutor = await get('SELECT codinstrutor, nome, cref FROM instrutores WHERE codinstrutor = ?', [codinstrutor]);
  if (!instrutor) return sendError(res, 404, 'Instrutor não encontrado');

  const treinos = await all(
    'SELECT codtreino, nome, objetivo FROM treinos WHERE codinstrutorfk = ? ORDER BY codtreino DESC',
    [codinstrutor]
  );
  return res.json({ instrutor, treinos });
});

// ---- Equipamentos
app.get('/equipamentos', async (_req, res) => {
  const rows = await all('SELECT codequipamento, nome, datamanutencao, foto FROM equipamentos ORDER BY codequipamento DESC');
  res.json({ items: rows });
});

app.get('/equipamentos/:id', async (req, res) => {
  const row = await get('SELECT codequipamento, nome, datamanutencao, foto FROM equipamentos WHERE codequipamento = ?', [
    req.params.id,
  ]);
  if (!row) return sendError(res, 404, 'Equipamento não encontrado');
  res.json({ item: row });
});

app.post('/equipamentos', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const datamanutencao = req.body?.datamanutencao ? asIsoDateString(req.body.datamanutencao) : null;
  if (!nome) return sendError(res, 400, 'Informe nome');
  const foto = req.body?.foto || null;
  const r = await run('INSERT INTO equipamentos (nome, datamanutencao, foto) VALUES (?, ?, ?)', [nome, datamanutencao, foto]);
  res.status(201).json({ codequipamento: r.lastID });
});

app.patch('/equipamentos/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'Nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.datamanutencao !== undefined) {
    const dm = req.body.datamanutencao ? asIsoDateString(req.body.datamanutencao) : null;
    sets.push('datamanutencao = ?');
    params.push(dm);
  }
  if (req.body?.foto !== undefined) {
    sets.push('foto = ?');
    params.push(req.body.foto || null);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE equipamentos SET ${sets.join(', ')} WHERE codequipamento = ?`, params);
  res.json({ ok: true });
});

app.delete('/equipamentos/:id', async (req, res) => {
  await run('DELETE FROM equipamentos WHERE codequipamento = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Níveis de acesso
app.get('/niveis-acesso', async (_req, res) => {
  const rows = await all('SELECT codnivel, descricao FROM niveisacesso ORDER BY codnivel ASC');
  res.json({ items: rows });
});

app.get('/niveis-acesso/:id', async (req, res) => {
  const row = await get('SELECT codnivel, descricao FROM niveisacesso WHERE codnivel = ?', [req.params.id]);
  if (!row) return sendError(res, 404, 'Nível não encontrado');
  res.json({ item: row });
});

app.post('/niveis-acesso', async (req, res) => {
  const descricao = requiredString(req.body?.descricao).toLowerCase();
  if (!descricao) return sendError(res, 400, 'Informe descricao');
  if (!['comum', 'premium'].includes(descricao)) return sendError(res, 400, 'descricao deve ser comum ou premium');
  const r = await run('INSERT INTO niveisacesso (descricao) VALUES (?)', [descricao]);
  res.status(201).json({ codnivel: r.lastID });
});

app.patch('/niveis-acesso/:id', async (req, res) => {
  const descricao = requiredString(req.body?.descricao).toLowerCase();
  if (!descricao) return sendError(res, 400, 'Informe descricao');
  if (!['comum', 'premium'].includes(descricao)) return sendError(res, 400, 'descricao deve ser comum ou premium');
  await run('UPDATE niveisacesso SET descricao = ? WHERE codnivel = ?', [descricao, req.params.id]);
  res.json({ ok: true });
});

app.delete('/niveis-acesso/:id', async (req, res) => {
  await run('DELETE FROM niveisacesso WHERE codnivel = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Planos
app.get('/planos', async (_req, res) => {
  const rows = await all(
    `SELECT p.codplano, p.nome, p.mensalidade, p.codnivelfk, n.descricao AS nivel
     FROM planos p
     JOIN niveisacesso n ON n.codnivel = p.codnivelfk
     ORDER BY p.codplano DESC`
  );
  res.json({ items: rows });
});

app.get('/planos/:id', async (req, res) => {
  const row = await get(
    `SELECT p.codplano, p.nome, p.mensalidade, p.codnivelfk, n.descricao AS nivel
     FROM planos p
     JOIN niveisacesso n ON n.codnivel = p.codnivelfk
     WHERE p.codplano = ?`,
    [req.params.id]
  );
  if (!row) return sendError(res, 404, 'Plano não encontrado');
  res.json({ item: row });
});

app.post('/planos', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const mensalidade = toNumber(req.body?.mensalidade, NaN);
  const codnivelfk = toNumber(req.body?.codnivelfk, NaN);
  if (!nome) return sendError(res, 400, 'Informe nome');
  if (!Number.isFinite(mensalidade) || mensalidade < 0) return sendError(res, 400, 'mensalidade inválida');
  if (!Number.isFinite(codnivelfk) || codnivelfk <= 0) return sendError(res, 400, 'codnivelfk inválido');
  const nivel = await get('SELECT codnivel FROM niveisacesso WHERE codnivel = ?', [codnivelfk]);
  if (!nivel) return sendError(res, 400, 'Nível informado não existe');
  const r = await run('INSERT INTO planos (nome, mensalidade, codnivelfk) VALUES (?, ?, ?)', [
    nome,
    mensalidade,
    codnivelfk,
  ]);
  res.status(201).json({ codplano: r.lastID });
});

app.patch('/planos/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.mensalidade !== undefined) {
    const mensalidade = toNumber(req.body.mensalidade, NaN);
    if (!Number.isFinite(mensalidade) || mensalidade < 0) return sendError(res, 400, 'mensalidade inválida');
    sets.push('mensalidade = ?');
    params.push(mensalidade);
  }
  if (req.body?.codnivelfk !== undefined) {
    const codnivelfk = toNumber(req.body.codnivelfk, NaN);
    if (!Number.isFinite(codnivelfk) || codnivelfk <= 0) return sendError(res, 400, 'codnivelfk inválido');
    const nivel = await get('SELECT codnivel FROM niveisacesso WHERE codnivel = ?', [codnivelfk]);
    if (!nivel) return sendError(res, 400, 'Nível informado não existe');
    sets.push('codnivelfk = ?');
    params.push(codnivelfk);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE planos SET ${sets.join(', ')} WHERE codplano = ?`, params);
  res.json({ ok: true });
});

app.delete('/planos/:id', async (req, res) => {
  await run('DELETE FROM alunos WHERE codplanofk = ?', [req.params.id]);
  await run('DELETE FROM planos WHERE codplano = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Alunos
app.get('/alunos', async (_req, res) => {
  const rows = await all(
    `SELECT a.codaluno, a.nome, a.cpf, a.datanasc, a.codplanofk, a.foto, p.nome AS plano
     FROM alunos a
     JOIN planos p ON p.codplano = a.codplanofk
     ORDER BY a.codaluno DESC`
  );
  res.json({ items: rows });
});

app.get('/alunos/:id', async (req, res) => {
  const row = await get(
    `SELECT a.codaluno, a.nome, a.cpf, a.datanasc, a.codplanofk, a.foto, p.nome AS plano
     FROM alunos a
     JOIN planos p ON p.codplano = a.codplanofk
     WHERE a.codaluno = ?`,
    [req.params.id]
  );
  if (!row) return sendError(res, 404, 'Aluno não encontrado');
  res.json({ item: row });
});

app.post('/alunos', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const cpf = requiredString(req.body?.cpf);
  const datanasc = asIsoDateString(req.body?.datanasc);
  const codplanofk = toNumber(req.body?.codplanofk, NaN);
  if (!nome) return sendError(res, 400, 'Informe nome');
  if (!cpf || cpf.length < 11) return sendError(res, 400, 'CPF inválido');
  if (!datanasc) return sendError(res, 400, 'datanasc inválida (use YYYY-MM-DD)');
  if (!Number.isFinite(codplanofk) || codplanofk <= 0) return sendError(res, 400, 'codplanofk inválido');
  const plano = await get('SELECT codplano FROM planos WHERE codplano = ?', [codplanofk]);
  if (!plano) return sendError(res, 400, 'Plano informado não existe');
  try {
    const foto = req.body?.foto || null;
    const r = await run('INSERT INTO alunos (nome, cpf, datanasc, codplanofk, foto) VALUES (?, ?, ?, ?, ?)', [
      nome,
      cpf,
      datanasc,
      codplanofk,
      foto,
    ]);
    res.status(201).json({ codaluno: r.lastID });
  } catch (e) {
    if (String(e?.message || '').toLowerCase().includes('unique')) {
      return sendError(res, 409, 'CPF já cadastrado');
    }
    throw e;
  }
});

app.patch('/alunos/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.cpf !== undefined) {
    const cpf = requiredString(req.body.cpf);
    if (!cpf || cpf.length < 11) return sendError(res, 400, 'CPF inválido');
    sets.push('cpf = ?');
    params.push(cpf);
  }
  if (req.body?.datanasc !== undefined) {
    const datanasc = asIsoDateString(req.body.datanasc);
    if (!datanasc) return sendError(res, 400, 'datanasc inválida');
    sets.push('datanasc = ?');
    params.push(datanasc);
  }
  if (req.body?.codplanofk !== undefined) {
    const codplanofk = toNumber(req.body.codplanofk, NaN);
    if (!Number.isFinite(codplanofk) || codplanofk <= 0) return sendError(res, 400, 'codplanofk inválido');
    const plano = await get('SELECT codplano FROM planos WHERE codplano = ?', [codplanofk]);
    if (!plano) return sendError(res, 400, 'Plano informado não existe');
    sets.push('codplanofk = ?');
    params.push(codplanofk);
  }
  if (req.body?.foto !== undefined) {
    sets.push('foto = ?');
    params.push(req.body.foto || null);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE alunos SET ${sets.join(', ')} WHERE codaluno = ?`, params);
  res.json({ ok: true });
});

app.delete('/alunos/:id', async (req, res) => {
  await run('DELETE FROM alunos WHERE codaluno = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Instrutores
app.get('/instrutores', async (_req, res) => {
  const rows = await all('SELECT codinstrutor, nome, cref, foto FROM instrutores ORDER BY codinstrutor DESC');
  res.json({ items: rows });
});

app.get('/instrutores/:id', async (req, res) => {
  const row = await get('SELECT codinstrutor, nome, cref, foto FROM instrutores WHERE codinstrutor = ?', [req.params.id]);
  if (!row) return sendError(res, 404, 'Instrutor não encontrado');
  res.json({ item: row });
});

app.post('/instrutores', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const cref = requiredString(req.body?.cref);
  if (!nome) return sendError(res, 400, 'Informe nome');
  if (!cref) return sendError(res, 400, 'Informe cref');
  try {
    const foto = req.body?.foto || null;
    const r = await run('INSERT INTO instrutores (nome, cref, foto) VALUES (?, ?, ?)', [nome, cref, foto]);
    res.status(201).json({ codinstrutor: r.lastID });
  } catch (e) {
    if (String(e?.message || '').toLowerCase().includes('unique')) {
      return sendError(res, 409, 'CREF já cadastrado');
    }
    throw e;
  }
});

app.patch('/instrutores/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.cref !== undefined) {
    const cref = requiredString(req.body.cref);
    if (!cref) return sendError(res, 400, 'cref inválido');
    sets.push('cref = ?');
    params.push(cref);
  }
  if (req.body?.foto !== undefined) {
    sets.push('foto = ?');
    params.push(req.body.foto || null);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE instrutores SET ${sets.join(', ')} WHERE codinstrutor = ?`, params);
  res.json({ ok: true });
});

app.delete('/instrutores/:id', async (req, res) => {
  await run('DELETE FROM instrutores WHERE codinstrutor = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Treinos
app.get('/treinos', async (_req, res) => {
  const rows = await all(
    `SELECT t.codtreino, t.nome, t.objetivo, t.codinstrutorfk, i.nome AS instrutor
     FROM treinos t
     JOIN instrutores i ON i.codinstrutor = t.codinstrutorfk
     ORDER BY t.codtreino DESC`
  );
  res.json({ items: rows });
});

app.get('/treinos/:id', async (req, res) => {
  const row = await get(
    `SELECT t.codtreino, t.nome, t.objetivo, t.codinstrutorfk, i.nome AS instrutor
     FROM treinos t
     JOIN instrutores i ON i.codinstrutor = t.codinstrutorfk
     WHERE t.codtreino = ?`,
    [req.params.id]
  );
  if (!row) return sendError(res, 404, 'Treino não encontrado');
  res.json({ item: row });
});

app.post('/treinos', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const objetivo = requiredString(req.body?.objetivo);
  const codinstrutorfk = toNumber(req.body?.codinstrutorfk, NaN);
  if (!nome) return sendError(res, 400, 'Informe nome');
  if (!objetivo) return sendError(res, 400, 'Informe objetivo');
  if (!Number.isFinite(codinstrutorfk) || codinstrutorfk <= 0) return sendError(res, 400, 'codinstrutorfk inválido');
  const instr = await get('SELECT codinstrutor FROM instrutores WHERE codinstrutor = ?', [codinstrutorfk]);
  if (!instr) return sendError(res, 400, 'Instrutor informado não existe');
  const r = await run('INSERT INTO treinos (nome, objetivo, codinstrutorfk) VALUES (?, ?, ?)', [
    nome,
    objetivo,
    codinstrutorfk,
  ]);
  res.status(201).json({ codtreino: r.lastID });
});

app.patch('/treinos/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.objetivo !== undefined) {
    const objetivo = requiredString(req.body.objetivo);
    if (!objetivo) return sendError(res, 400, 'objetivo inválido');
    sets.push('objetivo = ?');
    params.push(objetivo);
  }
  if (req.body?.codinstrutorfk !== undefined) {
    const codinstrutorfk = toNumber(req.body.codinstrutorfk, NaN);
    if (!Number.isFinite(codinstrutorfk) || codinstrutorfk <= 0) return sendError(res, 400, 'codinstrutorfk inválido');
    const instr = await get('SELECT codinstrutor FROM instrutores WHERE codinstrutor = ?', [codinstrutorfk]);
    if (!instr) return sendError(res, 400, 'Instrutor informado não existe');
    sets.push('codinstrutorfk = ?');
    params.push(codinstrutorfk);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE treinos SET ${sets.join(', ')} WHERE codtreino = ?`, params);
  res.json({ ok: true });
});

app.delete('/treinos/:id', async (req, res) => {
  await run('DELETE FROM treinos WHERE codtreino = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Exercícios
app.get('/exercicios', async (_req, res) => {
  const rows = await all('SELECT codexercicio, nome, grupomuscular, foto FROM exercicios ORDER BY codexercicio DESC');
  res.json({ items: rows });
});

app.get('/exercicios/:id', async (req, res) => {
  const row = await get('SELECT codexercicio, nome, grupomuscular, foto FROM exercicios WHERE codexercicio = ?', [
    req.params.id,
  ]);
  if (!row) return sendError(res, 404, 'Exercício não encontrado');
  res.json({ item: row });
});

app.post('/exercicios', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const grupomuscular = requiredString(req.body?.grupomuscular);
  if (!nome) return sendError(res, 400, 'Informe nome');
  if (!grupomuscular) return sendError(res, 400, 'Informe grupomuscular');
  const foto = req.body?.foto || null;
  const r = await run('INSERT INTO exercicios (nome, grupomuscular, foto) VALUES (?, ?, ?)', [nome, grupomuscular, foto]);
  res.status(201).json({ codexercicio: r.lastID });
});

app.patch('/exercicios/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.grupomuscular !== undefined) {
    const gm = requiredString(req.body.grupomuscular);
    if (!gm) return sendError(res, 400, 'grupomuscular inválido');
    sets.push('grupomuscular = ?');
    params.push(gm);
  }
  if (req.body?.foto !== undefined) {
    sets.push('foto = ?');
    params.push(req.body.foto || null);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE exercicios SET ${sets.join(', ')} WHERE codexercicio = ?`, params);
  res.json({ ok: true });
});

app.delete('/exercicios/:id', async (req, res) => {
  await run('DELETE FROM exercicios WHERE codexercicio = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Avaliações físicas
app.get('/avaliacoes-fisicas', async (_req, res) => {
  const rows = await all(
    `SELECT af.codavaliacao, af.peso, af.bfpercentual, af.codalunofk, af.dataavaliacao, a.nome AS aluno
     FROM avaliacoesfisicas af
     JOIN alunos a ON a.codaluno = af.codalunofk
     ORDER BY af.codavaliacao DESC`
  );
  res.json({ items: rows });
});

app.get('/avaliacoes-fisicas/:id', async (req, res) => {
  const row = await get(
    `SELECT af.codavaliacao, af.peso, af.bfpercentual, af.codalunofk, af.dataavaliacao, a.nome AS aluno
     FROM avaliacoesfisicas af
     JOIN alunos a ON a.codaluno = af.codalunofk
     WHERE af.codavaliacao = ?`,
    [req.params.id]
  );
  if (!row) return sendError(res, 404, 'Avaliação não encontrada');
  res.json({ item: row });
});

app.post('/avaliacoes-fisicas', async (req, res) => {
  const peso = toNumber(req.body?.peso, NaN);
  const bfpercentual = toNumber(req.body?.bfpercentual, NaN);
  const codalunofk = toNumber(req.body?.codalunofk, NaN);
  const dataavaliacao = req.body?.dataavaliacao ? asIsoDateString(req.body.dataavaliacao) : null;
  if (!Number.isFinite(peso) || peso <= 0) return sendError(res, 400, 'peso inválido');
  if (!Number.isFinite(bfpercentual) || bfpercentual < 0 || bfpercentual > 100) return sendError(res, 400, 'bfpercentual inválido');
  if (!Number.isFinite(codalunofk) || codalunofk <= 0) return sendError(res, 400, 'codalunofk inválido');
  const aluno = await get('SELECT codaluno FROM alunos WHERE codaluno = ?', [codalunofk]);
  if (!aluno) return sendError(res, 400, 'Aluno informado não existe');
  const r = await run(
    'INSERT INTO avaliacoesfisicas (peso, bfpercentual, codalunofk, dataavaliacao) VALUES (?, ?, ?, COALESCE(?, date(\'now\')))',
    [peso, bfpercentual, codalunofk, dataavaliacao]
  );
  res.status(201).json({ codavaliacao: r.lastID });
});

app.patch('/avaliacoes-fisicas/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.peso !== undefined) {
    const peso = toNumber(req.body.peso, NaN);
    if (!Number.isFinite(peso) || peso <= 0) return sendError(res, 400, 'peso inválido');
    sets.push('peso = ?');
    params.push(peso);
  }
  if (req.body?.bfpercentual !== undefined) {
    const bf = toNumber(req.body.bfpercentual, NaN);
    if (!Number.isFinite(bf) || bf < 0 || bf > 100) return sendError(res, 400, 'bfpercentual inválido');
    sets.push('bfpercentual = ?');
    params.push(bf);
  }
  if (req.body?.codalunofk !== undefined) {
    const codalunofk = toNumber(req.body.codalunofk, NaN);
    if (!Number.isFinite(codalunofk) || codalunofk <= 0) return sendError(res, 400, 'codalunofk inválido');
    const aluno = await get('SELECT codaluno FROM alunos WHERE codaluno = ?', [codalunofk]);
    if (!aluno) return sendError(res, 400, 'Aluno informado não existe');
    sets.push('codalunofk = ?');
    params.push(codalunofk);
  }
  if (req.body?.dataavaliacao !== undefined) {
    const da = req.body.dataavaliacao ? asIsoDateString(req.body.dataavaliacao) : null;
    sets.push('dataavaliacao = COALESCE(?, dataavaliacao)');
    params.push(da);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE avaliacoesfisicas SET ${sets.join(', ')} WHERE codavaliacao = ?`, params);
  res.json({ ok: true });
});

app.delete('/avaliacoes-fisicas/:id', async (req, res) => {
  await run('DELETE FROM avaliacoesfisicas WHERE codavaliacao = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Modalidades
app.get('/modalidades', async (_req, res) => {
  const rows = await all('SELECT codmodalidade, nome, foto FROM modalidades ORDER BY codmodalidade DESC');
  res.json({ items: rows });
});

app.get('/modalidades/:id', async (req, res) => {
  const row = await get('SELECT codmodalidade, nome, foto FROM modalidades WHERE codmodalidade = ?', [req.params.id]);
  if (!row) return sendError(res, 404, 'Modalidade não encontrada');
  res.json({ item: row });
});

app.post('/modalidades', async (req, res) => {
  const nome = requiredString(req.body?.nome);
  const foto = req.body?.foto || null;
  if (!nome) return sendError(res, 400, 'Informe nome');
  try {
    const r = await run('INSERT INTO modalidades (nome, foto) VALUES (?, ?)', [nome, foto]);
    res.status(201).json({ codmodalidade: r.lastID });
  } catch (e) {
    if (String(e?.message || '').toLowerCase().includes('unique')) {
      return sendError(res, 409, 'Modalidade já cadastrada');
    }
    throw e;
  }
});

app.patch('/modalidades/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.nome !== undefined) {
    const nome = requiredString(req.body.nome);
    if (!nome) return sendError(res, 400, 'nome inválido');
    sets.push('nome = ?');
    params.push(nome);
  }
  if (req.body?.foto !== undefined) {
    sets.push('foto = ?');
    params.push(req.body.foto || null);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE modalidades SET ${sets.join(', ')} WHERE codmodalidade = ?`, params);
  res.json({ ok: true });
});

app.delete('/modalidades/:id', async (req, res) => {
  await run('DELETE FROM turmas WHERE codmodalidadefk = ?', [req.params.id]);
  await run('DELETE FROM modalidades WHERE codmodalidade = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Turmas
app.get('/turmas', async (_req, res) => {
  const rows = await all(
    `SELECT t.codturma, t.horario, t.vagas, t.codmodalidadefk, m.nome AS modalidade
     FROM turmas t
     JOIN modalidades m ON m.codmodalidade = t.codmodalidadefk
     ORDER BY t.codturma DESC`
  );
  res.json({ items: rows });
});

app.get('/turmas/:id', async (req, res) => {
  const row = await get(
    `SELECT t.codturma, t.horario, t.vagas, t.codmodalidadefk, m.nome AS modalidade
     FROM turmas t
     JOIN modalidades m ON m.codmodalidade = t.codmodalidadefk
     WHERE t.codturma = ?`,
    [req.params.id]
  );
  if (!row) return sendError(res, 404, 'Turma não encontrada');
  res.json({ item: row });
});

app.post('/turmas', async (req, res) => {
  const horario = requiredString(req.body?.horario);
  const vagas = toNumber(req.body?.vagas, NaN);
  const codmodalidadefk = toNumber(req.body?.codmodalidadefk, NaN);
  if (!horario) return sendError(res, 400, 'Informe horario');
  if (!Number.isFinite(vagas) || vagas < 0) return sendError(res, 400, 'vagas inválidas');
  if (!Number.isFinite(codmodalidadefk) || codmodalidadefk <= 0) return sendError(res, 400, 'codmodalidadefk inválido');
  const mod = await get('SELECT codmodalidade FROM modalidades WHERE codmodalidade = ?', [codmodalidadefk]);
  if (!mod) return sendError(res, 400, 'Modalidade informada não existe');
  const r = await run('INSERT INTO turmas (horario, vagas, codmodalidadefk) VALUES (?, ?, ?)', [
    horario,
    vagas,
    codmodalidadefk,
  ]);
  res.status(201).json({ codturma: r.lastID });
});

app.patch('/turmas/:id', async (req, res) => {
  const sets = [];
  const params = [];
  if (req.body?.horario !== undefined) {
    const horario = requiredString(req.body.horario);
    if (!horario) return sendError(res, 400, 'horario inválido');
    sets.push('horario = ?');
    params.push(horario);
  }
  if (req.body?.vagas !== undefined) {
    const vagas = toNumber(req.body.vagas, NaN);
    if (!Number.isFinite(vagas) || vagas < 0) return sendError(res, 400, 'vagas inválidas');
    sets.push('vagas = ?');
    params.push(vagas);
  }
  if (req.body?.codmodalidadefk !== undefined) {
    const codmodalidadefk = toNumber(req.body.codmodalidadefk, NaN);
    if (!Number.isFinite(codmodalidadefk) || codmodalidadefk <= 0) return sendError(res, 400, 'codmodalidadefk inválido');
    const mod = await get('SELECT codmodalidade FROM modalidades WHERE codmodalidade = ?', [codmodalidadefk]);
    if (!mod) return sendError(res, 400, 'Modalidade informada não existe');
    sets.push('codmodalidadefk = ?');
    params.push(codmodalidadefk);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(req.params.id);
  await run(`UPDATE turmas SET ${sets.join(', ')} WHERE codturma = ?`, params);
  res.json({ ok: true });
});

app.delete('/turmas/:id', async (req, res) => {
  await run('DELETE FROM turmas WHERE codturma = ?', [req.params.id]);
  res.status(204).send();
});

// ---- Relacionamento N:N TreinoExercicio
app.get('/treinos/:codtreino/exercicios', async (req, res) => {
  const codtreino = toNumber(req.params.codtreino, NaN);
  if (!Number.isFinite(codtreino) || codtreino <= 0) return sendError(res, 400, 'codtreino inválido');
  const rows = await all(
    `SELECT te.codtreinofk, te.codexerciciofk, te.series, te.repeticoes, e.nome, e.grupomuscular
     FROM treinoexercicio te
     JOIN exercicios e ON e.codexercicio = te.codexerciciofk
     WHERE te.codtreinofk = ?
     ORDER BY e.nome ASC`,
    [codtreino]
  );
  res.json({ items: rows });
});

app.post('/treinos/:codtreino/exercicios', async (req, res) => {
  const codtreino = toNumber(req.params.codtreino, NaN);
  const codexerciciofk = toNumber(req.body?.codexerciciofk, NaN);
  const series = toNumber(req.body?.series, NaN);
  const repeticoes = toNumber(req.body?.repeticoes, NaN);
  if (!Number.isFinite(codtreino) || codtreino <= 0) return sendError(res, 400, 'codtreino inválido');
  if (!Number.isFinite(codexerciciofk) || codexerciciofk <= 0) return sendError(res, 400, 'codexerciciofk inválido');
  if (!Number.isFinite(series) || series <= 0) return sendError(res, 400, 'series inválidas');
  if (!Number.isFinite(repeticoes) || repeticoes <= 0) return sendError(res, 400, 'repeticoes inválidas');
  const treino = await get('SELECT codtreino FROM treinos WHERE codtreino = ?', [codtreino]);
  if (!treino) return sendError(res, 400, 'Treino informado não existe');
  const ex = await get('SELECT codexercicio FROM exercicios WHERE codexercicio = ?', [codexerciciofk]);
  if (!ex) return sendError(res, 400, 'Exercício informado não existe');
  await run(
    'INSERT INTO treinoexercicio (codtreinofk, codexerciciofk, series, repeticoes) VALUES (?, ?, ?, ?)',
    [codtreino, codexerciciofk, series, repeticoes]
  );
  res.status(201).json({ ok: true });
});

app.patch('/treinos/:codtreino/exercicios/:codexercicio', async (req, res) => {
  const codtreino = toNumber(req.params.codtreino, NaN);
  const codexerciciofk = toNumber(req.params.codexercicio, NaN);
  if (!Number.isFinite(codtreino) || codtreino <= 0) return sendError(res, 400, 'codtreino inválido');
  if (!Number.isFinite(codexerciciofk) || codexerciciofk <= 0) return sendError(res, 400, 'codexercicio inválido');
  const sets = [];
  const params = [];
  if (req.body?.series !== undefined) {
    const series = toNumber(req.body.series, NaN);
    if (!Number.isFinite(series) || series <= 0) return sendError(res, 400, 'series inválidas');
    sets.push('series = ?');
    params.push(series);
  }
  if (req.body?.repeticoes !== undefined) {
    const reps = toNumber(req.body.repeticoes, NaN);
    if (!Number.isFinite(reps) || reps <= 0) return sendError(res, 400, 'repeticoes inválidas');
    sets.push('repeticoes = ?');
    params.push(reps);
  }
  if (!sets.length) return sendError(res, 400, 'Informe ao menos um campo');
  params.push(codtreino, codexerciciofk);
  await run(`UPDATE treinoexercicio SET ${sets.join(', ')} WHERE codtreinofk = ? AND codexerciciofk = ?`, params);
  res.json({ ok: true });
});

app.delete('/treinos/:codtreino/exercicios/:codexercicio', async (req, res) => {
  const codtreino = toNumber(req.params.codtreino, NaN);
  const codexerciciofk = toNumber(req.params.codexercicio, NaN);
  if (!Number.isFinite(codtreino) || codtreino <= 0) return sendError(res, 400, 'codtreino inválido');
  if (!Number.isFinite(codexerciciofk) || codexerciciofk <= 0) return sendError(res, 400, 'codexercicio inválido');
  await run('DELETE FROM treinoexercicio WHERE codtreinofk = ? AND codexerciciofk = ?', [codtreino, codexerciciofk]);
  res.status(204).send();
});

// ---- Relacionamento N:N TurmaAlunos
app.get('/turmas/:codturma/alunos', async (req, res) => {
  const codturma = toNumber(req.params.codturma, NaN);
  if (!Number.isFinite(codturma) || codturma <= 0) return sendError(res, 400, 'codturma inválido');
  const rows = await all(
    `SELECT ta.codturmafk, ta.codalunofk, ta.datamatricula, a.nome, a.cpf
     FROM turmaalunos ta
     JOIN alunos a ON a.codaluno = ta.codalunofk
     WHERE ta.codturmafk = ?
     ORDER BY a.nome ASC`,
    [codturma]
  );
  res.json({ items: rows });
});

app.post('/turmas/:codturma/alunos', async (req, res) => {
  const codturma = toNumber(req.params.codturma, NaN);
  const codalunofk = toNumber(req.body?.codalunofk, NaN);
  const datamatricula = req.body?.datamatricula ? asIsoDateString(req.body.datamatricula) : null;
  if (!Number.isFinite(codturma) || codturma <= 0) return sendError(res, 400, 'codturma inválido');
  if (!Number.isFinite(codalunofk) || codalunofk <= 0) return sendError(res, 400, 'codalunofk inválido');
  const turma = await get('SELECT codturma, vagas FROM turmas WHERE codturma = ?', [codturma]);
  if (!turma) return sendError(res, 400, 'Turma informada não existe');
  const aluno = await get('SELECT codaluno FROM alunos WHERE codaluno = ?', [codalunofk]);
  if (!aluno) return sendError(res, 400, 'Aluno informado não existe');
  const count = await get('SELECT COUNT(*) AS c FROM turmaalunos WHERE codturmafk = ?', [codturma]);
  if (toNumber(count?.c) >= toNumber(turma?.vagas)) return sendError(res, 409, 'Turma sem vagas');
  await run(
    'INSERT INTO turmaalunos (codturmafk, codalunofk, datamatricula) VALUES (?, ?, COALESCE(?, date(\'now\')))',
    [codturma, codalunofk, datamatricula]
  );
  res.status(201).json({ ok: true });
});

app.delete('/turmas/:codturma/alunos/:codaluno', async (req, res) => {
  const codturma = toNumber(req.params.codturma, NaN);
  const codaluno = toNumber(req.params.codaluno, NaN);
  if (!Number.isFinite(codturma) || codturma <= 0) return sendError(res, 400, 'codturma inválido');
  if (!Number.isFinite(codaluno) || codaluno <= 0) return sendError(res, 400, 'codaluno inválido');
  await run('DELETE FROM turmaalunos WHERE codturmafk = ? AND codalunofk = ?', [codturma, codaluno]);
  res.status(204).send();
});

app.use((err, _req, res, _next) => {
  console.error('[new-gym] erro:', err);
  res.status(500).json({ error: 'Erro interno', details: err?.message || String(err) });
});

const PORT = Number(process.env.PORT || 3334);

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`New Gym API em http://localhost:${PORT}`);
    });
  })
  .catch((e) => {
    console.error('Falha ao iniciar DB:', e);
    process.exit(1);
  });

