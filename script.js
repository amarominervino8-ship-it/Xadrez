const tabuleiro = document.getElementById("tabuleiro");
const turnoTexto = document.getElementById("turno");
const reiniciar = document.getElementById("reiniciar");

const inicial = [
    ["r","n","b","q","k","b","n","r"],
    ["p","p","p","p","p","p","p","p"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["P","P","P","P","P","P","P","P"],
    ["R","N","B","Q","K","B","N","R"]
];

const simbolos = {
    r:"♜", n:"♞", b:"♝", q:"♛", k:"♚", p:"♟",
    R:"♖", N:"♘", B:"♗", Q:"♕", K:"♔", P:"♙"
};

let jogo = inicial.map(linha => [...linha]);
let vez = "branca";
let selecionada = null;
let computadorPensando = false;
let temporizador = null;
let terminou = false;

function cor(peca) {
    if (!peca) return null;

    return peca === peca.toUpperCase()
        ? "branca" : "preta";
}

function caminhoLivre(l, c, x, y) {
    const dl = Math.sign(x - l);
    const dc = Math.sign(y - c);

    l += dl;
    c += dc;

    while (l !== x || c !== y) {
        if (jogo[l][c]) return false;

        l += dl;
        c += dc;
    }

    return true;
}

function movimentoValido(l, c, x, y) {
    const peca = jogo[l][c];
    const destino = jogo[x][y];

    if (!peca || (l === x && c === y))
        return false;

    if (destino && cor(peca) === cor(destino))
        return false;

    const dl = x - l;
    const dc = y - c;
    const a = Math.abs(dl);
    const b = Math.abs(dc);

    switch (peca.toLowerCase()) {

        case "p": {
            const direcao = cor(peca) === "branca" ? -1 : 1;
            const inicio = cor(peca) === "branca" ? 6 : 1;

            if (dc === 0 && !destino) {
                if (dl === direcao) return true;

                if (l === inicio && dl === 2 * direcao)
                    return !jogo[l + direcao][c];
            }

            return b === 1 && dl === direcao && !!destino;
        }

        case "n":
            return (a === 2 && b === 1) ||
                   (a === 1 && b === 2);

        case "r":
            return (dl === 0 || dc === 0) &&
                   caminhoLivre(l, c, x, y);

        case "b":
            return a === b &&
                   caminhoLivre(l, c, x, y);

        case "q":
            return (a === b || dl === 0 || dc === 0) &&
                   caminhoLivre(l, c, x, y);

        case "k":
            return a <= 1 && b <= 1;
    }

    return false;
}

function emXeque(jogador) {
    const rei = jogador === "branca" ? "K" : "k";
    let posicao = null;

    for (let l = 0; l < 8; l++) {
        for (let c = 0; c < 8; c++) {
            if (jogo[l][c] === rei)
                posicao = [l, c];
        }
    }

    if (!posicao) return true;

    for (let l = 0; l < 8; l++) {
        for (let c = 0; c < 8; c++) {
            if (jogo[l][c] &&
                cor(jogo[l][c]) !== jogador &&
                movimentoValido(l, c, ...posicao)) {
                return true;
            }
        }
    }

    return false;
}

function podeMover(l, c, x, y) {
    if (!movimentoValido(l, c, x, y))
        return false;

    const origem = jogo[l][c];
    const destino = jogo[x][y];

    if (destino.toLowerCase() === "k")
        return false;

    jogo[x][y] = origem;
    jogo[l][c] = "";

    const valido = !emXeque(cor(origem));

    jogo[l][c] = origem;
    jogo[x][y] = destino;

    return valido;
}

function listarJogadas(jogador) {
    const jogadas = [];

    for (let l = 0; l < 8; l++) {
        for (let c = 0; c < 8; c++) {

            if (cor(jogo[l][c]) !== jogador)
                continue;

            for (let x = 0; x < 8; x++) {
                for (let y = 0; y < 8; y++) {

                    if (podeMover(l, c, x, y)) {
                        jogadas.push({l, c, x, y});
                    }
                }
            }
        }
    }

    return jogadas;
}

function moverPeca(l, c, x, y) {
    jogo[x][y] = jogo[l][c];
    jogo[l][c] = "";

    // Promoção automática para dama
    if (jogo[x][y] === "P" && x === 0)
        jogo[x][y] = "Q";

    if (jogo[x][y] === "p" && x === 7)
        jogo[x][y] = "q";
}

function verificarFim() {
    if (listarJogadas(vez).length > 0)
        return false;

    terminou = true;

    if (emXeque(vez)) {
        turnoTexto.textContent =
            vez === "branca"
            ? "Xeque-mate! Computador venceu!"
            : "Xeque-mate! Você venceu!";
    } else {
        turnoTexto.textContent = "Empate!";
    }

    return true;
}

// INTELIGÊNCIA DO COMPUTADOR
function computadorJoga() {
    if (terminou || vez !== "preta")
        return;

    const jogadas = listarJogadas("preta");

    if (jogadas.length === 0) {
        verificarFim();
        desenhar();
        return;
    }

    const valores = {
        p: 1,
        n: 3,
        b: 3,
        r: 5,
        q: 9,
        k: 100
    };

    // Avalia as jogadas disponíveis
    for (const jogada of jogadas) {
        const {l, c, x, y} = jogada;

        const capturada = jogo[x][y].toLowerCase();

        let pontos = Math.random() * 2;

        // Prioriza capturas
        if (capturada)
            pontos += valores[capturada] * 10;

        // Prefere controlar o centro
        if (x >= 2 && x <= 5 && y >= 2 && y <= 5)
            pontos += 2;

        // Prioriza dar xeque
        const origem = jogo[l][c];
        const destino = jogo[x][y];

        jogo[x][y] = origem;
        jogo[l][c] = "";

        if (emXeque("branca"))
            pontos += 5;

        jogo[l][c] = origem;
        jogo[x][y] = destino;

        jogada.pontos = pontos;
    }

    jogadas.sort((a, b) => b.pontos - a.pontos);

    const melhor = jogadas[0];

    moverPeca(
        melhor.l,
        melhor.c,
        melhor.x,
        melhor.y
    );

    vez = "branca";
    computadorPensando = false;

    verificarFim();
    desenhar();
}

function clicarCasa(l, c) {
    if (vez !== "branca" ||
        computadorPensando || terminou)
        return;

    const peca = jogo[l][c];

    if (cor(peca) === "branca") {
        selecionada = [l, c];
        desenhar();
        return;
    }

    if (!selecionada) return;

    const [origemL, origemC] = selecionada;

    if (podeMover(origemL, origemC, l, c)) {

        moverPeca(origemL, origemC, l, c);

        selecionada = null;
        vez = "preta";

        if (verificarFim()) {
            desenhar();
            return;
        }

        computadorPensando = true;
        desenhar();

        // Computador joga após 700 milissegundos
        temporizador = setTimeout(() => {
            computadorJoga();
        }, 700);
    }

    desenhar();
}

function desenhar() {
    tabuleiro.innerHTML = "";

    if (!terminou) {
        turnoTexto.textContent = computadorPensando
            ? "Computador pensando..."
            : "Sua vez — Brancas";

        if (emXeque(vez))
            turnoTexto.textContent += " — Xeque!";
    }

    for (let l = 0; l < 8; l++) {
        for (let c = 0; c < 8; c++) {

            const casa = document.createElement("div");
            const peca = jogo[l][c];

            casa.classList.add("casa");

            casa.classList.add(
                (l + c) % 2 === 0 ? "clara" : "escura"
            );

            if (peca) {
                casa.textContent = simbolos[peca];
                casa.classList.add(cor(peca));
            }

            if (selecionada) {
                const [sl, sc] = selecionada;

                if (sl === l && sc === c) {
                    casa.classList.add("selecionada");

                } else if (podeMover(sl, sc, l, c)) {
                    casa.classList.add("possivel");
                }
            }

            casa.addEventListener("click", () => {
                clicarCasa(l, c);
            });

            tabuleiro.appendChild(casa);
        }
    }
}

reiniciar.addEventListener("click", () => {

    clearTimeout(temporizador);

    jogo = inicial.map(linha => [...linha]);

    vez = "branca";
    selecionada = null;
    computadorPensando = false;
    terminou = false;

    desenhar();
});

desenhar();