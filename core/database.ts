import { DatabaseSync, type StatementSync } from "node:sqlite";

export class Database extends DatabaseSync {
  queries: Record<string, StatementSync>;

  constructor(path: string) {
    super(path);
    this.exec(`
      PRAGMA foreign_keys = 1;
      PRAGMA journal_mode = DELETE;
      PRAGMA synchronous = NORMAL;

      PRAGMA cache_size = 2000;
      PRAGMA busy_timeout = 5000;
      PRAGMA temp_store = MEMORY;
    `);

    this.queries = {};
  };

  query(sql: string) {
    if (!this.queries[sql]) {
      this.queries[sql] = this.prepare(sql);
    }
    return this.queries[sql];
  }

  seed() {
    const cursosMock = [
      {
        slug: 'curso-node',
        nome: 'Curso de Node.js',
        descricao: 'Aprenda Node.js do zero!',
        aulas: [
          { slug: 'aula-1', nome: 'Aula 1 - Introdução ao Node.js' },
          { slug: 'aula-2', nome: 'Aula 2 - Módulos e HTTP' },
          { slug: 'aula-3', nome: 'Aula 3 - Banco de Dados SQLite' },
        ],
      },
      {
        slug: 'java-script',
        nome: 'Curso de JavaScript',
        descricao: 'Curso de JavaScript do zero ao avançado',
        aulas: [
          { slug: 'aula-1', nome: 'Aula 1 - Variáveis e Tipos' },
          { slug: 'aula-2', nome: 'Aula 2 - Funções e Assincronismo' },
        ],
      },
      {
        slug: 'curso-typescript',
        nome: 'Curso de TypeScript',
        descricao: 'Tipagem estática na prática com Node.js',
        aulas: [
          { slug: 'aula-1', nome: 'Aula 1 - Tipos e Interfaces' },
          { slug: 'aula-2', nome: 'Aula 2 - Generics' },
        ],
      },
    ];

    const insertCurso = this.query(
      `INSERT OR IGNORE INTO "cursos" ("slug", "nome", "descricao") VALUES (?, ?, ?)`
    );
    const getCursoId = this.query(
      `SELECT "id" FROM "cursos" WHERE "slug" = ?`
    );
    const insertAula = this.query(
      `INSERT OR IGNORE INTO "aulas" ("curso_id", "slug", "nome") VALUES (?, ?, ?)`
    );

    this.exec('BEGIN');
    try {
      for (const curso of cursosMock) {
        insertCurso.run(curso.slug, curso.nome, curso.descricao);
        const row = getCursoId.get(curso.slug) as { id: number } | undefined;
        if (!row) continue;

        for (const aula of curso.aulas) {
          insertAula.run(row.id, aula.slug, aula.nome);
        }
      }
      this.exec('COMMIT');
      console.log('Seeds executados com sucesso!');
    } catch (error) {
      this.exec('ROLLBACK');
      throw error;
    }
  }
};

if (import.meta.main) {
  const db = new Database('./database.sqlite');
  db.seed();
  db.close();
}
