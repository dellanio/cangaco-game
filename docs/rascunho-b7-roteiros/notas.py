import json, io
B='docs/propostas/evidencias/recorte/'
N=['silhueta','materiais','luz','legibilidade','assentamento','identidade','vida']
def v(notas,sinal,defeito,onde): return dict(notas=dict(zip(N,notas)),sinal=sinal,piorDefeito=defeito,onde=onde)
R={}
R[1,'vila']=('Visual do piloto na vila que anda. As casas já se separam pela forma; o chão, o cavaleiro e o lado da tropa ainda não.',{
'seca-80px-cor.jpg':v([7,8,7,7,7,8,7],'forno redondo ao lado do telhado da padaria; roda no moinho','rua é uma faixa lisa e clara, sem pó nem pisada','faixa horizontal no meio da vista'),
'seca-80px-cinza.jpg':v([7,7,7,6,7,8,7],'telhado, forno e chapéu têm tons separados','as duas fileiras têm o mesmo cinza de cima a baixo','tropa, embaixo e no centro'),
'seca-44px-cor.jpg':v([6,7,7,6,7,8,7],'fumaça sai da chaminé da padaria; sacos na porta do moinho','cavaleiro de frente é uma mancha escura estreita','à direita da tropa'),
'seca-44px-cinza.jpg':v([6,7,7,5,7,8,7],'chapéu de palha claro separa civil de militar','cavaleiro não se reconhece como cavalo','à direita da tropa'),
'seca-22px-cor.jpg':v([6,7,7,6,7,7,6],'telha, palha e obra continuam distintas','roça vazia aparece como retângulo marrom','abaixo da ponta oeste da rua'),
'seca-22px-cinza.jpg':v([5,7,7,5,7,7,6],'rua clara liga as casas','cavaleiro e soldado só diferem no tamanho','embaixo, à direita'),
'chuva-80px-cor.jpg':v([7,6,7,7,7,7,7],'capim cobre a terra e a rua some menos','capim é um tapete de um tom só','metade de baixo da vista'),
'chuva-80px-cinza.jpg':v([7,6,7,6,7,7,7],'casas saem do capim pelo contraste do telhado','fileiras presas no tom do capim','tropa, embaixo e no centro'),
'chuva-44px-cor.jpg':v([6,6,7,6,6,7,7],'açude e lajedo situam a vila','água borrada, com mancha escura e beira marrom mole','açude, no alto'),
'chuva-44px-cinza.jpg':v([6,6,7,5,6,7,7],'obra em esqueleto se distingue das casas prontas','retângulo de barro com quina de célula','abaixo da rua, a oeste'),
'chuva-22px-cor.jpg':v([6,6,7,6,6,7,6],'pontos claros dos chapéus marcam os carregadores na rua','barro retangular chama mais que a tropa','abaixo da rua, a oeste'),
'chuva-22px-cinza.jpg':v([5,6,7,5,6,7,6],'casas ainda separadas umas das outras','cavaleiro vira um traço preto','embaixo, à direita')})
R[1,'luta']=('A luta no visual do piloto. Em cor os lados se separam; em cinza não, e quem apanha perde a cor do bando.',{
'seca-80px-cor.jpg':v([6,7,7,6,7,8,7],'atiradores em duas colunas, cabras em fila andando para o inimigo','clarão do golpe deixa o soldado quase branco, sem lado','no centro da briga'),
'seca-80px-cinza.jpg':v([6,7,7,4,7,8,7],'facão na mão separa quem ataca','vermelho e azul têm o mesmo cinza','toda a briga, à direita'),
'seca-44px-cor.jpg':v([6,7,7,6,7,8,7],'caído deitado se separa de quem está em pé','cavaleiro é uma coluna escura','à direita da briga'),
'seca-44px-cinza.jpg':v([5,7,7,4,7,8,7],'capim seco claro deixa ver as figuras','não dá para dizer quem é inimigo','toda a briga, à direita'),
'seca-22px-cor.jpg':v([5,7,7,5,7,7,7],'azul e vermelho ainda se distinguem','atingidos em rosa pálido parecem um terceiro lado','no centro da briga'),
'seca-22px-cinza.jpg':v([5,7,7,3,7,7,7],'colunas dos atiradores se leem pela posição','os dois lados são iguais','toda a briga, à direita'),
'chuva-80px-cor.jpg':v([6,6,7,6,7,7,7],'tropa vermelha salta do verde','capim de um tom só, sem sombra','a vista inteira'),
'chuva-80px-cinza.jpg':v([6,6,7,4,7,7,7],'posição de ataque se vê no facão','lados iguais em cinza','toda a briga, à direita'),
'chuva-44px-cor.jpg':v([6,6,7,6,7,7,7],'azul e vermelho distintos','quem apanha fica bege','no centro da briga'),
'chuva-44px-cinza.jpg':v([5,6,7,4,7,7,7],'corpo caído reconhecível','lados iguais em cinza','toda a briga, à direita'),
'chuva-22px-cor.jpg':v([5,6,7,5,7,7,7],'fila de cabras chegando','cavaleiro sem cavalo','à direita da briga'),
'chuva-22px-cinza.jpg':v([4,6,7,3,7,7,7],'colunas dos atiradores','não se separa lado nem arma','toda a briga, à direita')})
R[2,'vila']=('Chão com pó, pisada e capim em mancha, margem com junco, cavalo claro. Faltam o lado em cinza, o cavalo de frente e a quina da roça.',{
'seca-80px-cor.jpg':v([7,8,8,7,8,8,8],'pisadas no terreiro e na rua; junco verde na margem seca','cavaleiro de frente parece motocicleta: a cabeça tapa as patas','à direita da tropa'),
'seca-80px-cinza.jpg':v([7,8,8,7,8,8,8],'a borda escura do corpo solta uma fileira da outra','cavaleiro de frente parece motocicleta','à direita da tropa'),
'seca-44px-cor.jpg':v([7,8,8,7,8,8,8],'verde só perto da água na seca','quina reta no barro da roça','abaixo da rua, a oeste'),
'seca-44px-cinza.jpg':v([7,8,8,7,8,8,8],'chapéus de palha claros na rua','cavaleiro de frente estreito e sem patas','à direita da tropa'),
'seca-22px-cor.jpg':v([7,8,8,7,8,8,7],'fumaça e carregadores visíveis de longe','urubus escuros do tamanho de um soldado','oeste e leste da vila'),
'seca-22px-cinza.jpg':v([7,8,8,6,8,8,7],'rua clara liga as casas','urubu se confunde com gente','oeste e leste da vila'),
'chuva-80px-cor.jpg':v([7,8,8,7,8,8,8],'capim com mancha de sombra','quina reta no barro da roça','abaixo da rua, a oeste'),
'chuva-80px-cinza.jpg':v([7,8,8,7,8,8,8],'fileiras separadas pela borda escura','cavaleiro de frente parece motocicleta','à direita da tropa'),
'chuva-44px-cor.jpg':v([7,7,8,7,8,8,8],'junco em volta do açude','água ainda borrada, sem sinal de vento','açude, no alto'),
'chuva-44px-cinza.jpg':v([7,7,8,7,8,8,8],'obra e casas distintas','água em cinza parece terra lisa','açude, no alto'),
'chuva-22px-cor.jpg':v([7,7,8,7,8,8,7],'telha, palha e obra distintas','retângulo de barro','abaixo da rua, a oeste'),
'chuva-22px-cinza.jpg':v([7,7,8,6,8,8,7],'rua clara liga as casas','urubu se confunde com gente','em volta da vila')})
R[2,'luta']=('Quem apanha mantém a cor do bando. Em cinza os lados continuam iguais, e isso muda a decisão: reprovada.',{
'seca-80px-cor.jpg':v([7,8,8,7,8,8,8],'atingidos seguem azuis e vermelhos; respingo no golpe','cavaleiro de frente parece motocicleta','à direita da briga'),
'seca-80px-cinza.jpg':v([7,8,8,5,8,8,8],'facões separados do corpo','vermelho e azul têm o mesmo cinza','toda a briga, à direita'),
'seca-44px-cor.jpg':v([7,8,8,7,8,8,8],'caído de um lado só, com a cor dele','atirador e cabra quase iguais de costas','colunas a oeste'),
'seca-44px-cinza.jpg':v([7,8,8,5,8,8,8],'corpo caído reconhecível','lados iguais','toda a briga, à direita'),
'seca-22px-cor.jpg':v([7,8,8,7,8,8,8],'azul e vermelho distintos','sombra de urubu junto da briga','acima da briga'),
'seca-22px-cinza.jpg':v([6,8,8,4,8,8,8],'colunas dos atiradores','lados iguais','toda a briga, à direita'),
'chuva-80px-cor.jpg':v([7,8,8,7,8,8,8],'manchas de sombra no capim','cavaleiro de frente parece motocicleta','à direita da briga'),
'chuva-80px-cinza.jpg':v([7,8,8,5,8,8,8],'facões separados do corpo','lados iguais','toda a briga, à direita'),
'chuva-44px-cor.jpg':v([7,8,8,7,8,8,8],'azul e vermelho distintos','cavaleiro estreito de frente','à direita da briga'),
'chuva-44px-cinza.jpg':v([7,8,8,5,8,8,8],'corpo caído reconhecível','lados iguais','toda a briga, à direita'),
'chuva-22px-cor.jpg':v([7,8,8,7,8,8,8],'fila de cabras chegando','urubus escuros em volta da briga','acima e abaixo da briga'),
'chuva-22px-cinza.jpg':v([6,8,8,4,8,8,8],'colunas dos atiradores','lados iguais e urubus parecidos com gente','toda a vista')})
R[3,'vila']=('A base no pé dá forma ao lado, o cavalo vira a cabeça e mostra as patas, a roça perde a quina, a água tem risco de vento. Uma primeira tentativa desta rodada apagou a rua; foi refeita antes de entrar aqui.',{
'seca-80px-cor.jpg':v([9,8,8,9,8,9,8],'cabeça do cavalo em perfil e duas patas à mostra; pisada na rua','pisadas do terreiro têm todas o mesmo tamanho','em volta do armazém e da padaria'),
'seca-80px-cinza.jpg':v([8,8,8,8,8,9,8],'base clara no pé separa as duas fileiras','chapéu da fila de trás encosta na base da frente','tropa, embaixo e no centro'),
'seca-44px-cor.jpg':v([8,8,8,9,8,9,8],'verde só na margem; ramal do armazém visível','cavaleiro fica estreito quando está de frente','à direita da tropa'),
'seca-44px-cinza.jpg':v([8,8,8,8,8,8,8],'cabeça clara do cavalo sobre o corpo escuro','ramal do armazém é o trecho mais fraco da rua','porta do armazém'),
'seca-22px-cor.jpg':v([8,8,8,8,8,8,8],'base vermelha diz bando e lugar de cada soldado','atirador e cabra só se separam pela fileira','tropa, embaixo e no centro'),
'seca-22px-cinza.jpg':v([8,8,8,8,8,8,8],'aro claro no militar, chapéu claro no civil','risco da roça some nesta distância','abaixo da rua, a oeste'),
'chuva-80px-cor.jpg':v([9,8,8,9,8,9,8],'barro da roça entra em língua no capim','moitas repetem o mesmo desenho','metade de baixo da vista'),
'chuva-80px-cinza.jpg':v([8,8,8,8,8,8,8],'rua clara sobre o capim escuro','base do soldado quase some atrás da moita','fileira da frente, a leste'),
'chuva-44px-cor.jpg':v([8,8,8,9,8,9,8],'risco de vento na água; junco na beira','beira marrom do açude ainda larga','açude, no alto'),
'chuva-44px-cinza.jpg':v([8,8,8,8,8,8,8],'água se separa da terra pelo risco claro','névoa de lugar visto tem borda larga','leste da vila'),
'chuva-22px-cor.jpg':v([8,8,8,8,8,8,8],'rua, casas e tropa separadas de relance','atirador e cabra só se separam pela fileira','tropa, embaixo e no centro'),
'chuva-22px-cinza.jpg':v([8,8,8,8,8,8,8],'aro claro no militar, chapéu claro no civil','roça vazia quase some','abaixo da rua, a oeste')})
R[3,'luta']=('Base redonda contra divisa em V: o lado se lê em cinza nos três zooms, sem depender da cor.',{
'seca-80px-cor.jpg':v([9,8,8,9,8,8,8],'redonda vermelha contra divisa azul; respingo no golpe','cavaleiro cobre parte do inimigo que está ao pé dele','à direita da briga'),
'seca-80px-cinza.jpg':v([8,8,8,8,8,8,8],'divisa e aro com desenhos diferentes','aro fino no capim seco claro','cabras no meio da mancha de capim'),
'seca-44px-cor.jpg':v([8,8,8,9,8,8,8],'caído sem base: não conta mais como ameaça','atirador e cabra parecidos de costas','colunas a oeste'),
'seca-44px-cinza.jpg':v([8,8,8,8,8,8,8],'três divisas em V contra seis aros','a divisa ao pé do cavalo encosta no aro dele','à direita da briga'),
'seca-22px-cor.jpg':v([8,8,8,9,8,8,8],'os dois lados contados de relance','facão com um ou dois pixels','cabras, no centro'),
'seca-22px-cinza.jpg':v([8,8,8,8,8,8,8],'V e aro legíveis em tamanho nativo','capim seco claro disputa com o aro','abaixo da briga'),
'chuva-80px-cor.jpg':v([9,8,8,9,8,8,8],'sombra no capim deixa a tropa em evidência','moitas repetem o mesmo desenho','a vista inteira'),
'chuva-80px-cinza.jpg':v([8,8,8,8,8,8,8],'divisa e aro com desenhos diferentes','sombra do urubu passa perto da briga','no alto, à direita'),
'chuva-44px-cor.jpg':v([8,8,8,9,8,8,8],'azul em V, vermelho redondo','cavaleiro estreito de frente','à direita da briga'),
'chuva-44px-cinza.jpg':v([8,8,8,8,8,8,8],'aro claro sobre capim escuro','a divisa ao pé do cavalo encosta no aro dele','à direita da briga'),
'chuva-22px-cor.jpg':v([8,8,8,9,8,8,8],'fila que chega e briga separadas','facão com um ou dois pixels','cabras, no centro'),
'chuva-22px-cinza.jpg':v([8,8,8,8,8,8,8],'V e aro legíveis em tamanho nativo','urubu escuro perto da briga','acima da briga')})
for (r,s),(resumo,vs) in R.items():
    assert len(vs)==12
    io.open(f'{B}rodada-{r}/{s}/critica.json','w',encoding='utf8',newline='\n').write(json.dumps({'resumo':resumo,'vistas':vs},ensure_ascii=False,indent=1)+'\n')
