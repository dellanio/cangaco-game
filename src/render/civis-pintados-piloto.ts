import { texturaDoApoioDaSerra } from './apoio-geologico-serra-piloto';
import { comObreiroSpriteCook, atlasDoObreiroSpriteCook } from './obreiro-spritecook-pintado-piloto';
import { minaDeFerroPintada, iconesDaMinaPintada, sombrasDaMinaPintada } from './mina-ferro-pintada-piloto';
import { jazidaDeCarvaoPintada, iconesDaJazidaPintada, sombrasDaJazidaPintada } from './jazida-carvao-pintada-piloto';
import { texturasDaSerraOeste } from './serra-oeste-pintada-piloto';
import { texturasDoCarvaoNoChao } from './carvao-no-chao-pintado-piloto';
import { texturasDaCanaJuvenilPintada } from './cana-juvenil-pintada-piloto';
import { texturasDaCanaMaduraPintada } from './cana-madura-pintada-piloto';
import { texturasDoMilhoJuvenilPintado } from './milho-juvenil-pintado-piloto';
import { texturasDoMilhoMaduroPintado } from './milho-maduro-pintado-piloto';
import { texturasDoChaoAradoPintado } from './chao-arado-pintado-piloto';
import { texturasDoSoloSecoPintado } from './solo-seco-pintado-piloto';
import { texturasDaAguaPintada } from './agua-pintada-piloto';
import { texturasDoTocoPintado } from './toco-pintado-piloto';
import { texturasDaArvoreDerrubadaPintada } from './arvore-derrubada-pintada-piloto';
import { texturasDaVegetacaoPintada } from './vegetacao-pintada-piloto';
import warriorBaseJson from '../../assets/depuracao/pintados/bases/warrior.json';
import warriorBaseUrl from '../../assets/depuracao/pintados/bases/warrior.png?url';
import barbarianBaseJson from '../../assets/depuracao/pintados/bases/barbarian.json';
import barbarianBaseUrl from '../../assets/depuracao/pintados/bases/barbarian.png?url';
import vagabondBaseJson from '../../assets/depuracao/pintados/bases/vagabond.json';
import vagabondBaseUrl from '../../assets/depuracao/pintados/bases/vagabond.png?url';
import rogueBaseJson from '../../assets/depuracao/pintados/bases/rogue.json';
import rogueBaseUrl from '../../assets/depuracao/pintados/bases/rogue.png?url';
import rebelBaseJson from '../../assets/depuracao/pintados/bases/rebel.json';
import rebelBaseUrl from '../../assets/depuracao/pintados/bases/rebel.png?url';
import priestBaseJson from '../../assets/depuracao/pintados/bases/priest.json';
import priestBaseUrl from '../../assets/depuracao/pintados/bases/priest.png?url';
import knightBaseJson from '../../assets/depuracao/pintados/bases/knight.json';
import knightBaseUrl from '../../assets/depuracao/pintados/bases/knight.png?url';
import scoutBaseJson from '../../assets/depuracao/pintados/bases/scout.json';
import scoutBaseUrl from '../../assets/depuracao/pintados/bases/scout.png?url';
import pikemanBaseJson from '../../assets/depuracao/pintados/bases/pikeman.json';
import pikemanBaseUrl from '../../assets/depuracao/pintados/bases/pikeman.png?url';
import lance_carrierBaseJson from '../../assets/depuracao/pintados/bases/lance_carrier.json';
import lance_carrierBaseUrl from '../../assets/depuracao/pintados/bases/lance_carrier.png?url';
import crossbowmanBaseJson from '../../assets/depuracao/pintados/bases/crossbowman.json';
import crossbowmanBaseUrl from '../../assets/depuracao/pintados/bases/crossbowman.png?url';
import bowmanBaseJson from '../../assets/depuracao/pintados/bases/bowman.json';
import bowmanBaseUrl from '../../assets/depuracao/pintados/bases/bowman.png?url';
import sword_fighterBaseJson from '../../assets/depuracao/pintados/bases/sword_fighter.json';
import sword_fighterBaseUrl from '../../assets/depuracao/pintados/bases/sword_fighter.png?url';
import axe_fighterBaseJson from '../../assets/depuracao/pintados/bases/axe_fighter.json';
import axe_fighterBaseUrl from '../../assets/depuracao/pintados/bases/axe_fighter.png?url';
import militiaBaseJson from '../../assets/depuracao/pintados/bases/militia.json';
import militiaBaseUrl from '../../assets/depuracao/pintados/bases/militia.png?url';
import recruitBaseJson from '../../assets/depuracao/pintados/bases/recruit.json';
import recruitBaseUrl from '../../assets/depuracao/pintados/bases/recruit.png?url';
import blacksmithBaseJson from '../../assets/depuracao/pintados/bases/blacksmith.json';
import blacksmithBaseUrl from '../../assets/depuracao/pintados/bases/blacksmith.png?url';
import metallurgistBaseJson from '../../assets/depuracao/pintados/bases/metallurgist.json';
import metallurgistBaseUrl from '../../assets/depuracao/pintados/bases/metallurgist.png?url';
import minerBaseJson from '../../assets/depuracao/pintados/bases/miner.json';
import minerBaseUrl from '../../assets/depuracao/pintados/bases/miner.png?url';
import stonemasonBaseJson from '../../assets/depuracao/pintados/bases/stonemason.json';
import stonemasonBaseUrl from '../../assets/depuracao/pintados/bases/stonemason.png?url';
import woodcutterBaseJson from '../../assets/depuracao/pintados/bases/woodcutter.json';
import woodcutterBaseUrl from '../../assets/depuracao/pintados/bases/woodcutter.png?url';
import carpenterBaseJson from '../../assets/depuracao/pintados/bases/carpenter.json';
import carpenterBaseUrl from '../../assets/depuracao/pintados/bases/carpenter.png?url';
import farmerBaseJson from '../../assets/depuracao/pintados/bases/farmer.json';
import farmerBaseUrl from '../../assets/depuracao/pintados/bases/farmer.png?url';
import bakerBaseJson from '../../assets/depuracao/pintados/bases/baker.json';
import bakerBaseUrl from '../../assets/depuracao/pintados/bases/baker.png?url';
import animal_breederBaseJson from '../../assets/depuracao/pintados/bases/animal_breeder.json';
import animal_breederBaseUrl from '../../assets/depuracao/pintados/bases/animal_breeder.png?url';
import butcherBaseJson from '../../assets/depuracao/pintados/bases/butcher.json';
import butcherBaseUrl from '../../assets/depuracao/pintados/bases/butcher.png?url';
import fishermanBaseJson from '../../assets/depuracao/pintados/bases/fisherman.json';
import fishermanBaseUrl from '../../assets/depuracao/pintados/bases/fisherman.png?url';
// Somente DEV arte=pintada, importado pela entrada antes do Phaser.
import manifestoJson from '../../assets/depuracao/pintados/manifesto.json';
import serfJson from '../../assets/depuracao/pintados/serf.json';
import serfUrl from '../../assets/depuracao/pintados/serf.png?url';
import config from '../../data/cargas-pintadas-piloto.json';
import type { Manifesto } from './manifesto';
import type { CargaNasMaos } from './carga-nas-maos';
import { chaveDoAtlas } from './animacao-de-unidade';
import { chaveDoIcone } from './icone-da-mercadoria';
import mercadoria_tree_trunk from '../../assets/depuracao/pintados/mercadorias/tree_trunk.png?url';
import mercadoria_timber from '../../assets/depuracao/pintados/mercadorias/timber.png?url';
import mercadoria_stone from '../../assets/depuracao/pintados/mercadorias/stone.png?url';
import mercadoria_gold_ore from '../../assets/depuracao/pintados/mercadorias/gold_ore.png?url';
import mercadoria_gold from '../../assets/depuracao/pintados/mercadorias/gold.png?url';
import mercadoria_coal from '../../assets/depuracao/pintados/mercadorias/coal.png?url';
import mercadoria_iron_ore from '../../assets/depuracao/pintados/mercadorias/iron_ore.png?url';
import mercadoria_iron from '../../assets/depuracao/pintados/mercadorias/iron.png?url';
import mercadoria_corn from '../../assets/depuracao/pintados/mercadorias/corn.png?url';
import mercadoria_flour from '../../assets/depuracao/pintados/mercadorias/flour.png?url';
import mercadoria_pigs from '../../assets/depuracao/pintados/mercadorias/pigs.png?url';
import mercadoria_loaves from '../../assets/depuracao/pintados/mercadorias/loaves.png?url';
import mercadoria_sausages from '../../assets/depuracao/pintados/mercadorias/sausages.png?url';
import mercadoria_wine from '../../assets/depuracao/pintados/mercadorias/wine.png?url';
import mercadoria_fish from '../../assets/depuracao/pintados/mercadorias/fish.png?url';
import mercadoria_grapes from '../../assets/depuracao/pintados/mercadorias/grapes.png?url';
import mercadoria_skins from '../../assets/depuracao/pintados/mercadorias/skins.png?url';
import mercadoria_leather from '../../assets/depuracao/pintados/mercadorias/leather.png?url';
import mercadoria_horses from '../../assets/depuracao/pintados/mercadorias/horses.png?url';
import mercadoria_leather_armor from '../../assets/depuracao/pintados/mercadorias/leather_armor.png?url';
import mercadoria_iron_armor from '../../assets/depuracao/pintados/mercadorias/iron_armor.png?url';
import mercadoria_wooden_shield from '../../assets/depuracao/pintados/mercadorias/wooden_shield.png?url';
import mercadoria_iron_shield from '../../assets/depuracao/pintados/mercadorias/iron_shield.png?url';
import mercadoria_hand_axe from '../../assets/depuracao/pintados/mercadorias/hand_axe.png?url';
import mercadoria_sword from '../../assets/depuracao/pintados/mercadorias/sword.png?url';
import mercadoria_lance from '../../assets/depuracao/pintados/mercadorias/lance.png?url';
import mercadoria_pike from '../../assets/depuracao/pintados/mercadorias/pike.png?url';
import mercadoria_longbow from '../../assets/depuracao/pintados/mercadorias/longbow.png?url';
import mercadoria_crossbow from '../../assets/depuracao/pintados/mercadorias/crossbow.png?url';
export const manifestoDeDepuracao = comObreiroSpriteCook(manifestoJson as unknown as Manifesto);
export const atlasDeDepuracao = { chave: chaveDoAtlas('serf'), url: serfUrl, dados: serfJson };
export const atlasesDeDepuracao = [atlasDeDepuracao,
  { chave: chaveDoAtlas('warrior'), url: warriorBaseUrl, dados: warriorBaseJson },
  { chave: chaveDoAtlas('barbarian'), url: barbarianBaseUrl, dados: barbarianBaseJson },
  { chave: chaveDoAtlas('vagabond'), url: vagabondBaseUrl, dados: vagabondBaseJson },
  { chave: chaveDoAtlas('rogue'), url: rogueBaseUrl, dados: rogueBaseJson },
  { chave: chaveDoAtlas('rebel'), url: rebelBaseUrl, dados: rebelBaseJson },
  { chave: chaveDoAtlas('priest'), url: priestBaseUrl, dados: priestBaseJson },
  { chave: chaveDoAtlas('knight'), url: knightBaseUrl, dados: knightBaseJson },
  { chave: chaveDoAtlas('scout'), url: scoutBaseUrl, dados: scoutBaseJson },
  { chave: chaveDoAtlas('pikeman'), url: pikemanBaseUrl, dados: pikemanBaseJson },
  { chave: chaveDoAtlas('lance_carrier'), url: lance_carrierBaseUrl, dados: lance_carrierBaseJson },
  { chave: chaveDoAtlas('crossbowman'), url: crossbowmanBaseUrl, dados: crossbowmanBaseJson },
  { chave: chaveDoAtlas('bowman'), url: bowmanBaseUrl, dados: bowmanBaseJson },
  { chave: chaveDoAtlas('sword_fighter'), url: sword_fighterBaseUrl, dados: sword_fighterBaseJson },
  { chave: chaveDoAtlas('axe_fighter'), url: axe_fighterBaseUrl, dados: axe_fighterBaseJson },
  { chave: chaveDoAtlas('militia'), url: militiaBaseUrl, dados: militiaBaseJson },
  { chave: chaveDoAtlas('recruit'), url: recruitBaseUrl, dados: recruitBaseJson },
  { chave: chaveDoAtlas('blacksmith'), url: blacksmithBaseUrl, dados: blacksmithBaseJson },
  { chave: chaveDoAtlas('metallurgist'), url: metallurgistBaseUrl, dados: metallurgistBaseJson },
  { chave: chaveDoAtlas('miner'), url: minerBaseUrl, dados: minerBaseJson },
  atlasDoObreiroSpriteCook,
  { chave: chaveDoAtlas('stonemason'), url: stonemasonBaseUrl, dados: stonemasonBaseJson },
  { chave: chaveDoAtlas('woodcutter'), url: woodcutterBaseUrl, dados: woodcutterBaseJson },
  { chave: chaveDoAtlas('carpenter'), url: carpenterBaseUrl, dados: carpenterBaseJson },
  { chave: chaveDoAtlas('farmer'), url: farmerBaseUrl, dados: farmerBaseJson },
  { chave: chaveDoAtlas('baker'), url: bakerBaseUrl, dados: bakerBaseJson },
  { chave: chaveDoAtlas('animal_breeder'), url: animal_breederBaseUrl, dados: animal_breederBaseJson },
  { chave: chaveDoAtlas('butcher'), url: butcherBaseUrl, dados: butcherBaseJson },
  { chave: chaveDoAtlas('fisherman'), url: fishermanBaseUrl, dados: fishermanBaseJson },
];
const urlsDasMercadorias: Readonly<Record<string,string>> = {
  tree_trunk: mercadoria_tree_trunk,
  timber: mercadoria_timber,
  stone: mercadoria_stone,
  gold_ore: mercadoria_gold_ore,
  gold: mercadoria_gold,
  coal: mercadoria_coal,
  iron_ore: mercadoria_iron_ore,
  iron: mercadoria_iron,
  corn: mercadoria_corn,
  flour: mercadoria_flour,
  pigs: mercadoria_pigs,
  loaves: mercadoria_loaves,
  sausages: mercadoria_sausages,
  wine: mercadoria_wine,
  fish: mercadoria_fish,
  grapes: mercadoria_grapes,
  skins: mercadoria_skins,
  leather: mercadoria_leather,
  horses: mercadoria_horses,
  leather_armor: mercadoria_leather_armor,
  iron_armor: mercadoria_iron_armor,
  wooden_shield: mercadoria_wooden_shield,
  iron_shield: mercadoria_iron_shield,
  hand_axe: mercadoria_hand_axe,
  sword: mercadoria_sword,
  lance: mercadoria_lance,
  pike: mercadoria_pike,
  longbow: mercadoria_longbow,
  crossbow: mercadoria_crossbow,
};
export const extras = {
  predios: [jazidaDeCarvaoPintada, minaDeFerroPintada],
  sombrasDePredio: { ...sombrasDaJazidaPintada, ...sombrasDaMinaPintada },
  iconesDePredio: { ...iconesDaJazidaPintada, ...iconesDaMinaPintada },
  urlsDasMercadorias,
  texturas: { ...texturaDoApoioDaSerra, ...texturasDaSerraOeste, ...texturasDoCarvaoNoChao, ...Object.fromEntries(Object.entries(urlsDasMercadorias).map(([id,url])=>[chaveDoIcone(id),url])), ...texturasDaVegetacaoPintada, ...texturasDaArvoreDerrubadaPintada, ...texturasDoTocoPintado, ...texturasDaAguaPintada, ...texturasDoSoloSecoPintado, ...texturasDoChaoAradoPintado, ...texturasDoMilhoMaduroPintado, ...texturasDoMilhoJuvenilPintado, ...texturasDaCanaMaduraPintada, ...texturasDaCanaJuvenilPintada },
  cargaNasMaos: config.cargaNasMaos as CargaNasMaos,
};
