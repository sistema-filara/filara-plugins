# Regras comuns da Filara

Valem para todas as skills e POPs. Quando um texto antigo discordar do último uso real (última proposta, mensagem ou contrato enviado), vale o último uso, e o texto antigo é corrigido.

## O sistema é a fonte do processo
- Antes de executar um processo, ler a versão publicada no sistema. Isso só existe no computador do Tiesco (`node .claude/skills/_comum/ler-processo.mjs "<nome>"`). No plugin, vale a skill.
- Se o publicado no sistema discordar da skill (ordem, quem faz, prazo, aprovação), vale o sistema. Avisar a diferença.
- Sem versão publicada no sistema, vale a skill. Rascunho nunca vale.
- Nunca sobrescrever processo ou POP editado pela equipe.

## Confirmação e envio
- Mensagem nova para cliente ou terceiro só sai com ok explícito.
- Antes de agendar: nome, mensagem, motivo, instância, data e hora.
- Comunicação em grupo de cliente sai pela Amélia.

## Escrita
- WhatsApp: natural, 1 ou 2 emojis, sem travessão.
- Peça comercial: valor para o cliente, sem explicar método interno, sem travessão.
- Informação que falta é perguntada ou declarada. Nunca chutada.

## Prazos
- Proposta pedida fica pronta em até 24h.

## CRM
- A etapa real fica em `sf_lead_instancias`; manter `sf_leads` sincronizado.
- Antes de resumir um lead: conversa (`sf_conversas`), grupo (`sf_mensagens_grupo`) e ata no Drive.
- A cadência D1, D2, D3, D5 e D6 foi abolida.

## Técnica
- Datas no Directus com horário e `-03:00`.
- No PowerShell, enviar corpo JSON em bytes UTF-8. No curl do Bash, `--data-binary` com heredoc.
- Chaves e tokens só por variável de ambiente, nunca impressos nem gravados em arquivo versionado.

## Produtos em foco
Combo Amélia + Sonar Pro (a Amélia não é vendida sozinha), Sonar Pro, Agência de IA e Pacote de Horas. A tabela lida pelas IAs é `sf_tipos_servico`.
