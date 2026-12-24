import io
t='''
#### K-ENTREGA-FECHAMENTO-RETOMAVEL — refazer só o comando derrubado, no mesmo HEAD, sem esconder a tentativa
O quinto fechamento de B6 (`ea741fb3`) tinha quatro comandos com código 0, em 3 h 16 min, quando a suíte longa estourou um limite de tempo com a máquina carregada. O `fechar.mjs` só sabe rodar tudo de novo. O §8 do prompt pede um único
HEAD limpo e código 0 em cada comando; não pede que os seis passem na primeira tentativa.
**Aceite (escrito antes do código):**
1. `node tools/sertao/fechar.mjs --refazer --motivo "<causa>"` roda só os comandos reprovados ou que não chegaram a rodar e, depois deles, sempre `test:longo` e `selo:longo`, para a suíte longa continuar sendo o último teste.
2. Recusa, sem rodar nada: sem registro anterior; com o HEAD diferente do registro; com a árvore suja agora ou em algum momento da corrida anterior; sem o motivo escrito (mínimo de 20 letras); sem nada a refazer; e quando um comando já
   reprovou três vezes nesse HEAD, porque aí não é tranco da máquina e pede investigação.
3. Cada tentativa reprovada fica no registro, em `tentativas`, com comando, código, tempo, log e motivo. O log dela não é sobrescrito. O fim da corrida e o relatório de entrega dizem quantas houve.
4. O critério do fechamento não muda: `placar-regra.mjs` continua exigindo código 0 nos seis comandos, no HEAD atual e com a árvore limpa. Refazer vale para causa de ambiente escrita no motivo; exigência reprovada pede conserto e HEAD novo.
5. A regra é uma função pura com teste próprio, sem rodar comando nenhum.
'''
p='BUILD_PLAN.md'; b=open(p,'rb').read(); assert b.endswith(b'\r\n')
open(p,'wb').write(b+t.replace('\n','\r\n').encode('utf8'))
