// Une fausse partie qui se tient : Léa, « portent un chapeau » ; Tom, « ont des pouvoirs ».
const PARTIE = {
  lea: ['+Zorro', '-Pikachu', '+Indiana Jones', '+Mario', '-Shrek', '-Hermione Granger', '+Lucky Luke', '-Batman', '+Gandalf', '-Dark Vador', '+Le Chapelier fou', '-Obélix', '-Bob l’éponge', '+Mary Poppins', '-Astérix'],
  tom: ['-Sherlock Holmes', '+Harry Potter', '-Tintin', '+Elsa', '+Matilda', '-Lara Croft', '-Obi-Wan', '+Spider-Man', '-Homer Simpson', '+Merlin', '-Le capitaine Haddock', '-James Bond', '+Maléfique', '+Hulk', '-Fifi Brindacier'],
};
PARTIE.tom[6] = '-Nemo';
const N = Number(new URLSearchParams(location.search).get('n') ?? 7);
const tri = (camp, signe) => PARTIE[camp].slice(0, N).filter((x) => x[0] === signe).map((x) => x.slice(1));
const angles = [-1.1, 0.7, -0.4, 1.2, -0.8, 0.5, 1, -1.3, 0.3];

function coller(el) {
  const [camp, signe] = el.dataset.tas.split(' ');
  const noms = tri(camp, signe);
  const fou = Number(el.dataset.fou ?? 1);
  if (el.dataset.rond) {
    // Les rangées suivent la courbe du cerceau : [centre x, centre y, rayon], dans la boîte.
    const [cx, cy, r] = el.dataset.rond.split(' ').map(Number);
    const l = el.clientWidth, h = el.clientHeight;
    for (const cote of ['left', 'right']) {
      const pts = [];
      for (let y = 0; y <= h; y += 6) {
        const d = Math.max(0, r * r - (y - cy) ** 2) ** 0.5;
        const x = cote === 'left' ? Math.max(0, cx - d) : l / 2 - Math.max(0, l - cx - d);
        pts.push(`${x}px ${y}px`);
      }
      const b = document.createElement('i');
      b.className = 'bord';
      const mur = cote === 'left' ? 0 : l / 2;
      b.style.cssText = `float:${cote};width:${l / 2}px;height:${h}px;shape-outside:polygon(${mur}px 0,${pts.join(',')},${mur}px ${h}px)`;
      el.append(b);
    }
  }
  noms.forEach((n, i) => {
    const r = document.createElement('span');
    r.className = `ruban ${signe === '+' ? 'dedans' : 'dehors'}`;
    r.style.setProperty('--r', `${angles[(i * 2 + noms.length) % 9] * fou}deg`);
    r.append(Object.assign(document.createElement('span'), { textContent: n }));
    el.append(r, ' ');
  });
  // La plus grande taille qui tient : 2 étiquettes sont énormes, 15 restent lisibles.
  let t = Number(el.dataset.max ?? 34);
  const min = Number(el.dataset.min ?? 16);
  const tient = () => {
    const z = [...el.querySelectorAll('.ruban')];
    if (!z.length) return true;
    const bas = Math.max(...z.map((e) => e.offsetTop + e.offsetHeight));
    const large = Math.max(...z.map((e) => e.offsetLeft + e.offsetWidth));
    const cote = Math.min(...z.map((e) => e.offsetLeft));
    return bas <= el.clientHeight && large <= el.clientWidth && cote >= 0;
  };
  const taille = () => {
    let t = Number(el.dataset.max ?? 34);
    do el.style.setProperty('--t', `${t}px`);
    while (!tient() && (t -= 0.5) >= min);
    return t;
  };
  const seul = taille();
  // Une par ligne tant que c'est lisible ; sinon on les range côte à côte, en plus grand.
  if (el.classList.contains('pile')) {
    el.classList.replace('pile', 'rangs');
    if (taille() < seul + 3) {
      el.classList.replace('rangs', 'pile');
      el.style.setProperty('--t', `${seul}px`);
    }
  }
}
window.pret = document.fonts.ready.then(async () => {
  await Promise.all([...document.fonts].map((f) => f.load()));
  document.querySelectorAll('[data-tas]').forEach(coller);
  document.querySelectorAll('[data-n]').forEach((e) => { const [c, s] = e.dataset.n.split(' '); e.textContent = tri(c, s).length; });
  document.querySelectorAll('[data-des]').forEach((e) => { if (N < Number(e.dataset.des)) e.remove(); });
  document.querySelectorAll('[data-tour]').forEach((e) => { e.textContent = N + 1; });
});
