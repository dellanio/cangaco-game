// O servidor de desenvolvimento de um medidor guarda as dependencias empacotadas numa pasta so dele. Na do projeto ele deixaria, com o MESMO hash de
// configuracao, so as que a pagina medida usa: o roteiro seguinte confiaria nessa lista, acharia falta no meio da carga e a pagina quebraria com 504.
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const servidorProprio = (nome, resto = {}) => ({ root: RAIZ, cacheDir: path.join(tmpdir(), `pianco-${nome}`), ...resto });
