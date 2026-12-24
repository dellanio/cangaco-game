# com b8 na mao, depois das fusoes: o botao de som fica na aba Opcoes, nao na ajuda
import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
ed('C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6/tools/sertao/som-da-partida.mjs',[
("await vila.keyboard.press('h'); await vila.click('#ajuda button[data-acao=\"opcoes-de-som\"]');","await vila.click('#abas [data-aba=\"opcoes\"]', { delay: 150 }); await vila.click('#opcoes [data-acao=\"opcoes-de-som\"]', { delay: 150 });"),
])
