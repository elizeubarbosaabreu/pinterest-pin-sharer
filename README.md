# Pinterest Pin Sharer

Extensão para Chrome/Brave que compartilha produtos de e-commerce direto para o Pinterest com imagem, título, descrição e link monetizado pré-preenchidos.

## Funcionalidades

- **Extração automática** de dados de produtos em:
  - Mercado Livre
  - Shopee
  - Magalu (Magazine Luiza)
  - Cursos24Horas
  - Qualquer site genérico (via Open Graph)
- **Pré-preenchimento automático** no criador de pins do Pinterest:
  - Imagem do produto
  - Título
  - Descrição
  - Link de afiliado
- **Gerenciamento de pastas (boards)** — adicione e selecione suas pastas do Pinterest
- **Navegação entre imagens** — escolha qual imagem do produto compartilhar
- **Links de afiliado** já configurados com parâmetros de rastreamento

## Instalação

1. Clone o repositório:
   ```bash
   git clone https://github.com/elizeubarbosaabreu/pinterest-pin-sharer.git
   ```
2. Abra `brave://extensions/` ou `chrome://extensions/`
3. Ative o **Modo do desenvolvedor**
4. Clique em **Carregar extensão sem compactar**
5. Selecione a pasta `pinterest-pin-sharer`

## Como usar

1. Navegue até a página de um produto
2. Clique no ícone da extensão na barra de ferramentas
3. Revise e edite título, descrição e link
4. (Opcional) Selecione ou adicione uma pasta do Pinterest
5. Clique em **Compartilhar**
6. O criador de pins do Pinterest abrirá com todos os campos preenchidos
7. Clique em **Publicar** no Pinterest

## Estrutura

```
pinterest-pin-sharer/
├── manifest.json      # Configuração da extensão (Manifest V3)
├── popup.html         # Interface da extensão
├── popup.js           # Lógica da popup e extração
├── background.js      # Service worker (fetch, storage, detecção de abas)
├── content.js         # Extração de dados de produtos
├── pinterest.js       # Content script para preencher o Pinterest
└── icons/             # Ícones da extensão
```

## Lojas suportadas

| Loja     | Título | Descrição | Preço | Imagem | Link afiliado |
|----------|--------|-----------|-------|--------|---------------|
| ML       | ✅      | ✅         | ✅     | ✅      | ✅             |
| Shopee   | ✅      | ✅         | ✅     | ✅      | ✅             |
| Magalu   | ✅      | ✅         | ✅     | ✅      | ✅             |
| C24H     | ✅      | ✅         | ✅     | ✅      | ✅             |
| Genérico | ✅      | ✅         | —     | ✅      | —             |

## Tecnologias

- Chrome Extension Manifest V3
- Content Scripts
- Chrome Storage API
- Chrome Scripting API

## Licença

MIT
