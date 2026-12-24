p='PROGRESS.md'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n').rstrip('\n')+'\n'
t+='''- **K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ (a conferência dos imports lê a árvore uma vez só) — concluído.**
  - **O segundo fechamento de B2 reprovou** no `verify`, em `da6228f7`: 1 teste de 3.847 passou dos 5 s, o que segue os imports da página do
    sertão. Parei a rodada ali, porque um comando reprovado já a invalida. O aceite de fechamento continua aberto.
  - **Causa, medida:** o teste montava o fecho de 273 arquivos duas vezes, e cada arquivo era lido duas vezes por fecho. Gastava 3,1 s na suíte
    sem nada ao lado e 5,4 s com sondas minhas rodando em prioridade baixa. O defeito é do varredor; a carga só o mostrou.
  - **Conserto:** uma leitura por caminho, e as violações saem do fecho já montado. As três afirmações sobre a página real são as mesmas, sem
    limite de tempo maior. O teste passou a 0,9 s, e um caso novo conta as leituras.
  - **A máquina mudou no meio do dia:** às 16:28 o operador ligou o `cpu-guard`, que freia os processos pesados acima de 90% de CPU. A corrida
    seguinte, com 8 processos de teste, foi freada, e cinco testes de simulação passaram do tempo sem resultado errado. Não mexi no programa: a
    suíte passou a rodar com `CANGACO_TEST_WORKERS=4`, o ajuste que o projeto já tem para máquina dividida. `verify:rapido` 0, 3.329 testes.
  - **A regra do fechamento ficou mais dura:** nenhuma sonda, Blender ou servidor ao lado de nenhum dos seis comandos, nem em prioridade baixa.
'''
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
