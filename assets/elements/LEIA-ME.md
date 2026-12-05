# assets/elements

Elementos gráficos extras (selos, etiquetas, molduras, rabiscos) para as
composições geradas pela IA e para o editor do Studio.

- Formatos: `.svg`, `.png`, `.jpg`, `.webp` (PNG/SVG com fundo transparente)
- Nome do arquivo = nome mostrado no Studio (ex.: `selo-artesanal.svg` → "Selo artesanal")
- O motor posiciona pelo centro e mantém a proporção original

Depois de adicionar ou remover arquivos, rode:

```
npm run build:assets
```

e faça o deploy. Pasta vazia = nenhum elemento oferecido, sem caminhos falsos.
