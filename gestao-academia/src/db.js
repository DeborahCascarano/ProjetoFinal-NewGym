const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, '..', 'data.sqlite');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function initDb() {
  await run('PRAGMA foreign_keys = ON');

  await run(`
    CREATE TABLE IF NOT EXISTS niveisacesso (
      codnivel INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT NOT NULL CHECK (descricao IN ('comum', 'premium'))
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS planos (
      codplano INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      mensalidade REAL NOT NULL CHECK (mensalidade >= 0),
      codnivelfk INTEGER NOT NULL,
      FOREIGN KEY (codnivelfk) REFERENCES niveisacesso(codnivel)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS alunos (
      codaluno INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cpf TEXT NOT NULL UNIQUE,
      datanasc TEXT NOT NULL,
      codplanofk INTEGER NOT NULL,
      foto TEXT DEFAULT NULL,
      FOREIGN KEY (codplanofk) REFERENCES planos(codplano)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS instrutores (
      codinstrutor INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cref TEXT NOT NULL UNIQUE,
      foto TEXT DEFAULT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS treinos (
      codtreino INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      objetivo TEXT NOT NULL,
      codinstrutorfk INTEGER NOT NULL,
      FOREIGN KEY (codinstrutorfk) REFERENCES instrutores(codinstrutor)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS exercicios (
      codexercicio INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      grupomuscular TEXT NOT NULL,
      foto TEXT DEFAULT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS avaliacoesfisicas (
      codavaliacao INTEGER PRIMARY KEY AUTOINCREMENT,
      peso REAL NOT NULL CHECK (peso > 0),
      bfpercentual REAL NOT NULL CHECK (bfpercentual >= 0 AND bfpercentual <= 100),
      codalunofk INTEGER NOT NULL,
      dataavaliacao TEXT NOT NULL DEFAULT (date('now')),
      FOREIGN KEY (codalunofk) REFERENCES alunos(codaluno) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS equipamentos (
      codequipamento INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      datamanutencao TEXT,
      foto TEXT DEFAULT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS modalidades (
      codmodalidade INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE,
      foto TEXT DEFAULT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS turmas (
      codturma INTEGER PRIMARY KEY AUTOINCREMENT,
      horario TEXT NOT NULL,
      vagas INTEGER NOT NULL CHECK (vagas >= 0),
      codmodalidadefk INTEGER NOT NULL,
      FOREIGN KEY (codmodalidadefk) REFERENCES modalidades(codmodalidade)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS treinoexercicio (
      codtreinofk INTEGER NOT NULL,
      codexerciciofk INTEGER NOT NULL,
      series INTEGER NOT NULL CHECK (series > 0),
      repeticoes INTEGER NOT NULL CHECK (repeticoes > 0),
      PRIMARY KEY (codtreinofk, codexerciciofk),
      FOREIGN KEY (codtreinofk) REFERENCES treinos(codtreino) ON DELETE CASCADE,
      FOREIGN KEY (codexerciciofk) REFERENCES exercicios(codexercicio) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS turmaalunos (
      codturmafk INTEGER NOT NULL,
      codalunofk INTEGER NOT NULL,
      datamatricula TEXT NOT NULL DEFAULT (date('now')),
      PRIMARY KEY (codturmafk, codalunofk),
      FOREIGN KEY (codturmafk) REFERENCES turmas(codturma) ON DELETE CASCADE,
      FOREIGN KEY (codalunofk) REFERENCES alunos(codaluno) ON DELETE CASCADE
    )
  `);

  // Migrations for existing tables (add foto column if not exists)
  const tables = ['alunos', 'instrutores', 'exercicios', 'equipamentos', 'modalidades'];
  for (const table of tables) {
    try {
      await run(`ALTER TABLE ${table} ADD COLUMN foto TEXT DEFAULT NULL`);
    } catch {
      // Column already exists, ignore
    }
  }

  // Seeds mínimos úteis
  await run(`INSERT OR IGNORE INTO niveisacesso (codnivel, descricao) VALUES (1, 'comum')`);
  await run(`INSERT OR IGNORE INTO niveisacesso (codnivel, descricao) VALUES (2, 'premium')`);
}

module.exports = {
  dbPath,
  run,
  get,
  all,
  initDb,
};

