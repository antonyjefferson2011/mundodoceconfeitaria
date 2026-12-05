# assets/backgrounds

Fundos prontos usados pelo **Gerar em massa** e pelo catálogo do Studio.

- Formatos: `.svg`, `.png`, `.jpg`, `.webp`
- Nome do arquivo = nome mostrado no Studio (ex.: `papel-kraft.png` → "Papel kraft")
- Prefira 1080 × 1920 px (Story) ou texturas que possam ser esticadas
- Proporção quadrada também funciona: o motor cobre a área sem deformar

Depois de adicionar ou remover arquivos, rode:

```
npm run build:assets
```

e faça o deploy. Enquanto a pasta estiver vazia, o Studio simplesmente não
oferece fundos — nenhum caminho é inventado.
