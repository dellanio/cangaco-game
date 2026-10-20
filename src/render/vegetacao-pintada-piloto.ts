import arvoreSecaInvernoUrl from '../../assets/sprites/vegetation/pintados/arvore-seca/inverno.png?url';
import arvoreSecaSecaUrl from '../../assets/sprites/vegetation/pintados/arvore-seca/seca.png?url';
import macambiraInvernoUrl from '../../assets/sprites/vegetation/pintados/macambira/inverno-2x.png?url';
import macambiraSecaUrl from '../../assets/sprites/vegetation/pintados/macambira/seca-2x.png?url';
import xiqueXiqueInvernoUrl from '../../assets/sprites/vegetation/pintados/xique-xique/inverno.png?url';
import xiqueXiqueSecaUrl from '../../assets/sprites/vegetation/pintados/xique-xique/seca.png?url';
import facheiroInvernoUrl from '../../assets/sprites/vegetation/pintados/facheiro/inverno.png?url';
import facheiroSecaUrl from '../../assets/sprites/vegetation/pintados/facheiro/seca.png?url';
import mandacaruInvernoUrl from '../../assets/sprites/vegetation/pintados/mandacaru/inverno.png?url';
import mandacaruSecaUrl from '../../assets/sprites/vegetation/pintados/mandacaru/seca.png?url';
import crescendo_2Url from '../../assets/sprites/vegetation/pintados/tree/crescendo_2.png?url';
import crescendo_1Url from '../../assets/sprites/vegetation/pintados/tree/crescendo_1.png?url';
import mudaUrl from '../../assets/sprites/vegetation/pintados/tree/muda.png?url';
// Carregado somente pelo modulo DEV de arte pintada; chaves normais preservadas.
import invernoUrl from '../../assets/sprites/vegetation/pintados/tree/inverno.png?url';
import secaUrl from '../../assets/sprites/vegetation/pintados/tree/seca.png?url';
export const texturasDaVegetacaoPintada: Readonly<Record<string,string>> = {
 'vegetacao:tree:muda': mudaUrl,
 'vegetacao:tree:crescendo_1': crescendo_1Url,
 'vegetacao:tree:crescendo_2': crescendo_2Url,
 'vegetacao:tree:mandacaru': mandacaruInvernoUrl,
 'vegetacao:tree:seca:mandacaru': mandacaruSecaUrl,
 'vegetacao:tree:presente': invernoUrl,
 'vegetacao:tree:seca': secaUrl,
 'vegetacao:tree:facheiro': facheiroInvernoUrl,
 'vegetacao:tree:seca:facheiro': facheiroSecaUrl,
 'vegetacao:tree:xique-xique': xiqueXiqueInvernoUrl,
 'vegetacao:tree:seca:xique-xique': xiqueXiqueSecaUrl,
 'vegetacao:tree:macambira': macambiraInvernoUrl,
 'vegetacao:tree:seca:macambira': macambiraSecaUrl,
 'vegetacao:tree:umbuzeiro': arvoreSecaInvernoUrl,
 'vegetacao:tree:seca:umbuzeiro': arvoreSecaSecaUrl,
};
