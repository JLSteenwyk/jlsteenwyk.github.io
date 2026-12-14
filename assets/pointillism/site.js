const toggle = document.querySelector('.toggle');
const links = document.querySelector('#links');
function setMenu(open) {
  links.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => setMenu(!links.classList.contains('open'));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.querySelector('header').addEventListener('focusout', e => {
  if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
});

// Keep real destinations for crawlers and visitors with JavaScript disabled.
for (const link of document.querySelectorAll('[data-view]')) link.setAttribute('href','#'+link.dataset.view);
const detail = document.querySelector('#detail');
const homeTitle = document.title;
const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const arrow = '<svg class="icon" aria-hidden="true"><use href="#out"/></svg>';
const link = (title,url) => `<a href="${escapeText(url)}">${escapeText(title)} ${arrow}</a>`;
const group = (title, content) => `<section class="group"><h2>${escapeText(title)}</h2><div>${content}</div></section>`;
const caption = (label, i) => `<div class="specimen"><canvas data-plate="${i}" aria-hidden="true" width="700" height="680"></canvas><span class="legend"><span class="number">Fig. 0${i+1}</span><span class="name">${label}</span></span></div>`;
const topics = [
  ['Neural network','AI and protein structure',
    'What does a language model learn when it can see a protein’s shape as well as its sequence? I look inside models to find which features respond to structure and how those features change from one layer to the next.',
    'Structure tokens sharpen'],
  ['Fungi','Fungal evolution',
    'Some yeasts have lost genes that other organisms rely on to repair DNA and divide their cells. I compare genomes across species to trace when those losses happened and how they changed the pace of evolution.',
    'Extensive loss of cell cycle'],
  ['DNA','Genome evolution',
    'In the Y1000+ project, my collaborators and I use budding yeasts to study how genomes change over hundreds of millions of years. Comparing distant relatives helps us see which parts of the genome change together.',
    'Tempo and mode of genome evolution'],
  ['Phylogeny','Reconstructing the tree of life',
    'Two genes from the same group of species can tell different evolutionary stories. I study why those trees disagree and build software to help researchers interpret the differences.',
    'Incongruence in the phylogenomics era']
];
function research() {
  return topics.map(([label,title,body,prefix],i)=>{
    const paper=archive.papers.find(p=>p.title.startsWith(prefix));
    return `<section class="topic">${caption(label,i)}<div><h2>${title}</h2><p>${body}</p>
      <div class="reading"><small>${escapeText(paper.journal)} · ${paper.year}</small>${link(paper.title,paper.href)}</div></div></section>`;
  }).join('') + group('Explore further',`<div class="inline-links">${link('Full biography','about.html#content')}${link('All publications','#publications')}${link('Software','#software')}${link('View CV','#cv')}</div>`);
}
function software() {
  return archive.software.map(item=>group(item.name,`<p>${escapeText(item.desc)}</p>
    <div class="inline-links">${item.links.map(pair=>link(...pair)).join('')}</div>`)).join('');
}
function cv() {
  return archive.cv.map(([title,items])=>group(title,items.map(([date,desc])=>
    `<div class="record"><small>${escapeText(date.replace('Since ','From ').replace('-Pres.',' onward'))}</small><p>${escapeText(desc)}</p></div>`).join(''))).join('');
}
function resources() {
  return archive.resources.map(([title,items])=>group(title,`<div class="directory">${items.map(pair=>link(...pair)).join('')}</div>`)).join('')+
    group('More resources',`<div class="directory">${link('Genomely newsletter','https://genomely.substack.com/')}${link('Full resource list, including mental health support','resources.html')}</div>`);
}
function contact() {
  return group('Email',[
    ['General inquiries','jlsteenwyk'+'@'+'gmail.com'],['Academic inquiries','jlsteenwyk'+'@'+'berkeley.edu'],['GenomelyBio','genomelybio'+'@'+'gmail.com']
  ].map(([label,email])=>`<div class="record"><small>${label}</small>${link(email,'mailto:'+email)}</div>`).join(''))+
    group('Meet',`<div class="directory">${link('Schedule a 30-minute conversation','https://calendly.com/jlsteenwyk/30-minute-meeting')}</div>`)+
    group('Elsewhere',`<div class="directory">${document.querySelector('.profiles').innerHTML}${link('Genomely newsletter','https://genomely.substack.com/')}</div>`);
}
function news() {
  const years = [...new Set(archive.news.map(n=>n.year))];
  return years.map(year=>group(year,`<div class="press">${archive.news.filter(n=>n.year===year).map(item=>
    `<article><small>${escapeText(item.date)} · ${escapeText(item.source)}</small><h3>${link(item.title,item.href)}</h3></article>`).join('')}</div>`)).join('');
}

const filters = {query:'',year:'',type:''};
function publications() {
  const years=[...new Set(archive.papers.map(p=>p.year).filter(Boolean))].sort().reverse();
  return `<div class="catalogue">
    <form id="filter" role="search">
      <label for="query">Search publications</label>
      <input type="search" id="query" name="query" placeholder="Title, topic, author or DOI">
      <select name="type" aria-label="Type of publication"><option value="">All writing</option><option>Journal articles</option><option>Preprints</option><option>Submitted</option><option>Popular science</option></select>
      <select name="year" aria-label="Publication year"><option value="">All years</option>${years.map(y=>`<option>${y}</option>`).join('')}</select>
      <div class="summary"><span role="status"></span><button type="reset">Clear filters</button></div>
    </form>
    <div id="papers"></div></div>`;
}
function paperType(p) {
  if(p.popular) return 'Popular science';
  if(!p.year) return 'Submitted';
  return ['Preprints','bioRxiv','arXiv','Research Square'].includes(p.journal)?'Preprints':'Journal articles';
}
function setupCatalogue(){
  const form=document.querySelector('#filter');
  const entries=[...archive.papers];
  const normalize = s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const index=entries.map(p=>normalize([p.title,p.authors,p.year,p.doi,p.journal,paperType(p)].join(' ')));
  const update=()=>{
    Object.assign(filters,Object.fromEntries(new FormData(form)));
    const terms=normalize(filters.query).trim().split(/\s+/);
    const results=entries.filter((p,i)=>(!filters.year || filters.year===p.year)&&
      (!filters.type || filters.type===paperType(p)) && terms.every(word=>index[i].includes(word)));
    form.querySelector('[role=status]').textContent=results.length+' '+(results.length===1?'result':'results');
    form.querySelector('button').hidden=!Object.values(filters).some(Boolean);
    const groups=new Map();
    for(const p of results){
      const group=p.popular?'Popular science':p.year||'Submitted';
      if(!groups.has(group)) groups.set(group,[]);
      groups.get(group).push(p);
    }
    document.querySelector('#papers').innerHTML=Array.from(groups,([title,items])=>
      `<section><h2>${title}</h2>${items.map(p=>`<article>
        ${p.year?`<small>${escapeText(p.journal)}${p.popular?' · '+p.year:''}${paperType(p)==='Preprints'?' · Preprint':''}</small>`:''}
        <h3>${p.href?link(p.title,p.href):escapeText(p.title)}</h3>
        <details><summary>Authors${p.doi?' and DOI':''}</summary>
          <p>${escapeText(p.authors)}</p>${p.doi?link(p.doi,'https://doi.org/'+p.doi):''}</details>
      </article>`).join('')}</section>`).join('') || '<p>No matches. Try another term or clear the filters.</p>';
  };
  for(const [key,value] of Object.entries(filters)) form.elements[key].value=value;
  form.oninput=update;
  form.onsubmit=e=>e.preventDefault();
  form.onreset=()=>requestAnimationFrame(update);
  update();
}
const pages = {
  research:['Research','I’m Jacob L. Steenwyk, an evolutionary biologist and bioinformatician. I study fungi, animals and the models we use to understand them.',research],
  software:['Software','Tools for studying genomes, comparing sequences and working with evolutionary trees.',software,3],
  publications:['Publications','Research articles, preprints, submitted manuscripts and writing for a wider audience.',publications,2],
  news:['News','Press coverage, interviews and updates from my research.',news,1],
  resources:['Resources','Tutorials, workshop materials and tools for learning bioinformatics.',resources,3],
  cv:['Curriculum vitae',link('Full CV · PDF, September 2025','images/JLSteenwyk_CV.pdf'),cv,2],
  contact:['Get in touch','For collaborations, questions about a paper or a conversation about software, here’s how to reach me.',contact,0]
};
const plateNames=['ai','fungi','dna','phylogeny'];
function route(){
  const hash=location.hash.slice(1);
  const key=['content','ResearchInterests'].includes(hash)?'research':hash;
  const inner=Object.hasOwn(pages,key);
  document.body.classList.toggle('inside',inner);
  document.querySelector('.stage').hidden=inner;
  document.querySelector('#work').hidden=inner;
  detail.hidden=!inner;
  document.querySelectorAll('header a').forEach(a=>{
    if(a.hash==='#'+key) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  const skip=document.querySelector('.skip');
  skip.textContent=inner?'Skip to content':'Skip to selected work';
  skip.onclick=inner?e=>{e.preventDefault();detail.querySelector('h1').focus()}:null;
  if(inner){
    const [title,subtitle,render,art]=pages[key];
    document.title=title+' | Jacob L. Steenwyk';
    detail.innerHTML=`<div class="heading"><div>
      <a href="#top" class="return"><svg class="icon"><use href="#arrow"/></svg> Jacob L. Steenwyk</a>
      <h1 tabindex="-1">${title}</h1><p>${subtitle}</p></div>
      ${art===undefined?'':`<canvas data-plate="${art}" width="700" height="680" aria-hidden="true"></canvas>`}
    </div>${render()}`;
    if(key==='publications')setupCatalogue();
    detail.querySelectorAll('canvas').forEach(c=>window.illustrations?.render(c,Number(c.dataset.plate)));
    detail.querySelector('h1').focus({preventScroll:true});
  }else{
    document.title=homeTitle;
    if(plateNames.includes(key))window.illustrations?.show(plateNames.indexOf(key));
  }
  if(key==='work')document.querySelector('#work').scrollIntoView();
  else window.scrollTo({top:0,behavior:'instant'});
}
document.querySelector('.back').onclick=e=>{
  e.preventDefault();
  window.scrollTo({top:0});
  document.querySelector('.brand').focus({preventScroll:true});
};
addEventListener('hashchange',route);
route();
