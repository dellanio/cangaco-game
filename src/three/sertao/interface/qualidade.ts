// A linha "Qualidade da imagem" da caixa de opcoes. So nesta pagina: as antigas nao tem perfil.
import temaSertao from '../../../../data/theme-sertao.json';
import { ESCOLHAS } from '../nucleo/perfil';
import type { EscolhaDePerfil, PerfilVivo } from '../nucleo/perfil';

export function montarQualidade(perfil: PerfilVivo): HTMLElement {
  const linha = document.createElement('label');
  linha.className = 'campo';
  const nome = document.createElement('span');
  nome.textContent = temaSertao.imagem.titulo;
  const lista = document.createElement('select');
  lista.dataset.opcao = 'imagem';
  for (const e of ESCOLHAS) lista.append(new Option(temaSertao.imagem.escolhas[e], e));
  lista.value = perfil.escolha;
  lista.addEventListener('change', () => { perfil.mudar(lista.value as EscolhaDePerfil); });
  linha.append(nome, lista);
  return linha;
}
