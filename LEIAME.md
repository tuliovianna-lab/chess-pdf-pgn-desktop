# Chess PDF to PGN

> 🇺🇸 Read in English: [README.md](README.md)

A janela do [chess-pdf-pgn](https://github.com/tuliovianna-lab/chess-pdf-pgn), que transforma um livro de xadrez impresso, em PDF, em PGN, o formato que os programas de xadrez abrem. Solte os livros, aperte um botão, e cada um vira um arquivo com as partidas, as variantes e os comentários.

![A janela, com cinco livros convertidos](docs/images/done-pt.png)

**Este projeto é só a interface.** Ler as páginas, conferir os lances e escrever o PGN é trabalho da biblioteca chess-pdf-pgn, que vem do [crates.io](https://crates.io/crates/chess-pdf-pgn) (o repositório público de bibliotecas em Rust). Uma mudança que altere o PGN deve ser feita lá, e todos os que usam a biblioteca a recebem.

## Instalar

Baixe o `chess-pdf-to-pgn-setup.exe` na [última versão](https://github.com/tuliovianna-lab/chess-pdf-pgn-desktop/releases/latest) e abra. Ele instala só para o seu usuário, sem pedir a senha de administrador, e já traz tudo o que precisa: nada é baixado durante o uso. Para remover, use Configurações > Aplicativos do Windows.

O instalador não tem assinatura digital, então o Windows pode mostrar "O Windows protegeu o computador" na primeira vez. Clique em **Mais informações** e depois em **Executar assim mesmo**.

## Usar

1. Solte PDFs ou uma pasta na janela, ou escolha pelos botões.

   ![A janela ao abrir](docs/images/start-pt.png)

2. Corrija o título e o autor com o lápis, se quiser. Eles vão para o PGN.
3. Escolha onde gravar o PGN: ao lado de cada PDF ou numa pasta sua.
4. Aperte **Converter**. Dá para parar, pular um livro ou acrescentar outros durante o trabalho.

   ![A janela durante a conversão](docs/images/converting-pt.png)

Se um livro não funciona, porque tem senha ou está danificado, a lista diz o motivo e o próximo continua.

Cada livro pronto diz quantos pontos há para conferir, página por página. Nenhum livro impresso sai perfeito. A mesma lista é gravada ao lado do PGN, num arquivo terminado em `.review.md`; dá para desligar isso nas configurações.

Um arquivo que já existe nunca é substituído, porque pode ter correções feitas à mão. O livro aparece como já convertido, e **Converter de novo** grava `Livro (2).pgn`.

Tudo acontece no seu computador: os livros não são enviados a lugar nenhum. Use com livros que você tem o direito de copiar. O PGN contém o texto do autor, que continua dono dos direitos.

Pelo teclado, Ctrl+O escolhe PDFs, Ctrl+Shift+O escolhe uma pasta, e Tab passa por tudo.

## O que esperar

- **Velocidade.** Um livro de 300 páginas leva de um a dois minutos com placa de vídeo, de qualquer marca. Sem ela, de 3 a 5 segundos por página.
- **Livros de partidas e de aberturas saem melhor.** Livros de exercícios, com um diagrama e a solução, podem sair com poucas partidas ou nenhuma.
- **Idiomas.** Foi testado com livros em inglês, com figurinhas (♘f3) ou letras inglesas (Nf3). As letras portuguesas (Cf3) e as de outros idiomas ainda não funcionam. Também não lê russo.
- **Windows 10 ou 11, de 64 bits.** No Linux e no Mac, use o [programa de linha de comando](https://github.com/tuliovianna-lab/chess-pdf-pgn/blob/main/LEIAME.md).

## Compilar

Compilar é transformar o código em programa. É preciso ter Windows, [Rust](https://rustup.rs), [Node.js](https://nodejs.org) e as ferramentas de C++ do Visual Studio.

```
npm install
npm run tauri dev
```

`npm run tauri build` monta o instalador, em `target/release/bundle/nsis/`.

Os dois rodam antes o `npm run resources`, que põe em `src-tauri/resources/` o que vai ao lado do programa: o modelo que lê o texto (31 MB, baixado uma vez do Hugging Face), a `DirectML.dll` e as bibliotecas do Visual C++. O aplicativo instalado já traz tudo e não tem código que use a internet.

A descrição de cada arquivo do projeto está no [README em inglês](README.md#files).

## Licença

[MIT](LICENSE). As bibliotecas que vão dentro do programa têm as suas próprias licenças: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
