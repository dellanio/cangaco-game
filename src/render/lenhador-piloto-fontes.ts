import dados from '../../assets/sprites/previas/lenhador-piloto/woodcutter.json';
import url from '../../assets/sprites/previas/lenhador-piloto/woodcutter.png?url';
import entrada from '../../assets/sprites/previas/lenhador-piloto/entrada.json';
import type { EntradaDeCamada } from './manifesto';
export const piloto = { entrada: entrada as unknown as EntradaDeCamada,
  atlas: { chave: 'unidade:woodcutter:piloto', url, dados } };
