const API_PRODUTOS = 'https://n8n2.belametais.com.br/webhook/obter-estoque-atualizado';

const API_CARD = 'https://script.google.com/macros/s/AKfycbwNFPGGsUaLUBeI_CMD4hgtsPO7JmncjJGqi2fUyZs8xZ-huzxdo1tzobQ5BoMkMvVO/exec';

let produtos = [];
let lista = JSON.parse(localStorage.getItem('listaAtual')) || []; 
// JSON.parse(...) transforma um texto JSON em objeto ou array JavaScript. 
// localStorage.getItem('listaAtual') pega do navegador um item salvo com o nome listaAtual 
// 'localStorage' é um armazenamento local do navegador.
// '.' acessa uma função ou propriedade dentro de um objeto.
// 'getItem' é uma função que busca algo salvo.
// ('listaAtual') passa o nome do item que queremos buscar.
// || significa “ou”. No JavaScript, ele pode ser usado como fallback.

const busca = document.getElementById('busca');
//getElementById significa “pegar elemento pelo id”.
// busca representa o input onde o usuário digita.

const sugestoes = document.getElementById('sugestoes');
//Essa div começa vazia, mas depois recebe os produtos filtrados. 

const divLista = document.getElementById('lista');
// Essa linha pega a div que mostra os itens selecionados.

const divCardsCriados = document.getElementById('cardsCriados');
// Essa linha pega a div onde os cards salvos serão exibidos.

async function carregarProdutos() {
// Essa linha cria uma função assíncrona chamada carregarProdutos.
// async indica que a função trabalha com processos que demoram, como buscar dados de uma API.  
  try {
  //Essa linha inicia um bloco de tentativa.
  // try significa “tente executar isso”.

    const resposta = await fetch(API_PRODUTOS);
    // await significa “espere terminar antes de continuar”.
    // fetch é a função nativa do JavaScript para fazer requisições HTTP.
    // (API_PRODUTOS) envia para o fetch a URL da API.
    // mportante: fetch(API_PRODUTOS) ainda não entrega os produtos prontos. Ele entrega uma resposta da requisição.

    produtos = await resposta.json();
    //Essa linha transforma a resposta da API em dados utilizáveis.
    // resposta.json() transforma a resposta em JSON.
    // Depois dessa linha, produtos deixa de ser [] e passa a conter os produtos vindos da API.

    mostrarLista();

    console.log('Produtos carregados:', produtos);

// samos try/catch para evitar que o sistema quebre totalmente quando a API falhar.
  
} catch (erro) {
  // Essa linha abre o bloco de erro.
  // catch captura erros que aconteceram no try.
  // (erro) cria uma variável chamada erro contendo as informações do erro.
  
    console.error('Erro ao carregar produtos:', erro);
  }
}

busca.addEventListener('input', mostrarSugestoes);

sugestoes.addEventListener('click', function(evento) {
  const itemClicado = evento.target.closest('.item-sugestao');

  if (!itemClicado) {
    return;
  }

  const codigo = itemClicado.getAttribute('data-codigo');

  adicionar(codigo);
});

function mostrarSugestoes() {
  const texto = busca.value.toLowerCase();

  sugestoes.innerHTML = '';

  if (texto === '') {
    return;
  }

  const filtrados = produtos.filter(produto => {
    const codigo = String(produto["Código"]).toLowerCase();
    const descricao = String(produto["Descrição"]).toLowerCase();

    return codigo.includes(texto) || descricao.includes(texto);
  });

  filtrados.slice(0, 10).forEach(produto => {
    const item = document.createElement('div');

    item.className = 'item-sugestao';
    item.setAttribute('data-codigo', produto["Código"]);

    item.innerHTML = `
      <strong>${produto["Descrição"] || 'Sem descrição'}</strong>
      <span>Código: ${produto["Código"]}</span>
      <span>Estoque: ${produto["Estoque"]}</span>
    `;

    sugestoes.appendChild(item);
  });
}

function adicionar(codigo) {
  const produto = produtos.find(produto => produto["Código"] == codigo);

  if (!produto) {
    alert('Produto não encontrado');
    return;
  }

  const itemNaLista = lista.find(item => item.codigo == codigo);

  if (itemNaLista) {
    itemNaLista.quantidade++;
  } else {
    lista.push({
      codigo: produto["Código"],
      descricao: produto["Descrição"] || 'Sem descrição',
      estoque: produto["Estoque"],
      quantidade: 1
    });
  }

  salvarListaLocal();
  mostrarLista();

  busca.value = '';
  sugestoes.innerHTML = '';
}

function aumentar(posicao) {
  lista[posicao].quantidade++;

  salvarListaLocal();
  mostrarLista();
}

function diminuir(posicao) {
  lista[posicao].quantidade--;

  if (lista[posicao].quantidade <= 0) {
    lista.splice(posicao, 1);
  }

  salvarListaLocal();
  mostrarLista();
}

function remover(posicao) {
  lista.splice(posicao, 1);

  salvarListaLocal();
  mostrarLista();
}

function mostrarLista() {
  divLista.innerHTML = '';

  if (lista.length === 0) {
    divLista.innerHTML = '<p>Nenhum item selecionado.</p>';
    return;
  }

  lista.forEach((item, posicao) => {
    divLista.innerHTML += `
      <div class="item-lista">
        <div>
          <strong>${item.descricao}</strong><br>
          <span>Código: ${item.codigo}</span><br>
          <span>Quantidade escolhida: ${item.quantidade}</span><br>
          <span>Estoque disponível: ${item.estoque}</span>
        </div>

        <div class="botoes-item">
          <button onclick="diminuir(${posicao})">-</button>
          <button onclick="aumentar(${posicao})">+</button>
          <button onclick="remover(${posicao})">Remover</button>
        </div>
      </div>
    `;
  });
}

async function gerarCard() {
  if (lista.length === 0) {
    alert('Adicione pelo menos um item antes de gerar o card.');
    return;
  }

  const cardId = 'card-' + Date.now();

  try {
    await fetch(API_CARD, {
      method: 'POST',
      mode: 'no-cors',
      body: JSON.stringify({
        acao: 'salvarCard',
        cardId: cardId,
        itens: lista
      })
    });

    alert('Card criado com sucesso.');

    lista = [];
    salvarListaLocal();
    mostrarLista();

    abrirAba('cards');

  } catch (erro) {
    console.error('Erro ao gerar card:', erro);
    alert('Erro ao gerar card.');
  }
}

async function carregarCardsCriados() {
  divCardsCriados.innerHTML = '<p>Carregando cards...</p>';

  try {
    const resposta = await fetch(API_CARD + '?acao=listarCards');
    const dados = await resposta.json();

    divCardsCriados.innerHTML = '';

    if (!dados.cards || dados.cards.length === 0) {
      divCardsCriados.innerHTML = '<p>Nenhum card criado ainda.</p>';
      return;
    }

    dados.cards.reverse().forEach(card => {
      let totalItens = 0;

      card.itens.forEach(item => {
        totalItens += Number(item.quantidade);
      });

      const divCard = document.createElement('div');
      divCard.className = 'card';

      divCard.innerHTML = `
        <div class="topo-card">
          <div>
            <h3>Card ${card.cardId}</h3>
            <p><strong>Total de itens:</strong> ${totalItens}</p>
          </div>

          <button class="botao-excluir" onclick="excluirCard('${card.cardId}')">
            Excluir card
          </button>
        </div>

        <hr>

        <div class="itens-card"></div>
      `;

      const itensCard = divCard.querySelector('.itens-card');

      card.itens.forEach(item => {
        itensCard.innerHTML += `
          <div class="item-card">
            <strong>${item.descricao}</strong><br>
            <span>Código: ${item.codigo}</span><br>
            <span>Quantidade: ${item.quantidade}</span><br>
            <span>Estoque disponível: ${item.estoque}</span>
          </div>
        `;
      });

      divCardsCriados.appendChild(divCard);
    });

  } catch (erro) {
    console.error('Erro ao carregar cards:', erro);
    divCardsCriados.innerHTML = '<p>Erro ao carregar cards.</p>';
  }
}

async function excluirCard(cardId) {
  const confirmar = confirm('Deseja excluir este card?');

  if (!confirmar) {
    return;
  }

  try {
    await fetch(API_CARD + '?acao=excluirCard&cardId=' + encodeURIComponent(cardId));

    await carregarCardsCriados();

  } catch (erro) {
    console.error('Erro ao excluir card:', erro);
    alert('Erro ao excluir card.');
  }
}

function abrirAba(aba) {
  document.getElementById('abaLista').style.display = 'none';
  document.getElementById('abaCards').style.display = 'none';

  if (aba === 'lista') {
    document.getElementById('abaLista').style.display = 'block';
  }

  if (aba === 'cards') {
    document.getElementById('abaCards').style.display = 'block';
    carregarCardsCriados();
  }
}

function salvarListaLocal() {
  localStorage.setItem('listaAtual', JSON.stringify(lista));
}

carregarProdutos();