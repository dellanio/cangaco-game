# MIG-008-INT
Integração local parcial sobre 15b8b29, preservando M2/M3/perf e incorporando M4 f0ac8f3 e cinco GLBs da allowlist MIG-006-R.
1. SHA das fontes = cópias públicas, somente allowlists; farmer/baker/bowman com idle/walk reais, sem segunda normalização.
2. Rock M4 instanciado na camada existente, respeitando descoberta; nenhuma camada duplicada.
3. Sim/data/UI/input/testes/lock preservados; Phaser padrão e reversão testável; árvore limpa ao fim.
4. Dois builds/hashs, baseline bytes e cobertura integral do catálogo com pendências explícitas em candidate.json; candidato parcial.
Arquivos: game.ts, catalog.ts, MANIFEST/BUDGET, fragmento m4.ts e assets públicos allowlisted dos pais, documentação do pacote e ULTIMO-BUILD raiz.
Fora de escopo: arte retida, novos clips, GPU/áudio humano/nota visual, Meshy, deploy e preview5201.
Plano: 30-build/planos/WP-008.md. QA final nos filhos; aceite integral nativo conforme §integration.
