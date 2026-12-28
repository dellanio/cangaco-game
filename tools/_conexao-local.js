'use strict';
// K-ENTREGA-PAGINA-ABRE-SEMPRE — o Chromium, no Windows, desliga o reenvio do pedido de conexao com a propria maquina
// (kEnableWindowsTcpLoopbackFastFail, net/socket/tcp_socket_win.cc: "there is no medium to lose a SYN on"). Nesta maquina, com o Vite lendo
// milhares de arquivos, uma em cada tantas se perde, expira em 1 s, e o modulo do jogo que ia por ela nunca carrega. Com o ajuste desligado
// vale o normal do Windows: a conexao e tentada de novo.
//
// O Chromium so obedece ao ULTIMO `--disable-features`, e o Playwright ja manda o dele: a lista aqui repete a dele e soma a nossa.
const DO_PLAYWRIGHT = [
  'AvoidUnnecessaryBeforeUnloadCheckSync', 'DestroyProfileOnBrowserClose', 'DialMediaRouteProvider', 'GlobalMediaControls', 'HttpsUpgrades',
  'LensOverlay', 'MediaRouter', 'PaintHolding', 'ThirdPartyStoragePartitioning', 'BlockOriginHeaderModificationOnRedirect', 'Translate',
  'AutoDeElevate', 'OptimizationHints', 'msForceBrowserSignIn', 'msEdgeUpdateLaunchServicesPreferredVersion',
];

/** Os argumentos a somar em `chromium.launch`. */
function argumentosDaConexao(sistema = process.platform) {
  return sistema === 'win32' ? [`--disable-features=${[...DO_PLAYWRIGHT, 'EnableWindowsTcpLoopbackFastFail'].join(',')}`] : [];
}

module.exports = { DO_PLAYWRIGHT, argumentosDaConexao };
