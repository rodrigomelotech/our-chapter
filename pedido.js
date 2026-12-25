const sim = document.getElementById('sim');
const nao = document.getElementById('nao');
const titulo = document.querySelector('#pergunta h1');
let ultimaFuga = 0;

nao.tabIndex = -1;

function encosta(x, y, l, a, el) {
  const r = el.getBoundingClientRect();
  return x < r.right + 20 && x + l > r.left - 20 && y < r.bottom + 20 && y + a > r.top - 20;
}

function fugir(px, py) {
  const l = nao.offsetWidth, a = nao.offsetHeight;
  const livres = [], longe = [];
  for (let i = 0; i < 300; i++) {
    const x = 16 + Math.random() * (document.documentElement.clientWidth - l - 32);
    const y = 16 + Math.random() * (window.innerHeight - a - 32);
    if (encosta(x, y, l, a, titulo) || encosta(x, y, l, a, sim)) continue;
    livres.push([x, y]);
    if (Math.hypot(x + l / 2 - px, y + a / 2 - py) > 250) longe.push([x, y]);
  }
  const opcoes = longe.length ? longe : livres;
  if (!opcoes.length) return;
  const [x, y] = opcoes[Math.floor(Math.random() * opcoes.length)];
  nao.style.translate = `${x - nao.offsetLeft + scrollX}px ${y - nao.offsetTop + scrollY}px`;
}

function vigiar(e) {
  const r = nao.getBoundingClientRect();
  const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
  const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
  if (Math.hypot(dx, dy) < 80 && Date.now() - ultimaFuga > 180) {
    ultimaFuga = Date.now();
    fugir(e.clientX, e.clientY);
  }
}

document.addEventListener('pointermove', vigiar);
document.addEventListener('pointerdown', vigiar);
nao.addEventListener('click', e => { e.preventDefault(); fugir(e.clientX, e.clientY); });
addEventListener('resize', () => nao.style.translate = '');

sim.addEventListener('click', () => {
  document.getElementById('pergunta').hidden = true;
  document.getElementById('resposta').hidden = false;
});
