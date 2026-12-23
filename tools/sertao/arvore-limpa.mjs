// K-ENTREGA-PROVA-SE-REPETE — a arvore esta limpa? O registro apaga a prova antiga antes de medir de novo: o arquivo que o proprio
// medidor vai escrever nao conta. Qualquer outro mudado, novo ou apagado conta.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export function arvoreLimpaSalvo(raiz, saida) {
  const meu = path.relative(raiz, path.resolve(raiz, saida)).replaceAll('\\', '/');
  return execFileSync('git', ['status', '--short', '--untracked-files=all', '--', '.', `:(exclude,literal)${meu}`], { cwd: raiz, encoding: 'utf8' }).trim() === '';
}
