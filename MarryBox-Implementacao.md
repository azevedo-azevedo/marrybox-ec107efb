# 💍 MarryBox
**Documento de Implementação — MicroSaaS Mobile-First**

*Versão 1.1 • Maio 2026*

---

## 1. Visão Geral do Produto

O MarryBox é um microSaaS mobile-first voltado para casamentos, inspirado no modelo de negócio da Cápsula do Tempo Eventos. A proposta central é permitir que convidados de um casamento tirem fotos e gravem vídeos diretamente pelo celular — sem baixar aplicativo — e que todo esse conteúdo seja armazenado automaticamente no Google Drive do casal.

A grande diferença técnica e de experiência em relação ao concorrente é que o MarryBox utiliza a câmera nativa do dispositivo em tela cheia, em vez de uma câmera virtual embutida no browser. Isso garante melhor qualidade de imagem, acesso a todos os recursos nativos (flash, zoom, modo retrato) e uma usabilidade muito superior, especialmente em smartphones.

---

## 2. Análise do Concorrente de Referência

### 2.1 Cápsula do Tempo — O que eles fazem bem

O site capsuladotempo.com é o benchmark deste projeto. Seus principais pontos de valor são:

- QR Code exclusivo por evento — convidado escaneia e já entra na plataforma
- Sem necessidade de app, login ou cadastro
- Upload ilimitado de fotos e vídeos
- Álbum digital instantâneo (pode exibir no telão via slideshow)
- Convidados ilimitados
- Armazenamento por 6 meses após o evento
- Modelo de cartão/pulseira com QR Code para imprimir

### 2.2 O que o MarryBox vai fazer diferente

Enquanto a Cápsula do Tempo exibe uma câmera virtual dentro do browser, o MarryBox redireciona o usuário para a câmera nativa do celular, ocupando 100% da tela. O fluxo de upload ocorre após a captura, via Web Share API ou input file nativo, sendo transparente para o usuário.

| Atributo | MarryBox | Cápsula do Tempo |
|---|---|---|
| **Câmera** | Nativa do celular (tela cheia) | Câmera virtual no browser |
| **Armazenamento** | Google Drive do casal | Plataforma proprietária |
| **Filtros** | Aplicados via canvas antes do upload (roadmap) | — |
| **Vídeos** | Gravação nativa + upload direto para Drive | — |
| **Custo** | Próprio Drive = zero custo de storage para o casal | — |
| **Público-alvo** | Casamento pessoal (MVP) → produto comercializável | — |

---

## 3. Arquitetura Técnica

### 3.1 Stack Recomendada para Lovable

O Lovable gera aplicações React/Vite com Supabase como backend. A stack abaixo é a mais compatível com esse ambiente:

| Camada | Tecnologia | Função |
|---|---|---|
| Frontend | React + Vite (Lovable) | Interface mobile-first |
| Câmera | `input[capture]` nativo / MediaRecorder API | Foto e vídeo nativos |
| Filtros (futuro) | Canvas 2D / WebGL | Aplicação de filtros no cliente |
| Upload | Google Drive API v3 (REST) | Envio das mídias |
| Auth Drive | Google OAuth 2.0 | Token do casal para upload |
| QR Code | qrcode.react ou qr-code-styling | Geração do QR por evento |
| Banco de dados | Supabase (PostgreSQL) | Metadados do evento e uploads |
| Hospedagem | Vercel / Netlify (gerado pelo Lovable) | Deploy do frontend |

### 3.2 Fluxo de Dados

1. Casal cria conta → autentica Google Drive via OAuth → evento criado no Supabase com ID único.
2. Sistema gera QR Code vinculado ao ID do evento → casal imprime ou compartilha.
3. Convidado escaneia QR Code → abre URL do evento no browser do celular.
4. Tela de captura exibe botão "Tirar Foto" ou "Gravar Vídeo".
5. Ao tocar, abre câmera nativa do celular em tela cheia via `<input capture>`.
6. Após captura, arquivo é enviado via Google Drive API para pasta do evento no Drive do casal.
7. Supabase registra metadado (nome do arquivo, timestamp, tipo, tamanho).
8. Galeria do casal exibe thumbs em tempo real via listagem do Drive.

### 3.3 Diagrama Simplificado de Telas

| Tela | Quem acessa | Descrição |
|---|---|---|
| Landing / Home | Público | Página de apresentação do MarryBox |
| Dashboard do casal | Casal autenticado | Criar evento, gerar QR, ver galeria |
| Página do evento (pública) | Convidados via QR Code | Captura de foto/vídeo |
| Galeria do evento | Casal autenticado | Visualização e download |
| Slideshow (TV/telão) | Casal autenticado | Exibição em tempo real |

---

## 4. Funcionalidades por Fase

### MVP — Fase 1 (Seu Casamento)

- Autenticação do casal com Google OAuth
- Criação de evento com nome, data e pasta no Google Drive
- Geração de QR Code exclusivo para o evento
- Página pública do evento acessível via QR Code sem login
- Captura de foto via câmera nativa do celular (`input[capture='environment']`)
- Captura de vídeo via câmera nativa (`input[capture='environment', accept='video/*']`)
- Upload automático para Google Drive na pasta do evento
- Feedback visual de sucesso/erro no upload
- Dashboard com galeria de thumbs das fotos enviadas
- Página de slideshow em tela cheia para exibir no telão

### Fase 2 — Produto Comercial

- Filtros de foto aplicados antes do upload (vintage, brilho, preto e branco)
- Campo para convidado adicionar nome/recado junto à foto
- Álbum público ou privado configurável pelo casal
- QR Code com design personalizado (cor, logo do evento)
- Cartão/pulseira PDF pronto para imprimir
- Notificações push/email para o casal a cada novo upload
- Página de checkout para venda do produto a terceiros
- Suporte a múltiplos eventos por conta
- Expiração configurável do QR Code (ex: 7 dias após o evento)

### Fase 3 — Crescimento

- Cápsula do Tempo digital: conteúdo bloqueado para ser aberto em data futura (1 ano de bodas)
- Integração com WhatsApp Business API para notificações
- Painel de analytics: total de fotos, convidados ativos, pico de uploads
- Marca branca (white-label) para fotógrafos e assessores de casamento

---

## 5. Implementação da Câmera Nativa (Detalhe Técnico)

Este é o diferencial central do MarryBox em relação à Cápsula do Tempo. A câmera deve ocupar 100% da tela e ser a câmera real do dispositivo, não uma câmera embutida no browser.

### 5.1 Captura de Foto

Usar um elemento `<input type='file' accept='image/*' capture='environment'>` estilizado para ocupar toda a tela. No iOS e Android modernos, isso abre diretamente o app de câmera nativo. O atributo `capture='environment'` aciona a câmera traseira por padrão (melhor para eventos).

### 5.2 Captura de Vídeo

Usar `<input type='file' accept='video/*' capture='environment'>`. Para vídeos longos, considerar chunked upload para o Google Drive usando a Upload Resumable API, que suporta arquivos de até 5TB e tolerância a falhas de conexão (comum em eventos com muita gente no Wi-Fi).

### 5.3 Filtros (Roadmap)

Após a captura, exibir preview da imagem em um canvas HTML. Aplicar filtros CSS/WebGL via canvas antes de enviar o arquivo para o Drive. Isso mantém o processamento no cliente, sem custo de servidor.

### 5.4 Compatibilidade de Dispositivos

| Plataforma | Comportamento |
|---|---|
| iOS Safari | Suporta `input[capture]` desde iOS 10. Abre câmera nativa. |
| Android Chrome | Suporta `input[capture]`. Abre câmera nativa com tela cheia. |
| Desktop (fallback) | Abre seletor de arquivo. Exibir aviso para usar o celular. |
| PWA | Se instalado como PWA, comportamento idêntico ao browser. |

---

## 6. Integração com Google Drive

### 6.1 Configuração OAuth

O casal autentica uma única vez no Google. O MarryBox solicita o escopo `https://www.googleapis.com/auth/drive.file`, que permite criar e gerenciar apenas os arquivos criados pelo próprio app — sem acesso ao restante do Drive.

### 6.2 Estrutura de Pastas no Drive

```
MarryBox/
  └── [Nome do Evento] — [Data]/
       ├── Fotos/
       └── Videos/
```

### 6.3 Upload via API

Usar Google Drive API v3 — endpoint multipart upload para fotos (< 5MB) e resumable upload para vídeos (> 5MB). O token de acesso fica no Supabase (criptografado), sendo renovado automaticamente via refresh token.

### 6.4 Limitações e Mitigações

- **Limite de quota:** 15GB gratuito no Drive. Para casamentos com 200+ convidados, recomendar conta Google One (100GB ≈ R$3,99/mês).
- **Rate limit da API:** 1.000 requests/100s por usuário. Para eventos grandes, implementar fila de uploads com retry exponential backoff.
- **Conexão instável em eventos:** usar upload resumable em todos os arquivos para tolerância a falhas.

---

## 7. Prompt de Criação no Lovable

Cole o texto abaixo na criação do projeto no Lovable:

```
Crie um microSaaS mobile-first chamado MarryBox para casamentos. O produto permite que convidados escaneiem um QR Code e sejam direcionados a uma página web (sem login, sem app) onde podem tirar fotos e gravar vídeos usando a câmera nativa do celular em tela cheia — via <input type="file" capture="environment"> — e fazer upload automático para o Google Drive do casal via Google Drive API v3. Use React + Vite + Supabase. Implemente: (1) autenticação do casal com Google OAuth (escopo drive.file); (2) criação de evento com geração de QR Code exclusivo; (3) página pública do evento acessível via QR Code com botões "Tirar Foto" e "Gravar Vídeo" que ativam a câmera nativa em tela cheia; (4) upload das mídias para uma pasta no Google Drive do casal; (5) dashboard do casal com galeria de fotos e slideshow. O design deve ser elegante, romântico e minimalista — paleta rosa e off-white. Mobile-first em tudo.
```

---

## 8. Roadmap de Desenvolvimento

| Fase | Prazo Estimado | Entregáveis |
|---|---|---|
| MVP (Seu Casamento) | 1–2 semanas | Auth Drive, QR Code, câmera nativa, upload, galeria, slideshow |
| Estabilização | 1 semana | Testes em iOS/Android, retry de upload, feedback UX |
| Produto Comercial | 3–4 semanas | Filtros, recados, checkout, PDF de cartão, multi-evento |
| Crescimento | Ongoing | Cápsula do Tempo, analytics, white-label, WhatsApp |

---

## 9. Modelo de Negócio (Versão Comercial)

### 9.1 Precificação Sugerida

Referência: Cápsula do Tempo cobra R$489 por evento. O MarryBox pode competir com preço similar ou menor, com diferencial da câmera nativa e do armazenamento no Drive do próprio casal (custo zero de storage).

| Plano | Preço | Inclui |
|---|---|---|
| Básico | R$ 297 | 1 evento, QR Code, câmera nativa, Drive do casal, galeria |
| Premium | R$ 447 | Tudo do Básico + filtros, recados, slideshow, PDF do cartão |
| Bodas | R$ 597 | Tudo do Premium + Cápsula do Tempo (abertura em 1 ano) |

### 9.2 Diferenciais de Venda

- Câmera nativa do celular = fotos com a qualidade real do smartphone do convidado
- Armazenamento no Google Drive do casal = zero risco de perda, acesso vitalício
- Sem aplicativo, sem cadastro, sem complicação para os convidados
- Slideshow em tempo real para o telão da festa
- Possibilidade de Cápsula do Tempo (memórias entregues em 1 ano de bodas)

---

## 10. Considerações Finais

O MarryBox nasceu como uma solução pessoal para um casamento real, o que é a origem ideal de um produto: resolver uma dor genuína. A integração com Google Drive elimina o custo de infraestrutura de storage no MVP, permitindo validar a ideia sem investimento. A câmera nativa é o diferencial técnico mais importante — ela torna a experiência do convidado muito superior à de qualquer concorrente que use câmera virtual no browser.

Para o Lovable, o projeto é bem adequado: React + Supabase + integrações OAuth via API REST são o ambiente natural da plataforma. Após validar no próprio casamento, o produto estará pronto para ser comercializado com ajustes mínimos.

---

*💍 MarryBox — Eternizando momentos, do jeito certo.*
