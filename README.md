# Site do SENTINELA

Página estática (HTML + CSS + JS, sem framework) para o QR code do banner.
Abre o vídeo do protótipo assim que carrega e depois apresenta o projeto.

```
site/
  index.html        conteúdo da página
  assets/style.css  visual (cores e fontes no topo, em :root)
  assets/app.js     vídeo, réplica do LCD 16x2 e animações
  assets/unisenai.png
  video/            coloque aqui o sentinela.mp4 (se não usar YouTube)
```

## Ver no computador

```bash
python3 -m http.server 8765 --directory sentinela-vibracao/site
```

Depois abra http://localhost:8765.

## Colocar o vídeo

Edite o bloco `VIDEO` no topo de `assets/app.js`:

- **YouTube (recomendado):** suba o vídeo como "Não listado" e cole só o ID (`https://youtu.be/AbCdEf12345` → `youtube: "AbCdEf12345"`).
- **Arquivo próprio:** deixe `youtube: ""` e salve o vídeo como `video/sentinela.mp4` (H.264). O GitHub recusa arquivos acima de 100 MB, então comprima antes (o ideal é ficar abaixo de 50 MB).

Os navegadores só deixam um vídeo começar sozinho **sem som**. Por isso ele começa mudo e aparece o botão "Ativar som".
Enquanto não houver vídeo, a página mostra o LCD animado com "Vídeo do protótipo em breve".

## Publicar

- **Vercel:** importe o repositório e use `sentinela-vibracao/site` como *Root Directory*, sem comando de build.
- **GitHub Pages:** publique a pasta `site` (por exemplo, com uma Action de Pages ou copiando o conteúdo para a raiz de um repositório próprio).

Todos os caminhos são relativos, então funcionam também em `usuario.github.io/repositorio/`.

## QR code

O QR code deve apontar para o **endereço do site**, não para o vídeo. Assim dá para trocar o vídeo depois sem reimprimir o banner.

```bash
qrencode -l H -m 4 -s 20 -o qr-sentinela.png "https://ENDERECO-DO-SITE"
qrencode -l H -m 4 -t SVG -o qr-sentinela.svg "https://ENDERECO-DO-SITE"
```

Imprima com os módulos escuros sobre um fundo claro. Vermelho sobre fundo escuro atrapalha a leitura.
