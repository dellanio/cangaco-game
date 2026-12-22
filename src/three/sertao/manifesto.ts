// A lista do que existe em `public/sertao-novo/`, gravada por `tools/sertao/manifesto.mjs`. So entra na tela o que esta aqui.
import manifesto from '../../../public/sertao-novo/manifesto.json';

export interface Recurso { readonly id: string; readonly grupo: string; readonly nome: string; readonly arquivo: string }
const recursos: readonly Recurso[] = manifesto.recursos;
export const PASTA = `${import.meta.env.BASE_URL}sertao-novo/`;

export const recursosDoGrupo = (grupo: string): readonly Recurso[] => recursos.filter((r) => r.grupo === grupo);
/** nome -> endereco. */
export const enderecosDoGrupo = (grupo: string): Readonly<Record<string, string>> =>
  Object.fromEntries(recursosDoGrupo(grupo).map((r) => [r.nome, PASTA + r.arquivo]));
