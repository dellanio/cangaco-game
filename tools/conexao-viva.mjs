// K-ENTREGA-PAGINA-ABRE-SEMPRE — o servidor do Vite nao fecha conexao ociosa: quem fecha e o navegador. Com o padrao do Node (5 s) o servidor fecha
// primeiro, e o Windows guarda aquele par de portas em TIME_WAIT por minutos. O navegador volta pela mesma porta de saida, o pedido fica sem
// resposta, e a pagina abre pela metade, sem um modulo do jogo. So vale nos servidores (`dev` e `preview`); o build nao muda.
const manter = (servidor) => { if (servidor.httpServer !== null) servidor.httpServer.keepAliveTimeout = 0; };

export const conexaoViva = () => ({ name: 'conexao-viva', apply: (_config, { command, isPreview }) => command === 'serve' || isPreview === true, configureServer: manter, configurePreviewServer: manter });
