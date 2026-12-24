// relatorio: duracao de cada teste ao lado do limite que vale para ele
import { writeFileSync } from 'node:fs'; import path from 'node:path';
export default class Limites {
  linhas = [];
  onTestCaseResult(t) {
    const r = t.result(); const d = t.diagnostic?.(); const ms = d?.duration ?? null; const limite = t.task?.timeout ?? null;
    if (r.state === 'skipped') return;
    this.linhas.push({ arquivo: path.relative(process.cwd(), t.module.moduleId).replaceAll('\\', '/'), linha: t.location?.line ?? null, nome: t.fullName, estado: r.state, ms, limite });
  }
  onTestRunEnd() { writeFileSync(process.env.LIMITES_SAIDA, JSON.stringify(this.linhas)); }
}
