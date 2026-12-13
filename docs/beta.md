# Teste fechado (beta) com 3 a 5 alunos

O objetivo é usar o Ápice de verdade por **2 a 4 semanas** com poucos alunos de confiança, achar o que trava ou confunde e corrigir antes de abrir para mais gente.

## Antes de começar (você)

- [ ] Escolha de 3 a 5 alunos: pelo menos 1 com iPhone e 1 com Android, e se der 1 de corrida e 1 de musculação.
- [ ] Rode a migração do "Reportar problema" no Supabase: [20261213000100_feedback.sql](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261213000100_feedback.sql) (SQL Editor → New query → colar → Run).
- [ ] Confira o seu Perfil: nome, marca, WhatsApp, CREF e logo.
- [ ] Avisos no celular ligados (Perfil → Avisos no celular → Testar aviso).
- [ ] Combine com os alunos: o app está em teste e é para contar tudo o que parecer estranho.

## Mensagem pronta para mandar no WhatsApp

> Oi, [nome]! Estou testando o meu app de treino, o **Ápice**, e queria que você fosse um dos primeiros a usar. Nele você vê o treino do dia, marca o que fez, acompanha a sua evolução e recebe lembrete no celular.
> Vou te mandar um link de convite agora. Abra no celular, crie a sua conta e preencha a anamnese.
> Se algo der errado ou ficar confuso, toque em **Perfil → Reportar problema** ou me chame aqui. Isso me ajuda muito. Obrigado!

## Roteiro do aluno

Marque cada item quando o aluno fizer. Em "deu certo?", escreva **sim**, **não** ou o que aconteceu.

| #   | Como fazer                                                                              | O que deve acontecer                                                       | Deu certo? |
| --- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------- |
| 1   | Você manda o convite (Alunos → o aluno → convite) e o aluno abre o link no celular      | Abre a tela de criar conta do Ápice Aluno                                  |            |
| 2   | O aluno cria a conta (Google ou e-mail e senha)                                         | Entra e vê o termo                                                         |            |
| 3   | Lê e aceita o termo                                                                     | Vai para a anamnese                                                        |            |
| 4   | Preenche a anamnese até o fim e envia                                                   | Mostra que foi enviada; **o seu celular avisa**                            |            |
| 5   | Instala o app na tela de início (Perfil → Instalar o app)                               | Aparece o ícone do Ápice; abrir pelo ícone não mostra a barra do navegador |            |
| 6   | Você aceita a anamnese, monta e ativa a ficha                                           | O aluno vê o treino do dia na tela inicial                                 |            |
| 7   | O aluno abre o treino do dia, faz e marca as séries                                     | Os números ficam salvos mesmo se ele sair e voltar                         |            |
| 8   | Registra o treino (esforço, nota)                                                       | Aparece como feito; você vê na aba Hoje                                    |            |
| 9   | Registra uma dor de teste (qualquer região, intensidade baixa) e avisa você que é teste | **O seu celular avisa**; aparece o alerta no aluno                         |            |
| 10  | Liga o lembrete (Perfil → Lembrete de treino) e toca em Testar                          | Chega a notificação de teste                                               |            |
| 11  | No dia seguinte de treino, no horário escolhido                                         | Chega "Hoje é Treino … Bora?" (até 5 min de atraso)                        |            |
| 12  | Abre o Timer de um treino ou corrida                                                    | Conta o tempo, com som e vibração                                          |            |
| 13  | Abre Evolução                                                                           | Vê os treinos feitos, os recados e os gráficos                             |            |
| 14  | Faz um pagamento (Pix de valor pequeno ou o plano de verdade)                           | O pagamento aparece como pago para os dois                                 |            |
| 15  | Fica sem internet, abre o app e registra um treino                                      | Abre normalmente; o registro sobe quando a internet volta                  |            |
| 16  | Toca em Perfil → Reportar problema e manda "teste do beta"                              | Aparece "Obrigado!"; você vê em Perfil → Problemas reportados              |            |
| 17  | Esquece a senha de propósito (tela de entrar → Esqueci minha senha)                     | Chega o e-mail e ele cria uma nova                                         |            |

## Roteiro seu (instrutor)

| #   | O que conferir                                                  | Deu certo? |
| --- | --------------------------------------------------------------- | ---------- |
| 1   | Aba Hoje mostra quem treinou, quem faltou e os alertas          |            |
| 2   | Comentar um treino do aluno; ele vê em Evolução                 |            |
| 3   | Exportar a ficha em PDF e em imagem e mandar no WhatsApp        |            |
| 4   | Do dia 1º ao 7: "Relatórios do mês" na aba Hoje, gerar e mandar |            |
| 5   | Perfil → Problemas reportados: ler e marcar como resolvido      |            |
| 6   | Perfil → Backup: baixar a cópia                                 |            |

## Toda semana, durante o teste

- [ ] Abra **Perfil → Problemas reportados** e me mande os novos (pode copiar e colar aqui no chat). Eu corrijo e publico.
- [ ] Pergunte a cada aluno, em uma frase: "o que foi mais chato de usar?" e "o que você sentiu falta?".
- [ ] Anote aqui embaixo o que eles disserem.

## Anotações

-

## Fim do teste: pronto para mais alunos?

- [ ] Nenhum problema grave aberto (perdeu dado, não entrou, não abriu o treino).
- [ ] Os avisos e lembretes chegaram para todos que ligaram.
- [ ] Pelo menos um pagamento real deu certo.
- [ ] Os termos e a política de privacidade foram revisados por um advogado (`docs/legal/`).
