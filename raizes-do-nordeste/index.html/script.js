
const STATUS_PEDIDO = Object.freeze({
  AGUARDANDO_PAGAMENTO: "AGUARDANDO_PAGAMENTO",
  PAGAMENTO_NEGADO: "PAGAMENTO_NEGADO",
  CANCELADO: "CANCELADO",
  PAGAMENTO_APROVADO: "PAGAMENTO_APROVADO",
  EM_PREPARACAO: "EM_PREPARACAO",
  PRONTO_PARA_RETIRADA: "PRONTO_PARA_RETIRADA",
  ENTREGUE: "ENTREGUE"
});

class Cliente {
  constructor({ id_cliente, nome, cpf = "", telefone = "", email }) {
    this.id_cliente = id_cliente;
    this.nome = nome;
    this.cpf = cpf;
    this.telefone = telefone;
    this.email = email;
  }
}

class Unidade {
  constructor({ id_unidade, nome, endereco }) {
    this.id_unidade = id_unidade;
    this.nome = nome;
    this.endereco = endereco;
  }
}

class Produto {
  constructor({ id_produto, nome, descricao, preco, disponibilidade = true, imagem = "" }) {
    this.id_produto = id_produto;
    this.nome = nome;
    this.descricao = descricao;
    this.preco = preco;
    this.disponibilidade = disponibilidade;
    this.imagem = imagem;
  }
}

class ItemPedido {
  constructor({ id_item, id_pedido, id_produto, quantidade, valor_unitario }) {
    this.id_item = id_item;
    this.id_pedido = id_pedido;
    this.id_produto = id_produto;
    this.quantidade = quantidade;
    this.valor_unitario = valor_unitario;
    this.subtotal = quantidade * valor_unitario;
  }
}

class Estoque {
  constructor({ id_estoque, id_unidade, id_produto, quantidade }) {
    this.id_estoque = id_estoque;
    this.id_unidade = id_unidade;
    this.id_produto = id_produto;
    this.quantidade = quantidade;
  }

  consultarEstoque() {
    return this.quantidade;
  }

  atualizarEstoque(quantidade) {
    this.quantidade = quantidade;
  }
}

class Pagamento {
  constructor({ id_pagamento, id_pedido, valor, status = "PENDENTE", forma_pagamento }) {
    this.id_pagamento = id_pagamento;
    this.id_pedido = id_pedido;
    this.valor = valor;
    this.status = status;
    this.forma_pagamento = forma_pagamento;
  }

  efetuarPagamento(gateway) {
    return gateway.processarPagamento(this);
  }

  tentarNovamente(gateway, aprovado) {
    this.status = "PENDENTE";
    return gateway.processarPagamento(this, aprovado);
  }
}

class Gateway {
  processarPagamento(pagamento, aprovado) {
    // No protótipo, a resposta é simulada pelo usuário na janela de pagamento.
    return this.retornarResultado(pagamento, aprovado);
  }

  retornarResultado(pagamento, aprovado) {
    pagamento.status = aprovado ? "APROVADO" : "RECUSADO";
    return pagamento.status;
  }
}

class Pedido {
  constructor({ id_pedido, cliente, unidade, data, itens, pagamento }) {
    this.id_pedido = id_pedido;
    this.id_cliente = cliente.id_cliente;
    this.id_unidade = unidade.id_unidade;
    this.data = data;
    this.status = STATUS_PEDIDO.AGUARDANDO_PAGAMENTO;
    this.valor_total = itens.reduce((total, item) => total + item.subtotal, 0);
    this.itens = itens;
    this.cliente = cliente;
    this.unidade = unidade;
    this.pagamento = pagamento;
  }

  realizarPedido() {
    this.status = STATUS_PEDIDO.AGUARDANDO_PAGAMENTO;
  }

  alterarPedido(novosItens) {
    if (![STATUS_PEDIDO.AGUARDANDO_PAGAMENTO, STATUS_PEDIDO.PAGAMENTO_NEGADO].includes(this.status)) {
      throw new Error("O pedido não pode mais ser alterado nesta etapa.");
    }
    this.itens = novosItens;
    this.valor_total = novosItens.reduce((total, item) => total + item.subtotal, 0);
    this.pagamento.valor = this.valor_total;
  }

  cancelarPedido() {
    if (![STATUS_PEDIDO.AGUARDANDO_PAGAMENTO, STATUS_PEDIDO.PAGAMENTO_NEGADO].includes(this.status)) {
      throw new Error("O cancelamento não está permitido para este pedido.");
    }
    this.status = STATUS_PEDIDO.CANCELADO;
  }

  acompanharPedido() {
    return this.status;
  }

  confirmarRecebimento() {
    if (this.status !== STATUS_PEDIDO.PRONTO_PARA_RETIRADA) {
      throw new Error("O pedido ainda não está pronto para retirada.");
    }
    this.status = STATUS_PEDIDO.ENTREGUE;
  }
}

class Cozinha {
  receberPedido(pedido) {
    if (pedido.status !== STATUS_PEDIDO.PAGAMENTO_APROVADO) return false;
    pedido.status = STATUS_PEDIDO.EM_PREPARACAO;
    return true;
  }

  atualizarStatus(pedido, novoStatus) {
    const transicoesPermitidas = {
      [STATUS_PEDIDO.PAGAMENTO_APROVADO]: STATUS_PEDIDO.EM_PREPARACAO,
      [STATUS_PEDIDO.EM_PREPARACAO]: STATUS_PEDIDO.PRONTO_PARA_RETIRADA
    };
    if (transicoesPermitidas[pedido.status] !== novoStatus) {
      throw new Error("Transição de status não permitida.");
    }
    pedido.status = novoStatus;
  }

  finalizarPreparo(pedido) {
    this.atualizarStatus(pedido, STATUS_PEDIDO.PRONTO_PARA_RETIRADA);
  }
}

class Administrador {
  gerenciarCardapio(produto, disponibilidade) {
    produto.disponibilidade = disponibilidade;
    return produto;
  }

  cadastrarProduto(dadosProduto) {
    const novoId = Math.max(0, ...produtos.map(produto => produto.id_produto)) + 1;
    const produto = new Produto({ id_produto: novoId, ...dadosProduto });
    produtos.push(produto);

    unidades.forEach(unidade => estoques.push(new Estoque({
      id_estoque: Math.max(0, ...estoques.map(item => item.id_estoque)) + 1,
      id_unidade: unidade.id_unidade,
      id_produto: produto.id_produto,
      quantidade: 0
    })));
    return produto;
  }

  gerenciarProduto(produto, dadosProduto) {
    Object.assign(produto, dadosProduto);
    return produto;
  }

  gerenciarEstoque(estoque, quantidade) {
    estoque.atualizarEstoque(quantidade);
  }

  consultarRelatorios(pedidos) {
    return pedidos.map(pedido => ({
      id_pedido: pedido.id_pedido,
      valor_total: pedido.valor_total,
      status: pedido.status
    }));
  }

  gerenciarUnidades(unidade) {
    unidades.push(unidade);
    produtos.forEach(produto => estoques.push(new Estoque({
      id_estoque: Math.max(0, ...estoques.map(item => item.id_estoque)) + 1,
      id_unidade: unidade.id_unidade,
      id_produto: produto.id_produto,
      quantidade: 0
    })));
    return unidade;
  }
}

// Dados por unidade.
const unidades = [
  new Unidade({ id_unidade: 1, nome: "Raízes Recife - PE", endereco: "Recife - PE" }),
  new Unidade({ id_unidade: 2, nome: "Raízes São Paulo - SP", endereco: "São Paulo - SP" })
];

const produtos = [
  new Produto({ id_produto: 1, nome: "Tapioca Nordestina", descricao: "Tapioca com queijo coalho", preco: 18, imagem: "imagem/tapioca.jpeg" }),
  new Produto({ id_produto: 2, nome: "Cuscuz Completo", descricao: "Cuscuz com manteiga", preco: 22, imagem: "imagem/cuscuznordestino.jpeg" }),
  new Produto({ id_produto: 3, nome: "Bolo de Milho", descricao: "Receita tradicional", preco: 12, imagem: "imagem/bolodemilho.jpeg" }),
  new Produto({ id_produto: 4, nome: "Suco de Cajá", descricao: "Suco natural regional", preco: 9, imagem: "imagem/sucodecaja.jpeg" }),
  new Produto({ id_produto: 5, nome: "Carne de Sol", descricao: "Acompanhamentos regionais", preco: 35, imagem: "imagem/carnedesol.jpeg" })
];

const estoques = [
  ...[[1, 1, 20], [1, 2, 15], [1, 3, 12], [1, 4, 25], [1, 5, 10],
  [2, 1, 12], [2, 2, 10], [2, 3, 7], [2, 4, 15], [2, 5, 8]]
    .map(([id_unidade, id_produto, quantidade], indice) =>
      new Estoque({ id_estoque: indice + 1, id_unidade, id_produto, quantidade }))
];

const gateway = new Gateway();
const cozinha = new Cozinha();
const administrador = new Administrador();

let clienteAtual = null;
let carrinho = [];
let pedidos = [];
let pedidoAtual = null;
let unidadeSelecionada = 1;
let estoqueSelecionado = null;
let proximoIdCliente = 1;
let proximoIdPedido = 1001;
let proximoIdPagamento = 5001;
let proximoIdItem = 1;

const dinheiro = valor => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const obterProduto = id => produtos.find(produto => produto.id_produto === Number(id));
const obterEstoque = (idUnidade, idProduto) =>
  estoques.find(item => item.id_unidade === Number(idUnidade) && item.id_produto === Number(idProduto));
const obterUnidade = id => unidades.find(unidade => unidade.id_unidade === Number(id));

function abrirPagina(nome, botao) {
  document.querySelectorAll(".pagina").forEach(pagina => pagina.classList.remove("ativa"));
  document.querySelectorAll(".aba").forEach(aba => aba.classList.remove("ativa"));
  document.getElementById(`pagina-${nome}`).classList.add("ativa");
  if (botao) botao.classList.add("ativa");
  if (nome === "cozinha") renderizarCozinha();
  if (nome === "estoque") renderizarEstoque();
  if (nome === "pedidos") renderizarPedidos();
  if (nome === "administrador") renderizarAdministrador();
}

function alterarUnidade() {
  unidadeSelecionada = Number(document.getElementById("seletorUnidade").value);
  carrinho = [];
  renderizarProdutos();
  renderizarCarrinho();
}

function renderizarProdutos() {
  const area = document.getElementById("listaProdutos");
  area.innerHTML = "";
  produtos.forEach(produto => {
    const estoque = obterEstoque(unidadeSelecionada, produto.id_produto);
    const quantidade = estoque ? estoque.consultarEstoque() : 0;
    const disponivel = produto.disponibilidade && quantidade > 0;
    const card = document.createElement("article");
    card.className = "produto";
    card.innerHTML = `
      <img class="imagem-produto" src="${produto.imagem}" alt="${produto.nome}"
        onerror="this.style.display='none'">
      <div class="produto-corpo">
        <h3>${produto.nome}</h3>
        <p>${produto.descricao}</p>
        <div class="produto-rodape"><strong>${dinheiro(produto.preco)}</strong>
          <span class="${disponivel ? "disponivel" : "indisponivel"}">${disponivel ? `${quantidade} disponíveis` : "Indisponível"}</span>
        </div>
        <button class="botao primario largura-total" ${disponivel ? "" : "disabled"}
          onclick="adicionarProduto(${produto.id_produto})">Adicionar</button>
      </div>`;
    area.appendChild(card);
  });
}

function adicionarProduto(idProduto) {
  const produto = obterProduto(idProduto);
  const estoque = obterEstoque(unidadeSelecionada, idProduto);
  const noCarrinho = carrinho.find(item => item.id_produto === Number(idProduto));
  const quantidadeSolicitada = (noCarrinho?.quantidade || 0) + 1;
  if (!estoque || quantidadeSolicitada > estoque.quantidade) {
    alert("Quantidade solicitada maior que o estoque disponível.");
    return;
  }
  if (noCarrinho) noCarrinho.quantidade++;
  else carrinho.push({ id_produto: produto.id_produto, nome: produto.nome, preco: produto.preco, quantidade: 1 });
  renderizarCarrinho();
}

function alterarQuantidade(idProduto, variacao) {
  const item = carrinho.find(produto => produto.id_produto === Number(idProduto));
  if (!item) return;
  const novaQuantidade = item.quantidade + variacao;
  const estoque = obterEstoque(unidadeSelecionada, idProduto);
  if (novaQuantidade > 0 && novaQuantidade <= estoque.quantidade) item.quantidade = novaQuantidade;
  else if (novaQuantidade <= 0) carrinho = carrinho.filter(produto => produto.id_produto !== Number(idProduto));
  else alert("Não há quantidade suficiente em estoque.");
  renderizarCarrinho();
}

function renderizarCarrinho() {
  const area = document.getElementById("itensCarrinho");
  area.innerHTML = "";
  if (!carrinho.length) area.innerHTML = '<p class="vazio">Seu carrinho está vazio.</p>';
  carrinho.forEach(item => {
    const linha = document.createElement("div");
    linha.className = "item-carrinho";
    linha.innerHTML = `<div><strong>${item.nome}</strong><small>${dinheiro(item.preco)} cada</small></div>
      <div class="controle-quantidade">
        <button onclick="alterarQuantidade(${item.id_produto}, -1)">−</button>
        <span>${item.quantidade}</span>
        <button onclick="alterarQuantidade(${item.id_produto}, 1)">+</button>
      </div>`;
    area.appendChild(linha);
  });
  document.getElementById("valorTotal").textContent = dinheiro(carrinho.reduce((soma, item) => soma + item.preco * item.quantidade, 0));
}

function abrirFinalizacao() {
  if (!carrinho.length) return alert("Adicione pelo menos um produto ao pedido.");
  document.getElementById("modalFinalizacao").classList.add("aberto");
}

function fecharModal(id) {
  document.getElementById(id).classList.remove("aberto");
}

document.getElementById("formFinalizacao").addEventListener("submit", evento => {
  evento.preventDefault();
  const nome = document.getElementById("nomeCliente").value.trim();
  const email = document.getElementById("emailCliente").value.trim();
  if (!nome || !email) return;

  clienteAtual = new Cliente({
    id_cliente: proximoIdCliente++,
    nome,
    cpf: document.getElementById("cpfCliente").value.trim(),
    telefone: document.getElementById("telefoneCliente").value.trim(),
    email
  });

  const itensPedido = carrinho.map(item => new ItemPedido({
    id_item: proximoIdItem++,
    id_pedido: proximoIdPedido,
    id_produto: item.id_produto,
    quantidade: item.quantidade,
    valor_unitario: item.preco
  }));

  for (const item of itensPedido) {
    const estoque = obterEstoque(unidadeSelecionada, item.id_produto);
    if (!estoque || estoque.quantidade < item.quantidade) {
      alert(`Estoque insuficiente para ${obterProduto(item.id_produto).nome}.`);
      return;
    }
  }

  const pagamento = new Pagamento({
    id_pagamento: proximoIdPagamento++,
    id_pedido: proximoIdPedido,
    valor: itensPedido.reduce((soma, item) => soma + item.subtotal, 0),
    forma_pagamento: document.getElementById("formaPagamento").value
  });

  pedidoAtual = new Pedido({
    id_pedido: proximoIdPedido++,
    cliente: clienteAtual,
    unidade: obterUnidade(unidadeSelecionada),
    data: new Date(),
    itens: itensPedido,
    pagamento
  });
  pedidoAtual.realizarPedido();
  pedidos.unshift(pedidoAtual);

  fecharModal("modalFinalizacao");
  document.getElementById("textoPagamento").textContent =
    `Pedido #${pedidoAtual.id_pedido} — ${dinheiro(pedidoAtual.valor_total)}. Simule a resposta do Gateway.`;
  document.getElementById("modalPagamento").classList.add("aberto");
  renderizarPedidos();
});

function processarRetornoPagamento(aprovado) {
  if (!pedidoAtual) return;
  const resultado = pedidoAtual.status === STATUS_PEDIDO.PAGAMENTO_NEGADO
    ? pedidoAtual.pagamento.tentarNovamente(gateway, aprovado)
    : pedidoAtual.pagamento.efetuarPagamento(gateway, aprovado);
  if (resultado === "APROVADO") {
  
    pedidoAtual.itens.forEach(item => {
      const estoque = obterEstoque(pedidoAtual.id_unidade, item.id_produto);
      estoque.atualizarEstoque(estoque.quantidade - item.quantidade);
    });
    pedidoAtual.status = STATUS_PEDIDO.PAGAMENTO_APROVADO;
    cozinha.receberPedido(pedidoAtual);
    alert("Pagamento aprovado! Pedido encaminhado para a cozinha.");
    carrinho = [];
  } else {
    pedidoAtual.status = STATUS_PEDIDO.PAGAMENTO_NEGADO;
    alert("Pagamento recusado. Você pode tentar novamente ou cancelar o pedido.");
  }
  fecharModal("modalPagamento");
  renderizarProdutos();
  renderizarCarrinho();
  renderizarCozinha();
  renderizarEstoque();
  renderizarPedidos();
}

function tentarNovoPagamento(idPedido, aprovado) {
  const pedido = pedidos.find(item => item.id_pedido === Number(idPedido));
  if (!pedido || pedido.status !== STATUS_PEDIDO.PAGAMENTO_NEGADO) return;
  const estoqueDisponivel = pedido.itens.every(item => {
    const estoque = obterEstoque(pedido.id_unidade, item.id_produto);
    return estoque && estoque.quantidade >= item.quantidade;
  });
  if (!estoqueDisponivel) return alert("Estoque insuficiente para uma nova tentativa de pagamento.");
  pedidoAtual = pedido;
  const resultado = pedido.pagamento.tentarNovamente(gateway, aprovado);
  if (resultado === "APROVADO") {
    pedido.itens.forEach(item => {
      const estoque = obterEstoque(pedido.id_unidade, item.id_produto);
      estoque.atualizarEstoque(estoque.quantidade - item.quantidade);
    });
    pedido.status = STATUS_PEDIDO.PAGAMENTO_APROVADO;
    cozinha.receberPedido(pedido);
  } else {
    pedido.status = STATUS_PEDIDO.PAGAMENTO_NEGADO;
  }
  renderizarTudo();
}

function cancelarPedido(idPedido) {
  const pedido = pedidos.find(item => item.id_pedido === Number(idPedido));
  if (!pedido) return;
  try {
    pedido.cancelarPedido();
    renderizarTudo();
  } catch (erro) { alert(erro.message); }
}

function avancarPreparo(idPedido) {
  const pedido = pedidos.find(item => item.id_pedido === Number(idPedido));
  if (!pedido) return;
  try {
    if (pedido.status === STATUS_PEDIDO.PAGAMENTO_APROVADO) cozinha.receberPedido(pedido);
    else if (pedido.status === STATUS_PEDIDO.EM_PREPARACAO) cozinha.finalizarPreparo(pedido);
    renderizarTudo();
  } catch (erro) { alert(erro.message); }
}

function confirmarRecebimento(idPedido) {
  const pedido = pedidos.find(item => item.id_pedido === Number(idPedido));
  if (!pedido) return;
  try { pedido.confirmarRecebimento(); renderizarTudo(); }
  catch (erro) { alert(erro.message); }
}

function renderizarCozinha() {
  const aprovados = pedidos.filter(p => p.status === STATUS_PEDIDO.PAGAMENTO_APROVADO).length;
  const preparacao = pedidos.filter(p => p.status === STATUS_PEDIDO.EM_PREPARACAO).length;
  const prontos = pedidos.filter(p => p.status === STATUS_PEDIDO.PRONTO_PARA_RETIRADA).length;
  document.getElementById("qtdAprovados").textContent = aprovados;
  document.getElementById("qtdPreparacao").textContent = preparacao;
  document.getElementById("qtdProntos").textContent = prontos;
  const area = document.getElementById("listaCozinha");
  const emAndamento = pedidos.filter(p => [
    STATUS_PEDIDO.PAGAMENTO_APROVADO, STATUS_PEDIDO.EM_PREPARACAO, STATUS_PEDIDO.PRONTO_PARA_RETIRADA
  ].includes(p.status));
  area.innerHTML = emAndamento.length ? emAndamento.map(p => `
    <article class="cartao-pedido">
      <div class="linha-pedido"><strong>Pedido #${p.id_pedido}</strong><span class="status">${p.status}</span></div>
      <p>${p.cliente.nome} · ${p.unidade.nome}</p>
      <ul>${p.itens.map(i => `<li>${i.quantidade}x ${obterProduto(i.id_produto).nome}</li>`).join("")}</ul>
      <div class="acoes-pedido">
        ${p.status === STATUS_PEDIDO.PAGAMENTO_APROVADO ? `<button class="botao primario" onclick="avancarPreparo(${p.id_pedido})">Iniciar preparo</button>` : ""}
        ${p.status === STATUS_PEDIDO.EM_PREPARACAO ? `<button class="botao primario" onclick="avancarPreparo(${p.id_pedido})">Finalizar preparo</button>` : ""}
        ${p.status === STATUS_PEDIDO.PRONTO_PARA_RETIRADA ? `<button class="botao primario" onclick="confirmarRecebimento(${p.id_pedido})">Confirmar recebimento</button>` : ""}
      </div>
    </article>`).join("") : '<p class="vazio">Não há pedidos na cozinha.</p>';
}

function renderizarEstoque() {
  renderizarSeletoresUnidades();
  const seletor = document.getElementById("seletorEstoque");
  const idUnidade = Number(seletor.value);
  const area = document.getElementById("tabelaEstoque");
  area.innerHTML = produtos.map(produto => {
    const estoque = obterEstoque(idUnidade, produto.id_produto);
    return `<tr><td>${produto.nome}</td><td>${estoque.quantidade > 0 ? "Disponível" : "Indisponível"}</td>
      <td>${estoque.quantidade}</td><td><button class="botao pequeno" onclick="abrirReposicao(${idUnidade},${produto.id_produto})">Repor</button></td></tr>`;
  }).join("");
}

function abrirReposicao(idUnidade, idProduto) {
  estoqueSelecionado = obterEstoque(idUnidade, idProduto);
  document.getElementById("nomeProdutoEstoque").textContent = obterProduto(idProduto).nome;
  document.getElementById("quantidadeReposicao").value = 1;
  document.getElementById("modalEstoque").classList.add("aberto");
}

function adicionarEstoque() {
  const quantidade = Number(document.getElementById("quantidadeReposicao").value);
  if (!estoqueSelecionado || !Number.isInteger(quantidade) || quantidade <= 0) {
    alert("Informe uma quantidade válida.");
    return;
  }
  administrador.gerenciarEstoque(estoqueSelecionado, estoqueSelecionado.quantidade + quantidade);
  fecharModal("modalEstoque");
  renderizarEstoque();
  renderizarProdutos();
}

function renderizarPedidos() {
  const area = document.getElementById("historicoPedidos");
  area.innerHTML = pedidos.length ? pedidos.map(p => `
    <article class="cartao-pedido">
      <div class="linha-pedido"><strong>Pedido #${p.id_pedido}</strong><span class="status">${p.status}</span></div>
      <p>${p.cliente.nome} · ${p.unidade.nome} · ${p.data.toLocaleString("pt-BR")}</p>
      <ul>${p.itens.map(i => `<li>${i.quantidade}x ${obterProduto(i.id_produto).nome} — ${dinheiro(i.subtotal)}</li>`).join("")}</ul>
      <div class="linha-pedido"><strong>Total: ${dinheiro(p.valor_total)}</strong>
        <span>Pagamento: ${p.pagamento.status}</span></div>
      <div class="acoes-pedido">
        ${p.status === STATUS_PEDIDO.PAGAMENTO_NEGADO ? `
          <button class="botao primario" onclick="abrirNovaTentativa(${p.id_pedido})">Tentar novamente</button>
          <button class="botao perigo" onclick="cancelarPedido(${p.id_pedido})">Cancelar pedido</button>` : ""}
      </div>
    </article>`).join("") : '<p class="vazio">Nenhum pedido registrado.</p>';
}

function abrirNovaTentativa(idPedido) {
  const pedido = pedidos.find(item => item.id_pedido === Number(idPedido));
  if (!pedido) return;
  pedidoAtual = pedido;
  document.getElementById("textoPagamento").textContent =
    `Nova tentativa do pedido #${pedido.id_pedido} — ${dinheiro(pedido.valor_total)}. Simule a resposta do Gateway.`;
  document.getElementById("modalPagamento").classList.add("aberto");
}

function renderizarSeletoresUnidades() {
  ["seletorUnidade", "seletorEstoque"].forEach(id => {
    const seletor = document.getElementById(id);
    if (!seletor) return;
    const valorAtual = seletor.value;
    seletor.innerHTML = unidades.map(unidade =>
      `<option value="${unidade.id_unidade}">${unidade.nome}</option>`
    ).join("");
    if (unidades.some(unidade => String(unidade.id_unidade) === valorAtual)) seletor.value = valorAtual;
    else seletor.value = String(unidades[0].id_unidade);
  });
}

function renderizarAdministrador() {
  renderizarSeletoresUnidades();
  document.getElementById("listaAdminProdutos").innerHTML = produtos.map(produto => `
    <div class="linha-admin"><div><strong>${produto.nome}</strong><small>${dinheiro(produto.preco)} · ${produto.disponibilidade ? "Disponível" : "Indisponível"}</small></div>
    <div class="acoes-pedido"><button class="botao pequeno" onclick="editarProduto(${produto.id_produto})">Editar</button>
    <button class="botao pequeno" onclick="alternarDisponibilidadeProduto(${produto.id_produto})">${produto.disponibilidade ? "Desativar" : "Ativar"}</button></div></div>`).join("");
  document.getElementById("listaAdminUnidades").innerHTML = unidades.map(unidade =>
    `<div class="linha-admin"><div><strong>${unidade.nome}</strong><small>${unidade.endereco}</small></div><span class="status">Ativa</span></div>`
  ).join("");
  const relatorios = administrador.consultarRelatorios(pedidos);
  const aprovados = pedidos.filter(p => [STATUS_PEDIDO.PAGAMENTO_APROVADO, STATUS_PEDIDO.EM_PREPARACAO, STATUS_PEDIDO.PRONTO_PARA_RETIRADA, STATUS_PEDIDO.ENTREGUE].includes(p.status));
  const faturamento = aprovados.reduce((soma, p) => soma + p.valor_total, 0);
  document.getElementById("resumoRelatorios").innerHTML = `
    <div class="indicador"><span>Total de pedidos</span><strong>${pedidos.length}</strong></div>
    <div class="indicador"><span>Pagamentos aprovados</span><strong>${aprovados.length}</strong></div>
    <div class="indicador"><span>Valor aprovado</span><strong>${dinheiro(faturamento)}</strong></div>`;
  document.getElementById("tabelaRelatorios").innerHTML = relatorios.length ? relatorios.map(relatorio => {
    const pedido = pedidos.find(p => p.id_pedido === relatorio.id_pedido);
    return `<tr><td>#${relatorio.id_pedido}</td><td>${pedido.unidade.nome}</td><td>${pedido.cliente.nome}</td><td>${dinheiro(relatorio.valor_total)}</td><td>${relatorio.status}</td></tr>`;
  }).join("") : '<tr><td colspan="5" class="vazio">Nenhum pedido para apresentar.</td></tr>';
}

function limparFormularioProduto() {
  document.getElementById("formProduto").reset();
  document.getElementById("idProdutoAdmin").value = "";
  document.getElementById("disponibilidadeProdutoAdmin").checked = true;
}

function editarProduto(idProduto) {
  const produto = obterProduto(idProduto);
  if (!produto) return;
  document.getElementById("idProdutoAdmin").value = produto.id_produto;
  document.getElementById("nomeProdutoAdmin").value = produto.nome;
  document.getElementById("descricaoProdutoAdmin").value = produto.descricao;
  document.getElementById("precoProdutoAdmin").value = produto.preco;
  document.getElementById("imagemProdutoAdmin").value = produto.imagem || "";
  document.getElementById("disponibilidadeProdutoAdmin").checked = produto.disponibilidade;
  document.getElementById("nomeProdutoAdmin").focus();
}

function alternarDisponibilidadeProduto(idProduto) {
  const produto = obterProduto(idProduto);
  administrador.gerenciarCardapio(produto, !produto.disponibilidade);
  renderizarAdministrador();
  renderizarProdutos();
}

document.getElementById("formProduto").addEventListener("submit", evento => {
  evento.preventDefault();
  const id = document.getElementById("idProdutoAdmin").value;
  const dados = {
    nome: document.getElementById("nomeProdutoAdmin").value.trim(),
    descricao: document.getElementById("descricaoProdutoAdmin").value.trim(),
    preco: Number(document.getElementById("precoProdutoAdmin").value),
    imagem: document.getElementById("imagemProdutoAdmin").value.trim(),
    disponibilidade: document.getElementById("disponibilidadeProdutoAdmin").checked
  };
  if (!dados.nome || !dados.descricao || !Number.isFinite(dados.preco) || dados.preco <= 0) return alert("Preencha os dados do produto corretamente.");
  if (id) administrador.gerenciarProduto(obterProduto(id), dados);
  else administrador.cadastrarProduto(dados);
  limparFormularioProduto();
  renderizarAdministrador();
  renderizarProdutos();
  renderizarEstoque();
});

document.getElementById("formUnidade").addEventListener("submit", evento => {
  evento.preventDefault();
  const nome = document.getElementById("nomeUnidadeAdmin").value.trim();
  const endereco = document.getElementById("enderecoUnidadeAdmin").value.trim();
  if (!nome || !endereco) return;
  const novaUnidade = new Unidade({
    id_unidade: Math.max(0, ...unidades.map(unidade => unidade.id_unidade)) + 1,
    nome,
    endereco
  });
  administrador.gerenciarUnidades(novaUnidade);
  evento.target.reset();
  renderizarAdministrador();
  renderizarSeletoresUnidades();
  renderizarEstoque();
});

function renderizarTudo() {
  renderizarSeletoresUnidades();
  renderizarProdutos();
  renderizarCarrinho();
  renderizarCozinha();
  renderizarEstoque();
  renderizarPedidos();
  if (document.getElementById("pagina-administrador").classList.contains("ativa")) renderizarAdministrador();
}

renderizarTudo();
