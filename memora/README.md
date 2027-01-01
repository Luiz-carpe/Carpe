# Memora

Organizador de estudos para vestibular (plano do ano, pendências, cronômetro e Pomodoro, provas, horários,
simulados, caderno de erros, flashcards com repetição espaçada e IA). Roda como artefato no Claude:
https://claude.ai/artifact/464ZVG7AE2rmrE9AqHwnCr

- `index.html`: o app completo (a mesma página publicada no artefato).
- `testes/`: bateria de testes de ponta a ponta com uma nuvem simulada que segue a API do Claude
  (banco de dados, IA com fotos, arquivos, downloads). Cobre web, iPad (retrato, paisagem, tela dividida,
  modo tela cheia), celular, dois aparelhos ao mesmo tempo, uso offline, limites da nuvem e migração
  dos dados do formato antigo.

## Rodar os testes

```
cd memora/testes
npm install
npx playwright install chromium   # só se o Chromium do Playwright ainda não estiver instalado
node e2e.js all                   # ou: web | ipad | sync | limits | migra | extra | gerar | cartoes | pastas | organizar | horarios | prioridades | pendencias | simulados | memoria | mentor | redacao | novo | plano | botoes
node e2e.js botoes            # aperta todos os botões de todas as telas e janelas, no iPad e no celular
node e2e.js ano                   # teste de carga: um ano de uso pesado (fora do "all")
```

## Navegação e telas

Cinco seções na barra de baixo: Hoje, Estudar, Erros, Mapa e Evolução. As telas antigas são abas dentro delas.

- **Hoje:** dashboard com tudo junto: indicadores, tempo de estudo por matéria, prioridades, agenda, pontos fracos, tempo nas tarefas, caderno de erros e último simulado.
- **Mentor**, aba dentro de Hoje: conversa que orienta os estudos com os dados do app (veja abaixo).
- **Missão**, aba dentro de Hoje: uma fila montada com pendências, cartões que vencem, horários, prioridade dos vestibulares e
  erros sem motivo. O resto se conclui sozinho quando o trabalho é feito. Com um plano do ano, a fila segue os blocos da semana.
- **Plano**, aba dentro de Hoje: fases, semanas, assuntos, livros e provas do ano (veja abaixo).
- **Foco em tela cheia:** usa o mesmo cronômetro da aba Foco e tempo.
- **Motivo do erro em um toque**, no caderno (`reasonAt` guarda quando foi classificado).
- **Mapa da prova:** tamanho do círculo é o peso da matéria na nota; o anel é o acerto nos simulados.
- **Matérias repetidas** ("Fisica" e "Física"): junta o nome em tudo que usa a matéria, com desfazer.
- **Evolução:** semana atual comparada com a passada, tempo por matéria, calendário, linha do tempo do dia, mapa do
  ano e horário de estudo. Só compara a pessoa com ela mesma. Só o cronômetro (`tm-`) sabe a hora real; sessões
  registradas à mão aparecem como "sem horário".
- **Traçado do dia** (`dayTrace`), no topo de Hoje: blocos planejados em contorno e estudo feito em cheio, na hora em que aconteceu,
  com a linha de agora. Só entra o estudo com hora real (`tm-`).
- **Visual:** uma família de letra (Archivo, com largura variável) e uma cor por seção (`--sec`, escolhida por `data-sec` no
  `<html>`), usada no menu, na luz de fundo e no indicador de Hoje que leva até ela. Um indicador só fica todo colorido (`.hot`)
  quando pede ação: pendência atrasada ou prova em até 7 dias.
- **Animações:** objeto `Motion`. Com "Reduzir movimento" ligado no aparelho, nada se mexe.

Os cartões usam o FSRS-6 com os pesos padrão e retenção de 90% (`d` dificuldade, `s` estabilidade, `last` última
revisão). Cartões antigos entram a partir do intervalo que já tinham, sem perder o progresso.

## Plano do ano

Em Hoje › Plano. "Criar plano" divide um período em semanas de segunda a domingo. Cada semana tem tipo (normal, leve,
prova, férias ou folga), rotina de horários, assuntos sugeridos, livros, redações, simulado e marcos. Tudo é opcional: sem
plano, o app funciona como antes.

- **Rotinas:** um bloco dos Horários pode valer só em algumas rotinas (`sets`) e ter um papel no plano (`role`: aula, revisão,
  foco, redação, simulado, correção, cartões, livro, treino, tempo livre…). O papel decide o texto e o botão do bloco na
  Missão. `blocksOn(data)` diz o que vale num dia: dia livre, dia de prova e o dia seguinte à prova tiram os blocos da rotina.
- **Meta do dia:** é a soma dos blocos de estudo daquele dia (`goalOn`). Dia sem bloco de estudo é descanso e não quebra a
  sequência. Em "Ajustar plano" ou na própria meta dá para voltar à meta fixa.
- **Foco da semana:** a matéria dos blocos de foco sai dos dois últimos simulados corrigidos, com o peso da prova, e as
  matérias principais voltam pelo menos a cada duas semanas. Com menos de dois simulados, é estudo geral. O aluno decide.
- **Tempo:** começar um bloco pela Missão liga o cronômetro com a duração dele, e com 80% do tempo registrado o bloco se marca
  sozinho. Marcar sem cronômetro oferece somar as horas, com um toque.
- **Mudar de ideia:** assuntos passam para a semana seguinte, duas semanas trocam de conteúdo e, quando a data de uma prova
  muda, o app oferece levar a semana de prova junto. Tudo tem Desfazer.
- **Provas:** podem ter mais de um dia (`until`), horário e data estimada (`est`), que aparece marcada até sair o edital.
- **Pendências agendadas:** com "Só aparece a partir de" (`start`), a pendência fica fora das contagens e da Missão até a data.
- **Mira:** cada fase pode mirar numa prova ou na média ponderada do plano (`mix`), e o Mapa e as prioridades acompanham.
- **Dados:** `S.plan`, itens pequenos nos blocos `plan.0` a `plan.3`, para dois aparelhos mexerem em semanas diferentes sem se
  atropelar. O formato está no começo do módulo, no `index.html`.

## Simulados inéditos com IA

Em Simulados, "Criar simulado inédito" abre um formulário com:

- a prova que o simulado imita (ENEM, Fuvest, Unicamp, Unesp, UERJ, FAMERP, UFG, UFU ou outra, descrita pelo aluno);
- a dificuldade (igual à prova real, fácil, médio, difícil ou nível Medicina);
- quantas questões por disciplina (atalhos: prova completa, metade, 20 ou 10), o tempo de prova, 4 ou 5
  alternativas, a proposta de redação e os conteúdos em que focar;
- provas antigas em PDF, foto ou texto, que a IA usa só como referência de estilo e de conteúdo, sem copiar.

A IA primeiro planeja a prova (conteúdo e habilidade de cada questão, gabarito distribuído entre as letras) e
depois escreve as questões em lotes. Um lote recusado é refeito sozinho. Dá para pausar e continuar depois,
neste ou em outro aparelho.

A prova é feita no próprio app: cronômetro (só corre com a prova aberta), grade de questões, marcação de chute
e de "revisar depois", teclado (letras e setas), folha de respostas para quem fez no papel, correção automática
na entrega, anulação de questão, resolução comentada, levantamento do que estudar, envio dos erros ao caderno
e arquivo HTML para imprimir com folha de respostas e gabarito.

As questões ficam em blocos próprios na nuvem (`qst.<simulado>.<n>`, 10 por bloco), separados do simulado. Um
ENEM completo, com 180 questões e redação, ocupa 18 blocos de cerca de 25 KB.

## Correção de redação com IA

No cartão Redação de cada simulado, "Corrigir com IA" recebe o tema e o texto digitado, colado ou transcrito de
fotos da folha.

- **Fotos:** a IA transcreve sem corrigir os erros do aluno e marca `[ilegível]` onde não consegue ler. O aluno
  confere a transcrição antes de pedir a nota. As fotos não ficam salvas.
- **Resultado:** nota de 0 a 200 em cada uma das 5 competências do ENEM, com justificativa, trechos do texto e o
  que melhorar. O app arredonda para múltiplos de 40, aplica anulação e tangenciamento (competências 2, 3 e 5 até
  40) e descarta trechos citados que não existem no texto. Os níveis seguem, resumidos, a Cartilha do Participante
  do ENEM 2026 (Inep).
- **É uma estimativa:** a tela sempre diz "Nota estimada por IA, não é a nota oficial". Simulados de outras provas
  também usam os critérios do ENEM, com aviso.
- **Dados:** as correções ficam em `essayAI` no simulado (as 5 mais recentes), separadas da nota registrada à mão
  (`essay`), que elas nunca alteram. Nos gráficos vale a nota registrada à mão; sem ela, a estimativa mais recente,
  marcada com ≈. O texto ainda não corrigido fica guardado em `essayDraft`.

Os testes usam uma IA simulada: verificam o fluxo, não a precisão da nota.

## Pastas e subpastas de flashcards

Os cartões ficam em pastas (por matéria, como Biologia ou Física), e cada pasta pode ter subpastas por
conteúdo (Biologia › Citologia, Física › Cinemática). Uma pasta pode ter cartões soltos e subpastas ao mesmo
tempo; são só dois níveis.

- **Estudar:** "Estudar tudo" numa pasta revisa os cartões dela e das subpastas. Na subpasta, só os dela.
- **Organizar:**
  - em "Selecionar", marque cartões e mova para outra pasta ou subpasta, inclusive uma nova, criada na hora;
  - em "Editar", uma pasta solta passa a ficar dentro de outra.
- **Escolher a pasta:** os seletores de pasta (editar cartão, Memora IA, importar planilha e caderno de erros)
  mostram o caminho completo. A Memora IA pode criar a subpasta nova dentro da pasta escolhida.
- **Excluir:**
  - uma subpasta pode ir com os cartões ou deixá-los soltos na pasta maior;
  - uma pasta leva as subpastas junto;
  - tudo vai para a lixeira e volta inteiro.

### Organizar cartões que já existem

"Organizar cartões", na tela de flashcards ou dentro de uma pasta, reúne os cartões de todas as pastas.

- **Achar:** filtros por pasta (a pasta inteira, só os cartões soltos ou uma subpasta), busca sem acento na
  frente, no verso e nas etiquetas, e filtro por etiqueta.
- **Selecionar:** toque nos cartões ou em "Marcar os N", que pega todos os encontrados, inclusive os que ainda
  não apareceram na tela (a lista mostra 200 por vez).
- **Mover:** escolha uma pasta ou subpasta, ou crie uma nova na hora. Toda movimentação pode ser desfeita, e
  mover não muda o histórico de revisão.

Com uma pasta escolhida, "Organizar com IA" pede à IA a subpasta de cada cartão. A IA prefere as subpastas que
já existem, pode criar novas se isso estiver permitido, e vai em partes de 120 cartões, levando os nomes já
usados para a próxima parte.

Antes de aplicar, o aluno confere a sugestão: renomeia as subpastas novas e desmarca o que não quiser mover.
Nada muda antes de tocar em "Mover". Desfazer devolve os cartões e apaga as subpastas que ficaram vazias.

No banco de dados, uma subpasta é um baralho com `parent` apontando para a pasta principal. Uma subpasta cuja
pasta sumiu (por exemplo, apagada em outro aparelho) passa a aparecer como pasta principal, e nada se perde.

## Horários feitos

Cada bloco da aba Horários tem um quadradinho ao lado do nome da atividade, e os blocos de hoje também aparecem
com ele no Painel. Tocar no quadradinho marca o bloco como feito; tocar no resto do bloco continua abrindo o
editor. O cabeçalho mostra quantos blocos foram feitos na semana.

A rotina se repete toda semana, então a marca é guardada pela data daquele dia (`done` no bloco, com as últimas
10 semanas) e cada semana nova começa sem marcas.

## Rotina com IA a partir dos erros

"Montar rotina com IA", em Horários, mostra o que priorizar antes de gerar a rotina e envia essa lista à IA.

- **De onde vêm os erros:** questões erradas, em branco ou acertadas no chute nos simulados, caderno de erros e
  cartões com pelo menos um erro. A mesma questão no simulado e no caderno conta uma vez. Erro revisado pesa menos.
- **Ordem das matérias:** proporção de erros vezes o peso da matéria na prova escolhida em "Mirar em" (Famerp, ENEM,
  Fuvest, Unesp, UFG, UFU, Unicamp, Unifesp ou a média). No automático, vale a fase do plano ou a próxima prova cadastrada.
- **Ordem dos assuntos, dentro da matéria:** quantidade de erros vezes a frequência do assunto na prova. O que não
  está nos levantamentos fica com peso neutro.
- **Pesos e fontes:** ficam em `AIMS` e `TOPICS`, no `index.html`, e as fontes aparecem na janela. O campo `est` diz o
  que é estimativa. Revise a cada ano, quando saírem os editais.

A lista é calculada na hora e não altera nenhum registro. Só a prova escolhida é guardada (`settings.plAim`).

## Cartões criados pela IA

Os cartões que a IA cria vão direto para o baralho, e para a nuvem, assim que chegam. A lista "Criados agora"
serve só para ajustar, apagar (um ou todos, com desfazer) ou estudar. Se a IA sugerir um baralho com o nome de
um que já existe, os cartões entram nele.

O pedido em andamento também fica guardado na nuvem. Se o app fechar no meio (no iPad isso acontece ao sair dele,
e o Memora reabre do zero), a criação continua sozinha quando o aluno volta. Se outro aparelho assumir o pedido,
o primeiro não salva os mesmos cartões de novo. Pedidos com fotos ou PDF pedem para anexar de novo, porque os
arquivos não ficam guardados.

## Memória da IA

A IA não lembra de um pedido para o outro. Por isso o app guarda o que importa e envia junto nos pedidos. Fica em
Memora IA › Memória.

- **Guardado:** frases que o aluno escreve e até 2 por pedido que a IA aprende (campo `memoria` na resposta). A IA pode
  atualizar o que ela guardou, nunca o que o aluno escreveu. Cada item aprendido gera um aviso com Desfazer, e o que
  foi apagado não volta sozinho enquanto estiver na lixeira.
- **Dados do app:** próximas provas, matérias e assuntos com mais erros e últimos simulados, montados na hora.
- **Onde entra:** mentor, criação de cartões, rotina, análise de simulado, explicação de cartão e resolução de questão. Não
  entra na transcrição de fotos, na organização de cartões nem na criação de simulados, que imitam a prova real.
- **Redação:** a correção recebe o que foi pedido para melhorar nas 2 últimas correções, sem as notas antigas.
- **Dados:** `S.memory`, bloco `mem.0`, até 100 itens de 300 caracteres, com até 6.000 caracteres por pedido.
  `settings.memOff` desliga tudo e `settings.memNoAuto` impede a IA de guardar sozinha.

## Mentor

Em Hoje › Mentor. Conversa com a IA sobre o que priorizar, rotina, ritmo, simulados e erros.

- **O que ele recebe:** `mentFacts()` monta na hora provas, tempo de estudo em 7 dias e nos 7 anteriores, rotina e quanto
  dela foi cumprido, pendências, cartões, prioridades com o peso da prova, motivos dos erros, simulados e notas de
  redação. Vão junto a memória da IA e as últimas 14 mensagens. Desligar a memória não desliga esses dados.
- **Minha ficha:** provas que o aluno quer prestar, como funciona o colégio e a rotina pessoal (`settings.ficha`, até 2.000
  caracteres por campo). Vai em toda conversa e na rotina com IA. O que ele contar na conversa pode ir para a ficha com um toque.
- **Sugestões:** pendência, bloco na rotina, foco, foco da semana no plano, cartões, revisão e simulado. O app confere cada uma e nada muda até o
  aluno tocar. Pendência e bloco têm Desfazer e avisam quando batem com outro horário.
- **Cobrança:** o que foi aceito fica marcado com `from: "mentor"`, e ele vê o que foi feito nos últimos 21 dias.
- **Sem IA:** a tela inicial da conversa mostra prova, tempo da semana e maior prioridade, calculados no aparelho.
- **Se o app fechar no meio:** a pergunta fica salva e aparece "Tentar de novo".
- **Dados:** `S.mentor`, bloco `msg.0`, com as 40 mensagens mais recentes. "Nova conversa" manda a antiga para a lixeira.

## Como os dados são salvos

Cada item (pendência, sessão, cartão, simulado…) tem carimbo de tempo próprio e mora num bloco pequeno
da nuvem da conta Claude (`data/users/<id>/v2/b/…`). Mudanças em itens diferentes nunca se sobrescrevem,
mudanças simultâneas no mesmo item são fundidas campo a campo, e toda alteração fica guardada no aparelho
(IndexedDB) até a nuvem confirmar. Os dados do formato antigo são migrados sem apagar nada.

### Quanto cabe

A plataforma aceita até 25.000 blocos por artefato, de até 256 KB cada, e tem um limite de tamanho total que
ela não divulga. Os 25.000 blocos são do artefato inteiro: se outras pessoas usarem o mesmo link, o espaço é
dividido. O teste de carga `node e2e.js ano` simula um ano de uso pesado:

- 10.000 cartões com histórico;
- 104 simulados, 52 deles criados pela IA com 90 questões cada;
- 1.500 pendências, 2.000 erros no caderno e 6 sessões de estudo por dia.

Esse ano ocupa 794 blocos (3,2% do limite) e 21,8 MB. As questões criadas pela IA são cerca de metade disso.
O maior bloco fica com 77 KB e nada se perde.

| Medida | Resultado |
| --- | --- |
| Abrir num aparelho sem nada guardado | 8 s |
| Reabrir no mesmo aparelho | 1,3 s |
| Telas | menos de 0,3 s |

A cópia de segurança automática é compactada (gzip em base64 dentro de um JSON, porque a área de arquivos
aceita até 20 MB por arquivo). O ano pesado vira de 1 a 10 MB, conforme o texto, e a restauração aceita os
dois formatos. Se a nuvem encher, um aviso fixo no topo da tela oferece baixar a cópia na hora.

O envio para a nuvem acontece no máximo 3 segundos depois da primeira alteração, mesmo com o aluno mexendo
sem parar. Cada envio é anotado antes de sair, então a confirmação da nuvem é reconhecida como eco deste
aparelho mesmo quando chega antes da resposta do envio, e nenhuma alteração mais nova é desfeita. Quem abre
um link sem permissão de gravar vê o aviso "Este link não deixa salvar na nuvem" e os dados ficam guardados
no aparelho.
