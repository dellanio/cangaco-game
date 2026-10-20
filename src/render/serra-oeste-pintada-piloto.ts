import corpo from '../../assets/sprites/resources/pintados/western_mountain/base.png?url';
import ferroPresente from '../../assets/sprites/resources/pintados/western_mountain/veios/ferro/presente.png?url';
import ferroReduzido from '../../assets/sprites/resources/pintados/western_mountain/veios/ferro/reduzido.png?url';
import ferroRemanescente from '../../assets/sprites/resources/pintados/western_mountain/veios/ferro/remanescente.png?url';
import ouroPresente from '../../assets/sprites/resources/pintados/western_mountain/veios/ouro/presente.png?url';
import ouroReduzido from '../../assets/sprites/resources/pintados/western_mountain/veios/ouro/reduzido.png?url';
import ouroRemanescente from '../../assets/sprites/resources/pintados/western_mountain/veios/ouro/remanescente.png?url';
export const texturasDaSerraOeste: Readonly<Record<string, string>> = {
  'serra-oeste:corpo': corpo,
  'serra-oeste:iron_ore:presente': ferroPresente, 'serra-oeste:iron_ore:reduzido': ferroReduzido, 'serra-oeste:iron_ore:remanescente': ferroRemanescente,
  'serra-oeste:gold_ore:presente': ouroPresente, 'serra-oeste:gold_ore:reduzido': ouroReduzido, 'serra-oeste:gold_ore:remanescente': ouroRemanescente,
};
