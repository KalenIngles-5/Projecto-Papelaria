/* Pamys Cunha · Papelaria Personalizada
   JavaScript puro, sem bibliotecas. Respeita "reduzir movimento" e funciona sem os efeitos. */
(() => {
  'use strict';

  /* ==========================================================================
     Utilidades e constantes
     ========================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, '0');

  const WA_LINK = 'https://wa.me/message/4LDL7QIZQXSKE1';

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(pointer: fine)');
  const reduced = () => mqReduce.matches;

  /* Uma única escuta de scroll, com requestAnimationFrame */
  const onScrollFns = [];
  let scrollQueued = false;
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      onScrollFns.forEach((fn) => fn());
    });
  }, { passive: true });

  const toast = (() => {
    const el = $('[data-toast]');
    let timer;
    return (msg) => {
      if (!el) return;
      el.textContent = msg;
      el.classList.add('is-visible');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('is-visible'), 3200);
    };
  })();

  /* Data de hoje no fuso local, no formato AAAA-MM-DD */
  const todayISO = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };

  const formatDate = (iso) => {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      return false;
    }
  }

  /* Copia a mensagem e mostra o link do WhatsApp. Se não der para copiar,
     mostra a mensagem num campo para a cliente copiar à mão. */
  async function sendViaWhatsApp(text, out) {
    const ok = await copyText(text);
    out.replaceChildren();

    const info = document.createElement('span');
    info.textContent = ok
      ? 'Mensagem pronta e copiada. Abra o WhatsApp e cole para enviar.'
      : 'Mensagem pronta. Abra o WhatsApp e envie o texto abaixo.';

    const link = document.createElement('a');
    link.href = WA_LINK;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Abrir WhatsApp';

    out.append(info, link);

    if (!ok) {
      const box = document.createElement('textarea');
      box.readOnly = true;
      box.value = text;
      box.rows = 6;
      out.append(box);
    }
  }

  /* Dados das categorias do carrossel de ocasiões */
  const OCCASIONS = [
    {
      kicker: 'Festas e presentes',
      title: 'Kits e presentes com o tema da festa',
      text: 'Itens para celebrar aniversários, chás e datas especiais, com o tema escolhido por você do começo ao fim.',
      list: ['Aniversários e chás', 'Datas comemorativas', 'Agradecimentos a clientes e parceiros'],
      cta: 'Pedir para esta ocasião',
      pick: 'Kit de festa'
    },
    {
      kicker: 'Convites',
      title: 'Convites com nome, data e tema',
      text: 'Convites personalizados na quantidade combinada, com a identidade visual da sua celebração.',
      list: ['Aniversários', 'Batizados', 'Formaturas'],
      cta: 'Pedir convites',
      pick: 'Convite'
    },
    {
      kicker: 'Agendas',
      title: 'Agendas e planners que acompanham a rotina',
      text: 'Agendas e planners com capa personalizada, para organizar estudos, trabalho e a vida no dia a dia.',
      list: ['Agendas anuais e mensais', 'Planners de estudo', 'Capa com nome ou inicial'],
      cta: 'Pedir uma agenda',
      pick: 'Caderno ou agenda'
    },
    {
      kicker: 'Lembranças',
      title: 'Lembrancinhas para os convidados',
      text: 'Pequenas peças com o tema da festa, prontas para entregar aos convidados, com a quantidade que você precisar.',
      list: ['Caixinhas e sacolinhas', 'Tags com nome', 'Quantidade combinada'],
      cta: 'Pedir lembrancinhas',
      pick: 'Lembrancinhas'
    },
    {
      kicker: 'Papelaria criativa',
      title: 'Itens únicos para quem gosta de detalhes',
      text: 'Cadernetas, blocos, adesivos e etiquetas criados a partir da sua ideia, sem cara de catálogo.',
      list: ['Cadernetas e blocos', 'Adesivos e etiquetas', 'Ideias sob medida'],
      cta: 'Contar minha ideia',
      pick: 'Outro'
    }
  ];

  const STEPS = [
    { title: 'Conte a ideia', text: 'Diga o tipo de peça, o tema, a quantidade e a data do evento. Quanto mais detalhes, melhor a prévia.' },
    { title: 'Receba a prévia', text: 'Enviamos uma prévia com o nome, as cores e o layout para você ver antes de qualquer produção.' },
    { title: 'Aprove e confirme', text: 'Você aprova a prévia e confirma o pedido. Só então a peça entra em produção, com o prazo combinado por escrito.' },
    { title: 'Receba o pedido', text: 'Combinamos a retirada ou a entrega. Você recebe a peça do jeito que aprovou.' }
  ];

  const PICK_LABEL = {
    caderno: 'Caderno ou agenda',
    lembranca: 'Lembrancinha',
    convite: 'Convite'
  };

  const STYLE_LABEL = {
    rosa: 'rosa',
    grafite: 'grafite',
    branco: 'branco'
  };

  /* Elementos do formulário de pedido, usados em mais de uma função */
  const orderForm = $('[data-order]');
  const productEl = $('[data-o-product]');
  const qtyEl = $('[data-o-qty]');
  const dateEl = $('[data-o-date]');
  const colorEl = $('[data-o-color]');
  const customEl = $('[data-o-custom]');
  const noteEl = $('[data-o-note]');
  const nameEl = $('[data-o-name]');
  const phoneEl = $('[data-o-phone]');
  const consentEl = $('[data-o-consent]');
  const consentErr = $('[data-consent-error]');
  const orderResult = $('[data-o-result]');

  /* ==========================================================================
     Cabeçalho e menu
     ========================================================================== */
  function initHeader() {
    const header = $('#siteHeader');
    const menuBtn = $('.menu-toggle');
    const nav = $('#primary-nav');
    let lastY = window.scrollY;

    const setMenu = (open) => {
      header.classList.toggle('menu-open', open);
      header.classList.remove('is-hidden');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };

    menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

    onScrollFns.push(() => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 20);
      if (!header.classList.contains('menu-open')) {
        if (y > lastY + 8 && y > 320) header.classList.add('is-hidden');
        else if (y < lastY - 8) header.classList.remove('is-hidden');
      }
      lastY = y;
    });
  }

  /* Barra de progresso e botão fixo no celular */
  function initScrollUI() {
    const bar = $('[data-progress]');
    const cta = $('.mobile-cta');
    const order = $('#encomendar');
    let inOrder = false;

    onScrollFns.push(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      cta.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.7 && !inOrder);
    });

    new IntersectionObserver(([entry]) => {
      inOrder = entry.isIntersecting;
      onScrollFns.forEach((fn) => fn());
    }, { threshold: 0.2 }).observe(order);
  }

  /* ==========================================================================
     Destaques: 3 slides com abas, setas, arrastar e avanço automático
     ========================================================================== */
  function initHero() {
    const hero = $('.hero');
    const stage = $('[data-slides]');
    const slides = $$('.hero-slide', stage);
    const tabs = $$('.hero-tab');
    const tabNav = $('.hero-tabs');
    const cur = $('[data-current]');
    const total = $('[data-total]');
    if (!slides.length) return;

    let index = 0;
    total.textContent = pad(slides.length);

    function go(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle('is-active', n === index));
      tabs.forEach((t, n) => {
        const on = n === index;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', String(on));
      });
      cur.textContent = pad(index + 1);
    }

    /* A barra da aba ativa anima em CSS; quando termina, passa para o próximo */
    tabNav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) go(Number(b.dataset.go));
    });
    tabNav.addEventListener('animationend', (e) => {
      if (e.animationName === 'fillBar') go(index + 1);
    });
    $('[data-prev]').addEventListener('click', () => go(index - 1));
    $('[data-next]').addEventListener('click', () => go(index + 1));

    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    });

    /* Arrastar ou deslizar no celular */
    let startX = null;
    stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    });

    /* Pausa enquanto a pessoa interage com o destaque */
    const pause = (on) => hero.classList.toggle('is-paused', on);
    hero.addEventListener('pointerenter', () => pause(true));
    hero.addEventListener('pointerleave', () => pause(false));
    hero.addEventListener('focusin', () => pause(true));
    hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) pause(false); });

    go(0);
  }

  /* ==========================================================================
     Faixa em movimento (Web Animations API)
     ========================================================================== */
  function initMarquee() {
    const track = $('[data-marquee]');
    if (!track || reduced()) return;

    track.append(...Array.from(track.children, (n) => n.cloneNode(true)));
    const anim = track.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
      { duration: 36000, iterations: Infinity }
    );

    let lastY = window.scrollY;
    let timer;
    onScrollFns.push(() => {
      const dy = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      if (dy > 2) {
        anim.playbackRate = Math.min(3, 1 + dy / 30);
        clearTimeout(timer);
        timer = setTimeout(() => { anim.playbackRate = 1; }, 220);
      }
    });
  }

  /* ==========================================================================
     Produtos: cards que viram ao tocar
     ========================================================================== */
  function initCards() {
    $$('.pcard').forEach((card) => {
      const toggles = $$('.pcard-toggle', card);
      toggles.forEach((btn) => {
        btn.addEventListener('click', () => {
          const open = !card.classList.contains('is-flipped');
          card.classList.toggle('is-flipped', open);
          toggles.forEach((t) => t.setAttribute('aria-expanded', String(open)));
        });
      });
    });
  }

  /* ==========================================================================
     Personalize: prévia ao vivo e pedido pelo WhatsApp
     ========================================================================== */
  function initCustomizer() {
    const preview = $('[data-preview]');
    const text = $('[data-preview-text]');
    const input = $('[data-custom-text]');
    const form = $('[data-custom-form]');
    const result = $('[data-custom-result]');
    const err = $('.custom-form .error');
    if (!preview) return;

    const state = { type: 'caderno', style: 'rosa' };

    const render = () => {
      preview.dataset.shape = state.type;
      preview.dataset.style = state.style;
      const value = input.value.trim();
      text.textContent = value || 'Seu nome aqui';
    };

    const pickGroup = (attr, key) => {
      $$(`[data-opt-${attr}]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          state[key] = btn.dataset[`opt${attr[0].toUpperCase()}${attr.slice(1)}`];
          $$(`[data-opt-${attr}]`).forEach((b) => {
            const on = b === btn;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
          });
          render();
        });
      });
    };

    pickGroup('type', 'type');
    pickGroup('style', 'style');

    input.addEventListener('input', () => {
      err.textContent = '';
      render();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) {
        err.textContent = 'Digite o nome ou a frase que você quer personalizar.';
        input.focus();
        return;
      }
      const message = [
        'Olá! Quero um pedido personalizado na Pamys Cunha.',
        `Peça: ${PICK_LABEL[state.type]}`,
        `Estilo: ${STYLE_LABEL[state.style]}`,
        `Nome ou frase: "${value}"`,
        'Pode me enviar uma prévia para aprovar?'
      ].join('\n');
      sendViaWhatsApp(message, result);
    });

    render();
  }

  /* ==========================================================================
     Ocasiões: categorias que avançam sozinhas, com pausa ao passar o mouse
     ========================================================================== */
  function initOccasions() {
    const section = $('.occasions');
    const tabs = $$('[data-occ]');
    const panel = $('[data-occ-panel]');
    if (!tabs.length || !panel) return;

    const set = (sel, value) => {
      const n = $(sel, panel);
      if (n) n.textContent = value;
    };

    let index = 0;

    function show(i) {
      index = (i + OCCASIONS.length) % OCCASIONS.length;
      const o = OCCASIONS[index];

      set('[data-occ-kicker]', o.kicker);
      set('[data-occ-title]', o.title);
      set('[data-occ-text]', o.text);
      set('[data-occ-cta]', o.cta);

      const cta = $('[data-occ-cta]', panel);
      if (cta) cta.dataset.pick = o.pick;

      const list = $('[data-occ-list]', panel);
      if (list) {
        list.replaceChildren(...o.list.map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        }));
      }

      tabs.forEach((t, n) => {
        const on = n === index;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', String(on));
      });

      panel.classList.remove('is-changing');
      void panel.offsetWidth;
      panel.classList.add('is-changing');
    }

    tabs.forEach((t, n) => t.addEventListener('click', () => show(n)));

    /* A barra da categoria ativa termina e passa para a próxima */
    $('[data-occ-tabs]').addEventListener('animationend', (e) => {
      if (e.animationName === 'fillBar') show(index + 1);
    });

    if (section) {
      section.addEventListener('pointerenter', () => section.classList.add('is-paused'));
      section.addEventListener('pointerleave', () => section.classList.remove('is-paused'));
      section.addEventListener('focusin', () => section.classList.add('is-paused'));
      section.addEventListener('focusout', (e) => { if (!section.contains(e.relatedTarget)) section.classList.remove('is-paused'); });
    }

    if (reduced()) {
      /* Sem movimento automático: só troca quando a pessoa escolhe */
      show(0);
      return;
    }

    show(0);
  }

  /* ==========================================================================
     Como encomendar: passos clicáveis
     ========================================================================== */
  function initSteps() {
    const list = $('[data-steps-list]');
    const detail = $('[data-step-detail]');
    if (!list || !detail) return;

    const title = $('[data-step-title]', detail);
    const text = $('[data-step-text]', detail);
    const buttons = $$('[data-step]', list);

    const show = (i) => {
      const s = STEPS[i];
      if (!s) return;
      buttons.forEach((b, n) => {
        const on = n === i;
        b.setAttribute('aria-pressed', String(on));
        b.closest('.step').classList.toggle('is-active', on);
      });
      title.textContent = s.title;
      text.textContent = s.text;
      detail.classList.remove('is-changing');
      void detail.offsetWidth;
      detail.classList.add('is-changing');
    };

    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-step]');
      if (b) show(Number(b.dataset.step));
    });
  }

  /* ==========================================================================
     Pedido: resumo ao vivo, validação e mensagem para o WhatsApp
     ========================================================================== */
  function setErr(el, msg) {
    const wrap = el.closest('.field');
    if (!wrap) return;
    wrap.classList.toggle('has-error', Boolean(msg));
    const small = wrap.querySelector('.error');
    if (small) small.textContent = msg || '';
  }

  function maskPhone() {
    const d = phoneEl.value.replace(/\D/g, '').slice(0, 11);
    let v = d.slice(0, 2);
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2, 7)}`;
    if (d.length > 7) v += `-${d.slice(7)}`;
    phoneEl.value = v;
  }

  function updateSummary() {
    const set = (sel, value) => {
      const n = $(sel);
      if (n) n.textContent = value;
    };
    set('[data-s-product]', productEl.value || 'Ainda não escolhido');
    set('[data-s-qty]', qtyEl.value ? qtyEl.value : 'Não informada');
    set('[data-s-date]', dateEl.value ? formatDate(dateEl.value) : 'Não informada');
    set('[data-s-color]', colorEl.value || 'A combinar');
  }

  /* Preenche o pedido a partir de um clique (card de produto ou ocasião) */
  function setProduct(product) {
    if (!product) return;
    const has = Array.from(productEl.options).some((o) => o.value === product);
    productEl.value = has ? product : 'Outro';
    updateSummary();
  }

  function onOrderSubmit(e) {
    e.preventDefault();

    const qty = Number(qtyEl.value);
    const digits = phoneEl.value.replace(/\D/g, '');
    const name = nameEl.value.trim();
    const errs = {};

    if (!productEl.value) errs.produto = 'Escolha um produto.';
    if (!Number.isInteger(qty) || qty < 1) errs.quantidade = 'Informe uma quantidade de pelo menos 1.';
    if (dateEl.value && dateEl.value < todayISO()) errs.data = 'Escolha uma data a partir de hoje.';
    if (name.length < 5 || name.split(/\s+/).length < 2) errs.nome = 'Informe seu nome completo.';
    if (digits.length < 10) errs.whatsapp = 'Informe o WhatsApp com DDD.';

    const fields = {
      produto: productEl,
      quantidade: qtyEl,
      data: dateEl,
      nome: nameEl,
      whatsapp: phoneEl
    };
    Object.entries(fields).forEach(([k, el]) => setErr(el, errs[k] || ''));

    const consentOk = consentEl.checked;
    consentErr.textContent = consentOk ? '' : 'Confirme a autorização para continuar.';

    const firstBad = Object.keys(fields).find((k) => errs[k]);
    if (firstBad || !consentOk) {
      orderResult.replaceChildren();
      (firstBad ? fields[firstBad] : consentEl).focus();
      return;
    }

    const custom = customEl.value.trim();
    const note = noteEl.value.trim();
    const message = [
      'Olá! Quero fazer um pedido na Pamys Cunha.',
      `Produto: ${productEl.value}`,
      `Quantidade: ${qty}`,
      `Data do evento: ${dateEl.value ? formatDate(dateEl.value) : 'não informada'}`,
      `Cor ou estilo: ${colorEl.value || 'a combinar'}`,
      `Nome ou frase: ${custom || 'a combinar'}`,
      `Observações: ${note || 'nenhuma'}`,
      `Nome: ${name}`,
      `WhatsApp: ${phoneEl.value}`
    ].join('\n');

    sendViaWhatsApp(message, orderResult);
    toast('Pedido pronto. Envie pelo WhatsApp para confirmar.');
  }

  function initOrder() {
    if (!orderForm) return;

    dateEl.min = todayISO();
    updateSummary();

    [productEl, colorEl, dateEl].forEach((el) => el.addEventListener('change', updateSummary));
    qtyEl.addEventListener('input', updateSummary);

    [productEl, qtyEl, dateEl, nameEl, phoneEl].forEach((el) => {
      el.addEventListener('input', () => setErr(el, ''));
      el.addEventListener('change', () => setErr(el, ''));
    });
    consentEl.addEventListener('change', () => { consentErr.textContent = ''; });

    phoneEl.addEventListener('input', maskPhone);
    orderForm.addEventListener('submit', onOrderSubmit);
  }

  /* Cliques que levam ao pedido já com o produto escolhido */
  function initLinks() {
    document.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick]');
      if (pick) {
        setProduct(pick.dataset.pick);
      }
    });
  }

  /* ==========================================================================
     Perguntas: busca por palavras e acordeão que abre um item por vez
     ========================================================================== */
  function initFaq() {
    const form = $('[data-faq-search]');
    const input = $('[data-faq-input]');
    const out = $('[data-faq-answer]');
    const items = $$('[data-faq] details');
    if (!form) return;

    const STOP = new Set(['de', 'da', 'do', 'em', 'um', 'uma', 'que', 'com', 'pra', 'para', 'os', 'as', 'no', 'na', 'eu', 'me', 'se', 'e', 'o', 'a', 'ha', 'sao', 'meu', 'minha', 'posso', 'vocês', 'voces']);
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !STOP.has(w));
    const itemTokens = items.map((d) => tokens(`${d.dataset.kw || ''} ${$('summary', d).textContent}`));

    const clearHighlight = () => items.forEach((d) => d.classList.remove('is-highlight'));
    const say = (msg, miss) => {
      out.textContent = msg;
      out.classList.toggle('is-miss', miss);
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = tokens(input.value);
      clearHighlight();

      if (!q.length) {
        say('Escreva uma palavra ou uma pergunta curta.', true);
        return;
      }

      let best = -1;
      let bestScore = 0;
      itemTokens.forEach((t, i) => {
        const s = q.filter((w) => t.some((x) => x === w || (w.length >= 4 && x.startsWith(w)) || (x.length >= 4 && w.startsWith(x)))).length;
        if (s > bestScore) {
          bestScore = s;
          best = i;
        }
      });

      if (best < 0) {
        say('Não encontramos essa resposta. Pergunte pelo WhatsApp e respondemos.', true);
        return;
      }

      items.forEach((d, i) => { d.open = i === best; });
      const d = items[best];
      d.classList.add('is-highlight');
      say(`Resposta encontrada: “${$('summary', d).textContent}”`, false);
      d.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    });

    input.addEventListener('input', () => {
      if (!input.value.trim()) {
        clearHighlight();
        say('', false);
      }
    });

    items.forEach((d) => d.addEventListener('toggle', () => {
      if (!d.open) return;
      items.forEach((o) => { if (o !== d) o.open = false; });
    }));
  }

  /* ==========================================================================
     Revelar ao deslizar e navegação ativa
     ========================================================================== */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduced()) {
      items.forEach((i) => i.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-visible');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((i) => io.observe(i));
  }

  function initSectionNav() {
    const links = $$('.primary-nav > a:not(.nav-cta)');
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const a = byId.get(en.target.id);
        if (!a || !en.isIntersecting) return;
        links.forEach((l) => l.classList.remove('is-active'));
        a.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((_, id) => {
      const s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }

  /* ==========================================================================
     Efeitos de ponteiro (só com mouse ou caneta, e sem reduzir movimento)
     ========================================================================== */
  function initPointer() {
    if (!mqFine.matches || reduced()) return;

    document.body.classList.add('cursor-on');
    const cur = $('[data-cursor]');
    let x = 0;
    let y = 0;
    let raf = false;

    window.addEventListener('pointermove', (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) {
        raf = true;
        requestAnimationFrame(() => {
          cur.style.transform = `translate(${x}px, ${y}px)`;
          raf = false;
        });
      }
      const over = e.target.closest('a, button, .pcard, .info-card, .occ-tab, .opt-btn');
      cur.classList.toggle('is-hover', Boolean(over));
    }, { passive: true });

    /* Botões que acompanham o ponteiro */
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        el.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });

    /* Cartões que inclinam levemente */
    $$('.info-card, .values li').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', `${(px * 6).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${(-py * 6).toFixed(2)}deg`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ==========================================================================
     Arranque
     ========================================================================== */
  document.documentElement.classList.add('js');

  initHeader();
  initScrollUI();
  initHero();
  initMarquee();
  initCards();
  initCustomizer();
  initOccasions();
  initSteps();
  initOrder();
  initLinks();
  initFaq();
  initReveal();
  initSectionNav();
  initPointer();

  onScrollFns.forEach((fn) => fn());
})();