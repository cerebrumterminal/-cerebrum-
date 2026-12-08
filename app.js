(function () {
  "use strict";

  const PRODUCTS = [
    {
      id: 1,
      sku: "CRB-HERO-169",
      name: "Abismo",
      format: "16:9 hero / web",
      size: "1280×720",
      price: 15,
      preview: "assets/previews/01-hero.jpg",
      file: "01-cerebrum-hero-16x9.jpg",
      previewClass: "",
      blurb: "Banner cinematográfico em tela larga para capas, sites e anúncios.",
    },
    {
      id: 2,
      sku: "CRB-POST-11",
      name: "Nexus",
      format: "1:1 post",
      size: "1024×1024",
      price: 8,
      preview: "assets/previews/02-post.jpg",
      file: "02-cerebrum-post-1x1.jpg",
      previewClass: "",
      blurb: "Formato quadrado para feed, avatar de marca e posts.",
    },
    {
      id: 3,
      sku: "CRB-STORY-916",
      name: "Sentinela",
      format: "9:16 story",
      size: "720×1280",
      price: 10,
      preview: "assets/previews/03-story.jpg",
      file: "03-cerebrum-story-9x16.jpg",
      previewClass: "story",
      blurb: "Vertical para stories, reels e tela cheia no celular.",
    },
    {
      id: 4,
      sku: "CRB-WIDE-321",
      name: "Horizonte",
      format: "banner largo 3.2:1",
      size: "1280×400",
      price: 12,
      preview: "assets/previews/04-wide.jpg",
      file: "04-cerebrum-wide-banner.jpg",
      previewClass: "wide",
      blurb: "Faixa larga para cabeçalhos de site, YouTube e assinatura.",
    },
    {
      id: 5,
      sku: "CRB-CORTEX-169",
      name: "Córtex",
      format: "16:9 close-up",
      size: "1280×720",
      price: 18,
      preview: "assets/previews/05-cortex.jpg",
      file: "05-cerebrum-cortex-16x9.jpg",
      previewClass: "",
      blurb: "Close cinematográfico das dobras e das janelas âmbar.",
    },
    {
      id: 6,
      sku: "CRB-ASC-43",
      name: "Ascensão",
      format: "4:3 pôster",
      size: "1152×864",
      price: 14,
      preview: "assets/previews/06-ascent.jpg",
      file: "06-cerebrum-ascent-4x3.jpg",
      previewClass: "",
      blurb: "Enquadramento de pôster e apresentação, vista de baixo.",
    },
  ];

  const ALIASES = {
    ls: "list",
    catalog: "list",
    catálogo: "list",
    catalogo: "list",
    "?": "help",
    ajuda: "help",
    ver: "view",
    mostrar: "view",
    comprar: "buy",
    pagar: "buy",
    cls: "clear",
    limpar: "clear",
    sobre: "about",
    pedidos: "orders",
    status: "orders",
  };

  const outputEl = document.getElementById("output");
  const formEl = document.getElementById("prompt-form");
  const inputEl = document.getElementById("cmd");
  const labelEl = document.getElementById("prompt-label");
  const screenEl = document.getElementById("screen");
  const clockEl = document.getElementById("clock");

  const history = [];
  let histIndex = 0;
  let mode = "command"; // command | txhash | email
  let pendingBuy = null;
  let draft = { hash: "", email: "" };

  function cfg() {
    return window.CEREBRUM_CONFIG || {};
  }

  function walletConfigured() {
    const addr = String(cfg().WALLET_ADDRESS || "").trim();
    if (!addr) return false;
    if (/COLE_SEU_ENDERECO/i.test(addr)) return false;
    if (/PLACEHOLDER|SEU_ENDERECO|YOUR_WALLET|TODO/i.test(addr)) return false;
    return addr.length >= 20;
  }

  function money(n) {
    return Number(n).toFixed(2) + " USDT";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function scrollToBottom() {
    screenEl.scrollTop = screenEl.scrollHeight;
  }

  function print(html, cls) {
    const div = document.createElement("div");
    div.className = "line" + (cls ? " " + cls : "");
    div.innerHTML = html;
    outputEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function printText(text, cls) {
    const div = document.createElement("div");
    div.className = "line" + (cls ? " " + cls : "");
    div.textContent = text;
    outputEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function printNode(node) {
    outputEl.appendChild(node);
    scrollToBottom();
    return node;
  }

  function echoInput(raw, prompt) {
    print(
      escapeHtml(prompt || "CEREBRUM>") + " " + escapeHtml(raw),
      "in"
    );
  }

  function foldName(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function cleanArg(raw) {
    let s = String(raw || "").trim();
    let prev;
    do {
      prev = s;
      s = s.replace(/^["'“”‘’]([\s\S]*)["'“”‘’]$/, "$1").trim();
      s = s.replace(/^<([^<>]*)>$/, "$1").trim();
    } while (s !== prev);
    return s;
  }

  function commandToken(p) {
    return foldName(p.name);
  }

  function compactMoney(n) {
    const v = Number(n);
    return (Number.isInteger(v) ? String(v) : v.toFixed(2)) + " USDT";
  }

  function findProduct(raw) {
    const key = foldName(cleanArg(raw));
    if (!key) return null;
    const byName = PRODUCTS.find(function (p) {
      return foldName(p.name) === key;
    });
    if (byName) return byName;
    if (/^\d+$/.test(key)) {
      const id = Number(key);
      return PRODUCTS.find(function (p) { return p.id === id; }) || null;
    }
    return null;
  }

  function unknownBanner(name) {
    printText(
      "não encontrei \"" +
        name +
        "\". banners: " +
        PRODUCTS.map(function (p) { return p.name; }).join(", ") +
        ".",
      "err"
    );
  }

  function productSummary(p) {
    return (
      "<span class=\"psum\">" +
      "<span class=\"amber psum-name\">" + escapeHtml(p.name) + "</span>" +
      "<span class=\"psum-sep\">  —  </span>" +
      "<span class=\"psum-fmt\">" + escapeHtml(p.format) + "</span>" +
      "<span class=\"psum-sep\">  ·  </span>" +
      "<span class=\"nowrap psum-size\">" + escapeHtml(p.size) + "</span>" +
      "<span class=\"psum-sep\">  ·  </span>" +
      "<span class=\"price psum-price\">" + money(p.price) + "</span>" +
      "</span>"
    );
  }

  function setPrompt(text) {
    labelEl.textContent = text;
  }

  function syncEmpty() {
    formEl.classList.toggle("empty", inputEl.value.length === 0);
  }

  /* ---------- commands ---------- */

  function cmdHelp() {
    printText("comandos");
    const wide = print(
      "  <span class=\"cmd\">help</span>              esta lista\n" +
        "  <span class=\"cmd\">list</span>              catálogo de banners\n" +
        "  <span class=\"cmd\">view &lt;nome&gt;</span>       prévia com marca d'água  (ex: view abismo)\n" +
        "  <span class=\"cmd\">buy &lt;nome&gt;</span>        pagar com USDT           (ex: buy abismo)\n" +
        "  <span class=\"cmd\">about</span>             a marca\n" +
        "  <span class=\"cmd\">orders</span>            pedidos deste navegador\n" +
        "  <span class=\"cmd\">clear</span>             limpar a tela\n"
    );
    wide.classList.add("help-wide");

    const items = [
      ["help", "esta lista"],
      ["list", "catálogo de banners"],
      ["view &lt;nome&gt;", "prévia com marca d'água <span class=\"nowrap\">(ex: view abismo)</span>"],
      ["buy &lt;nome&gt;", "pagar com USDT <span class=\"nowrap\">(ex: buy abismo)</span>"],
      ["about", "a marca"],
      ["orders", "pedidos deste navegador"],
      ["clear", "limpar a tela"],
    ];
    const narrow = document.createElement("div");
    narrow.className = "line help-narrow";
    narrow.innerHTML = items
      .map(function (it) {
        return (
          "<div class=\"help-item\"><div class=\"cmd\">" +
          it[0] +
          "</div><div class=\"help-desc\">" +
          it[1] +
          "</div></div>"
        );
      })
      .join("");
    printNode(narrow);
    printText("também vale: ls, ver, mostrar, comprar, ajuda, limpar.", "sys");
  }

  function cmdList() {
    printText("catálogo CEREBRUM — banners oficiais");
    const table = document.createElement("table");
    table.className = "catalog catalog-wide";
    table.innerHTML =
      "<thead><tr>" +
      "<th>#</th><th>nome</th><th>formato</th><th>tamanho</th><th>preço</th>" +
      "</tr></thead>";
    const tb = document.createElement("tbody");
    PRODUCTS.forEach((p) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td class=\"idx\">" +
        p.id +
        "</td>" +
        "<td>" +
        escapeHtml(p.name) +
        " <span class=\"dim\">" +
        escapeHtml(p.sku) +
        "</span></td>" +
        "<td>" +
        escapeHtml(p.format) +
        "</td>" +
        "<td>" +
        escapeHtml(p.size) +
        "</td>" +
        "<td class=\"price\">" +
        money(p.price) +
        "</td>";
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    printNode(table);

    const narrow = document.createElement("div");
    narrow.className = "catalog-narrow";
    PRODUCTS.forEach(function (p) {
      const ratio = (String(p.format).match(/\d+(?:\.\d+)?:\d+/) || [p.format])[0];
      const card = document.createElement("div");
      card.className = "cat-card";
      card.innerHTML =
        "<div class=\"cat-title\"><span class=\"amber\">" +
        escapeHtml(p.name) +
        "</span> — <span class=\"price\">" +
        compactMoney(p.price) +
        "</span></div>" +
        "<div class=\"cat-meta dim\">" +
        escapeHtml(ratio) +
        " · " +
        escapeHtml(p.size) +
        "</div>" +
        "<div class=\"cat-hint dim\">view " +
        escapeHtml(commandToken(p)) +
        "</div>";
      narrow.appendChild(card);
    });
    printNode(narrow);

    const hint = printText(
      "use  view abismo  para ver a prévia,  buy abismo  para comprar.",
      "sys"
    );
    hint.classList.add("catalog-hint-wide");
  }

  function cmdView(arg) {
    const name = cleanArg(arg);
    if (!name) {
      printText("informe o nome. exemplo: view abismo", "err");
      return;
    }
    const p = findProduct(name);
    if (!p) {
      unknownBanner(name);
      return;
    }
    print(productSummary(p));
    printText(p.blurb, "sys");
    const wrap = document.createElement("div");
    wrap.className = "preview-wrap " + (p.previewClass || "");
    const img = document.createElement("img");
    img.src = p.preview;
    img.alt = "Prévia com marca d'água: " + p.name;
    wrap.appendChild(img);
    const cap = document.createElement("div");
    cap.className = "preview-caption";
    cap.textContent = "prévia com marca d'água — o arquivo final vai sem ela, em alta resolução";
    wrap.appendChild(cap);
    printNode(wrap);
  }

  function cmdAbout() {
    print("<div class=\"boot-title\">CEREBRUM</div>");
    print("<div class=\"boot-tag\">a mente nas profundezas</div>");
    printText(
      "CEREBRUM é a marca nascida da imagem do cérebro-torre submerso:\n" +
        "dobras de pedra, janelas âmbar, conexões neurais em ciano,\n" +
        "o submarino e a águia de pedra. Estes banners levam essa\n" +
        "identidade para a web, as redes e os cabeçalhos.\n\n" +
        "Pagamento em USDT. A prévia no terminal tem marca d'água.\n" +
        "O arquivo em alta resolução é enviado por e-mail depois que\n" +
        "o pagamento for confirmado na blockchain — entrega manual,\n" +
        "sem backend automático nesta versão estático."
    );
  }

  function loadOrders() {
    try {
      return JSON.parse(localStorage.getItem("cerebrum.orders") || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveOrder(order) {
    const all = loadOrders();
    all.push(order);
    localStorage.setItem("cerebrum.orders", JSON.stringify(all));
  }

  function cmdOrders() {
    const all = loadOrders();
    if (!all.length) {
      printText("nenhum pedido registrado neste navegador.", "sys");
      return;
    }
    printText("pedidos salvos neste navegador (" + all.length + ")");
    all.forEach((o, i) => {
      print(
        "  " +
          (i + 1) +
          ". " +
          escapeHtml(o.when) +
          "  <span class=\"amber\">" +
          escapeHtml(o.name) +
          "</span>  " +
          escapeHtml(o.amount) +
          "  " +
          escapeHtml(o.email) +
          "\n     tx  " +
          escapeHtml(o.hash)
      );
    });
  }

  function cmdClear() {
    outputEl.innerHTML = "";
  }

  function cmdBuy(arg) {
    const name = cleanArg(arg);
    if (!name) {
      printText("informe o nome. exemplo: buy abismo", "err");
      return;
    }
    const p = findProduct(name);
    if (!p) {
      unknownBanner(name);
      return;
    }

    const c = cfg();
    const network = c.NETWORK || "TRC-20";
    const asset = c.ASSET || "USDT";
    const address = String(c.WALLET_ADDRESS || "").trim();
    const ready = walletConfigured();

    print(
      "<span class=\"psum psum-order\">" +
        "<span class=\"psum-head\"><span class=\"psum-label\">pedido  </span>" +
        "<span class=\"amber psum-name\">" + escapeHtml(p.name) + "</span></span>" +
        "<span class=\"psum-sep\">  ·  </span>" +
        "<span class=\"psum-fmt\">" + escapeHtml(p.format) + "</span>" +
        "<span class=\"psum-sep psum-sku-sep\">  ·  </span>" +
        "<span class=\"psum-sku\">" + escapeHtml(p.sku) + "</span>" +
      "</span>"
    );

    const box = document.createElement("div");
    box.className = "pay-box";
    box.innerHTML =
      "<div class=\"pay-row\"><span class=\"k\">valor exato</span><span class=\"pay-amount\">" +
      money(p.price) +
      "</span></div>" +
      "<div class=\"pay-row\"><span class=\"k\">ativo</span><span class=\"v\">" +
      escapeHtml(asset) +
      "</span></div>" +
      "<div class=\"pay-row\"><span class=\"k\">rede</span><span class=\"v\">" +
      escapeHtml(network) +
      "</span></div>" +
      "<div class=\"pay-row\"><span class=\"k\">carteira</span><span class=\"v\">" +
      escapeHtml(address) +
      "</span></div>";
    printNode(box);

    if (!ready) {
      const warn = document.createElement("div");
      warn.className = "warn-box";
      warn.innerHTML =
        "A carteira ainda não foi configurada. Não envie pagamento.\n" +
        "O vendedor precisa editar <span class=\"cmd\">config.js</span> e preencher " +
        "<span class=\"cmd\">WALLET_ADDRESS</span> e <span class=\"cmd\">NETWORK</span>.";
      printNode(warn);
    }

    const qrWrap = document.createElement("div");
    qrWrap.className = "qr";
    printNode(qrWrap);
    try {
      // eslint-disable-next-line no-new
      new QRCode(qrWrap, {
        text: address || "COLE_SEU_ENDERECO_USDT_AQUI",
        width: 160,
        height: 160,
        colorDark: "#041016",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M,
      });
    } catch (err) {
      printText("não foi possível gerar o QR: " + err.message, "err");
    }
    printText("QR do endereço da carteira. envie o valor exato na rede indicada.", "sys");

    printText(
      "depois do pagamento, informe o hash da transação e o e-mail\n" +
        "para receber o arquivo em alta resolução (sem marca d'água).\n" +
        "a entrega é manual: confirmamos o tx na blockchain e enviamos o arquivo.",
      "sys"
    );

    pendingBuy = p;
    draft = { hash: "", email: "" };
    mode = "txhash";
    setPrompt("tx hash>");
    printText("cole o hash da transação e pressione Enter. (ou 'cancelar')", "sys");
  }

  function finishOrder() {
    const p = pendingBuy;
    const c = cfg();
    const order = {
      id: p.id,
      sku: p.sku,
      name: p.name,
      amount: money(p.price),
      network: c.NETWORK || "TRC-20",
      address: c.WALLET_ADDRESS || "",
      hash: draft.hash,
      email: draft.email,
      when: new Date().toISOString(),
    };
    saveOrder(order);

    printText("pedido registrado neste navegador.", "ok");
    print(
      "  banner   <span class=\"amber\">" +
        escapeHtml(p.name) +
        "</span>\n" +
        "  valor    " +
        escapeHtml(order.amount) +
        "  (" +
        escapeHtml(order.network) +
        ")\n" +
        "  e-mail   " +
        escapeHtml(order.email) +
        "\n" +
        "  tx       " +
        escapeHtml(order.hash)
    );
    printText(
      "entrega: o arquivo em alta resolução será enviado manualmente\n" +
        "por e-mail após a confirmação do pagamento na blockchain.\n" +
        "não há envio automático nesta loja estática (sem servidor).\n\n" +
        "opção simples ao publicar: ligar este formulário a um serviço\n" +
        "como Formspree, ou receber os pedidos por e-mail, conferir o\n" +
        "hash no explorador da rede e responder com o JPEG final.",
      "sys"
    );

    const mailto =
      "mailto:" +
      encodeURIComponent(order.email) +
      "?subject=" +
      encodeURIComponent("CEREBRUM — pedido " + p.name) +
      "&body=" +
      encodeURIComponent(
        "Pedido CEREBRUM\n\n" +
          "Banner: " +
          p.name +
          " (" +
          p.sku +
          ")\n" +
          "Valor: " +
          order.amount +
          "\n" +
          "Rede: " +
          order.network +
          "\n" +
          "Carteira: " +
          order.address +
          "\n" +
          "Tx hash: " +
          order.hash +
          "\n" +
          "E-mail: " +
          order.email +
          "\n"
      );
    print(
      "atalho para guardar o pedido: <a href=\"" +
        mailto +
        "\">abrir rascunho de e-mail</a>",
      "sys"
    );

    pendingBuy = null;
    draft = { hash: "", email: "" };
    mode = "command";
    setPrompt("CEREBRUM>");
  }

  function handleSpecial(raw) {
    const v = raw.trim();
    if (!v) return true;

    if (/^(cancelar|cancel|abort|sair)$/i.test(v)) {
      pendingBuy = null;
      draft = { hash: "", email: "" };
      mode = "command";
      setPrompt("CEREBRUM>");
      printText("compra cancelada.", "sys");
      return true;
    }

    if (mode === "txhash") {
      if (v.length < 8) {
        printText("hash muito curto. cole o identificador da transação, ou 'cancelar'.", "err");
        return true;
      }
      draft.hash = v;
      mode = "email";
      setPrompt("e-mail>");
      printText("agora informe o e-mail para a entrega do arquivo.", "sys");
      return true;
    }

    if (mode === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        printText("e-mail inválido. tente de novo, ou 'cancelar'.", "err");
        return true;
      }
      draft.email = v;
      finishOrder();
      return true;
    }
    return false;
  }

  function dispatch(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const parts = trimmed.split(/\s+/);
    const verb = (parts[0] || "").toLowerCase();
    const arg = parts.slice(1).join(" ");
    const cmd = ALIASES[verb] || verb;

    switch (cmd) {
      case "help":
        cmdHelp();
        break;
      case "list":
        cmdList();
        break;
      case "view":
        cmdView(arg);
        break;
      case "buy":
        cmdBuy(arg);
        break;
      case "about":
        cmdAbout();
        break;
      case "orders":
        cmdOrders();
        break;
      case "clear":
        cmdClear();
        boot(false);
        break;
      default:
        printText("comando não reconhecido: " + verb + "  —  digite help", "err");
    }
  }

  function boot(first) {
    print("<div class=\"boot-title\">CEREBRUM</div>");
    print("<div class=\"boot-tag\">a mente nas profundezas</div>");
    printText("terminal de venda  ·  banners oficiais  ·  pagamento em USDT", "sys");
    if (first) {
      printText("sessão iniciada. digite  help  para a lista de comandos.", "sys");
      if (!walletConfigured()) {
        printText(
          "aviso: WALLET_ADDRESS ainda é um placeholder em config.js.",
          "warn"
        );
      }
    }
  }

  /* ---------- events ---------- */

  formEl.addEventListener("submit", function (e) {
    e.preventDefault();
    const raw = inputEl.value;
    const prompt = labelEl.textContent;
    if (raw.trim()) {
      echoInput(raw, prompt);
      if (mode === "command") {
        history.push(raw);
        histIndex = history.length;
        dispatch(raw);
      } else {
        handleSpecial(raw);
      }
    }
    inputEl.value = "";
    syncEmpty();
    inputEl.focus();
  });

  inputEl.addEventListener("input", syncEmpty);

  inputEl.addEventListener("keydown", function (e) {
    if (mode !== "command") return;
    if (e.key === "ArrowUp") {
      if (!history.length) return;
      e.preventDefault();
      histIndex = Math.max(0, histIndex - 1);
      inputEl.value = history[histIndex] || "";
      syncEmpty();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      histIndex = Math.min(history.length, histIndex + 1);
      inputEl.value = history[histIndex] || "";
      syncEmpty();
    }
  });

  document.getElementById("crt").addEventListener("click", function (e) {
    if (e.target.closest("a, input, img, .qr")) return;
    inputEl.focus();
  });

  function tick() {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Manaus",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    clockEl.textContent = fmt.format(now) + " AMT";
  }
  tick();
  setInterval(tick, 1000);

  syncEmpty();
  boot(true);
  inputEl.focus();
})();
