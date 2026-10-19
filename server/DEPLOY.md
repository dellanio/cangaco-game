# Publicar o servidor de salas na OCI (J-ENTREGA-SERVIDOR-NA-OCI)

Passo a passo para o **operador** executar. O agente escreveu e testou tudo localmente (`tests/J-ENTREGA-SERVIDOR-DE-SALA*.test.ts`),
mas **não publica sozinho**: DNS, regras de rede e a máquina são ações externas.

Arquitetura: o **Caddy** fica na frente (80/443, certificado automático), entrega os arquivos do jogo (`dist/`) e repassa
`/ws` e `/saude` ao **Node** (`server/dist/principal.js`, porta 8787, só em `localhost`).

## 1. DNS
Um registro **A** do domínio `pianco.dellanio.com` para o **IP público** da máquina da OCI.
Esse domínio é **só do multiplayer**: serve a página da sala (`/sala/<CÓDIGO>`) e o servidor (`/ws`). O jogo solo pode continuar publicado onde já está.

## 2. OCI: a regra de entrada
Console da OCI → a **VCN** da máquina → a *security list* (ou o NSG da instância): **entrada TCP 80 e 443** de `0.0.0.0/0`.
(A 80 precisa ficar aberta: o Caddy a usa para o desafio do certificado.)

## 3. Na máquina (Ubuntu da OCI): o firewall do sistema
As imagens Ubuntu da OCI fecham tudo menos a 22. Abra a 80 e a 443 **antes** da regra de rejeição (posição 6):

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

## 4. Node 22 LTS e Caddy (repositórios oficiais)
```bash
# Node 22 LTS (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
# Caddy (repositório oficial)
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

## 5. O código e o primeiro build
```bash
sudo mkdir -p /srv/cangaco && sudo chown $USER /srv/cangaco
git clone <url-do-repositorio> /srv/cangaco && cd /srv/cangaco
git checkout <a branch ou tag do jogo>
npm ci
npm run build:servidor          # o jogo, com caminhos absolutos (--base=/): /srv/cangaco/dist
npm --prefix server run build   # o servidor: /srv/cangaco/server/dist/principal.js
```

## 6. Caddy
`/etc/caddy/Caddyfile` (troque o domínio):

```
pianco.dellanio.com {
    encode gzip
    # o servidor de salas: WebSocket e a verificacao de saude (antes do resto, por causa do try_files)
    handle /ws {
        reverse_proxy localhost:8787
    }
    handle /saude {
        reverse_proxy localhost:8787
    }
    # o jogo; o link da sala (/sala/ABCD) abre o mesmo index.html
    handle {
        root * /srv/cangaco/dist
        try_files {path} /index.html
        file_server
    }
}
```
(O `try_files` roda antes do `reverse_proxy` na ordem de diretivas do Caddy. Sem os blocos `handle`, `/ws` viraria `/index.html`.)
```bash
sudo systemctl reload caddy
```

## 7. systemd
`/etc/systemd/system/cangaco-servidor.service`:

```
[Unit]
Description=Servidor de salas do cangaco
After=network.target

[Service]
WorkingDirectory=/srv/cangaco
Environment=PORTA=8787
ExecStart=/usr/bin/node server/dist/principal.js
Restart=always
RestartSec=2
User=<o usuario que clonou>

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cangaco-servidor
```

## 8. Atualizar
```bash
cd /srv/cangaco
git pull
npm ci
npm run build:servidor
npm --prefix server run build
sudo systemctl restart cangaco-servidor
```
Salas abertas caem no reinício (o estado das salas vive na memória do processo). Reinicie quando ninguém estiver jogando.

## 9. Conferir
```bash
curl https://pianco.dellanio.com/saude    # responde: ok
```
Depois, o **aceite do operador** (fora do agente): dois computadores em redes diferentes abrem `https://pianco.dellanio.com`,
um cria a sala, o outro entra pelo link, e jogam uma partida 1x1 completa.

## Notas
- O juiz de cada sala roda numa `worker_thread` (`server/dist/juiz-worker.js`, ao lado do `principal.js`: o `npm --prefix server run build` gera os dois). A evidencia de desync vai para `server/desyncs/<codigo>-<tick>.json` (dentro do `WorkingDirectory`).
- **Medir quantas salas a maquina aguenta** (aceite do M5): `node tools/carga-do-juiz.js --url wss://<dominio>/ws --salas 20 --ticks 6000 --ritmo 10` (de qualquer maquina com o repo e `npm ci`), e na propria OCI `curl http://localhost:8787/estatisticas` para ler o `maiorAtrasoDoJuiz` (em ticks; o limite e `juizAtrasoMaxTicks`, 50). Suba `--salas` ate o atraso passar do limite. O `Caddyfile` nao repassa `/estatisticas`.
- O servidor guarda tudo na memória: sem banco, sem arquivo. `salaOciosaMinutos`, `salaDepoisDoFimMinutos`, `mensagemMaxBytes`,
  `mensagensPorSegundoMax` e `quedaToleradaSegundos` estão em `data/multiplayer.json` (entram no build do servidor).
- O servidor **não roda a simulação** (o juiz é o M5): só retransmite os turnos. Duas máquinas com hashes diferentes recebem
  `desync` e a partida para.
- Log: `journalctl -u cangaco-servidor -f`.
