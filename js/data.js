/* Dados de demonstração, no formato que o editor salva. Avatar = {model,hair,color,look},
   igual ao do jogo; emblemas usam os ids do jogo. No jogo real, troque pela sua API. */
const W = (kind, x, y) => ({ type: 'widget', kind, x, y });
const S = (type, kind, x, y) => ({ type, kind, x, y });
const L = (word, x, y) => [...word].map((c, i) => ({ type: 'letter', kind: c, x: x + i * 48, y }));

const HOMES = {
  eu: {
    name: 'Cubinho', motto: 'Colecionando cubos desde 2026', online: true, bg: 'grid', votes: [5, 5, 4, 5],
    avatar: { model: 'male', hair: 'curtains', color: 8371115, look: { top: 'hoodie', topColor: 16, legs: 'jeans', feet: 'sneakers', hat: 'none', hairColor: 2, bag: 'crossbody' } },
    badges: ['welcome', 'beta', 'world', 'star', 'arena-first', 'arena-ten'], friends: ['Pipoca', 'Maré', 'DJ Bit'],
    rooms: [['Praça do Cubo', 12, 25], ['Sala da galera', 23, 25], ['Quarto 01', 0, 10]],
    guestbook: [{ by: 'Pipoca', at: '21/12', text: 'Passando pra deixar um oi! Adorei a home' }, { by: 'DJ Bit', at: '20/12', text: 'Hoje tem festa no meu quarto, cola lá' }],
    items: [W('perfil', 24, 24), W('quartos', 24, 312), W('amigos', 24, 588), W('recados', 408, 348), W('emblemas', 584, 24), W('nota', 408, 860), ...L('OI!', 420, 24),
      { type: 'note', text: 'Bem-vindo à minha home! Assina o livro.', x: 400, y: 130 }, S('avatar', 'eu', 760, 850), S('icon', 'heart', 846, 720), S('icon', 'coin', 846, 780)],
  },
  'Pipoca': {
    name: 'Pipoca', motto: 'Doce ou salgada?', online: true, bg: 'wall-cream', votes: [5, 4, 5],
    avatar: { model: 'female', hair: 'frenchbob', color: 15248226, look: { top: 'overalls', feet: 'hightops', hairColor: 13, hat: 'flowers', glasses: 'round' } },
    badges: ['beta', 'welcome', 'star'], friends: ['Cubinho', 'Maré'], rooms: [['Quartinho da Pipoca', 3, 10]], guestbook: [{ by: 'Maré', at: '19/12', text: 'Sua home tá linda!' }],
    items: [W('perfil', 24, 24), W('quartos', 540, 24), W('recados', 24, 320), W('amigos', 540, 200), W('nota', 540, 460), { type: 'note', text: 'Procuro sofá rosa. Troco por dois cactos.', x: 480, y: 676 }, S('avatar', 'eu', 570, 760)],
  },
  'Maré': {
    name: 'Maré', motto: 'Vida é praia', online: false, bg: 'sky', votes: [4, 5],
    avatar: { model: 'female', hair: 'braids', color: 9415634, look: { skinTone: 6, top: 'camisole', topColor: 9, legs: 'denimshorts', feet: 'strappy', hairColor: 0, hat: 'straw', earrings: 'hoops' } },
    badges: ['world', 'welcome'], friends: ['Cubinho', 'Pipoca', 'DJ Bit'], rooms: [['Beira-mar', 0, 25], ['Casa da Maré', 2, 10]], guestbook: [],
    items: [...L('MARÉ', 40, 30), W('perfil', 540, 40), W('quartos', 40, 140), W('recados', 40, 380), W('amigos', 540, 320)],
  },
  'DJ Bit': {
    name: 'DJ Bit', motto: 'Aumenta o som!', online: true, bg: 'floor-carpet-navy', votes: [5, 5, 5, 3],
    avatar: { model: 'male', hair: 'afro', color: 16777215, look: { skinTone: 7, top: 'denimjacket', legs: 'cargo', legsColor: 2, feet: 'hightops', feetColor: 20, hairColor: 6, glasses: 'shades', neck: 'chain' } },
    badges: ['vip', 'beta', 'arena-ten', 'arena-survivor'], friends: ['Cubinho', 'Maré'], rooms: [['Boate 8 bits', 25, 25], ['Sala do trono', 1, 10]], guestbook: [{ by: 'Cubinho', at: '18/12', text: 'Melhor festa do hotel' }],
    items: [W('perfil', 24, 24), W('emblemas', 584, 24), W('quartos', 24, 320), W('recados', 480, 376), W('amigos', 24, 540), W('nota', 480, 700), S('avatar', 'eu', 440, 90), S('icon', 'dance', 420, 40)],
  },
};

const NEWS = [
  { at: '22/12/2026', icon: 'dance', title: 'Festa de fim de ano no lobby', lead: 'O DJ Bit assume as pick-ups toda noite até o Ano-Novo. Chegue cedo para garantir seu lugar na pista!', body: ['O lobby virou pista de dança: até 31/12 o DJ Bit toca todas as noites, a partir das 20h, na Boate 8 bits.', 'Digite :dance no chat para entrar no ritmo. Cada novo :dance troca o estilo: padrão, Disco, Festa e Passinho.', 'Quem aparecer em três festas leva um emblema exclusivo de fim de ano.'] },
  { at: '18/12/2026', icon: 'coin', title: 'Missões diárias chegaram', lead: 'Todo dia você recebe uma missão de cada categoria. Complete e ganhe moedas.', body: ['As missões diárias renovam à meia-noite e trazem uma tarefa de cada categoria: social, exploração e minigames.', 'As moedas ganhas podem ser usadas no catálogo para comprar mobílias e roupas novas.'] },
  { at: '12/12/2026', icon: 'swap', title: 'Trocas de mobília liberadas', lead: 'Toque no avatar de outro jogador e escolha Negociar para trocar mobílias com segurança.', body: ['A janela de negociação mostra os itens dos dois lados. A troca só acontece quando os dois confirmam.', 'Nunca aceite propostas fora do jogo: a equipe nunca pede seu login ou sua senha.'] },
  { at: '05/12/2026', icon: 'home', title: 'Homes ganharam fundos novos', lead: 'Quadriculado clássico, céu do jogo e todos os pisos do hotel agora podem virar fundo da sua home.', body: ['Abra a sua home, clique em Editar e escolha a aba Fundos no inventário.', 'Combine o fundo com janelas, emblemas e bilhetes para deixar sua página com a sua cara.'] },
  { at: '28/11/2026', icon: 'ticket', title: 'Beta aberto para todo mundo', lead: 'O Project Cube saiu do beta fechado. Chame os amigos e venha montar seu quarto!', body: ['Agora qualquer pessoa pode criar uma conta e entrar no hotel direto pelo navegador.', 'Encontrou algum problema? Conte para a equipe pela aba Ajuda.'] },
];
