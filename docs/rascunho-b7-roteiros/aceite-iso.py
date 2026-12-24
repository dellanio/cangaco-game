p='BUILD_PLAN.md'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
marca='\n### Bloco B5'
assert t.count(marca)==1
novo='''
#### K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ — a conferência do isolamento não lê a mesma árvore duas vezes

O segundo fechamento de B2 reprovou no `verify`, em `da6228f7`: um teste de 3.847 passou dos 5 s, o que segue os imports da página do sertão.
Ele monta o fecho dos imports duas vezes, e cada arquivo é lido duas vezes por fecho. Sozinho na suíte já gasta 3 s; com sondas ao lado, 5,4 s.

**Aceite (antes do código):**

1. montar o fecho lê cada caminho no máximo uma vez, contado por um leitor de mentira que anota os pedidos;
2. as violações saem de um fecho já montado, sem montar outro. O resultado é o mesmo de antes para a página real e para a árvore plantada, com
   a corrente de quem puxou;
3. o teste da página real afirma as mesmas três coisas de antes (mais de 60 arquivos, nenhum não encontrado, nenhuma violação), sem limite de
   tempo maior.
'''
t=t.replace(marca,novo+marca)
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
