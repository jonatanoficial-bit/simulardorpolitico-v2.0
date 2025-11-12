const $  = (q)=>document.querySelector(q);
const $$ = (q)=>document.querySelectorAll(q);

/* telas & fade */
const screens = {};
let fadeEl;

function show(id){
  Object.values(screens).forEach(s=>s && s.classList.remove("show"));
  if (screens[id]) screens[id].classList.add("show");
}
function fadeTo(id){
  if(!fadeEl) return show(id);
  fadeEl.classList.remove("hidden"); fadeEl.classList.add("show");
  setTimeout(()=>{ show(id); setTimeout(()=>{ fadeEl.classList.remove("show"); setTimeout(()=>fadeEl.classList.add("hidden"),280); },60); },220);
}

/* dados */
const parties=[
  {sigla:"PTM", nome:"Partido do Trabalhador Moderno", desc:"Programas sociais e trabalho.", logo:"simulador_images/party_ptm.png"},
  {sigla:"PSLB",nome:"Partido Social Liberal do Brasil",desc:"Mercado e privatizações.",logo:"simulador_images/party_pslb.png"},
  {sigla:"MDBR",nome:"Movimento Democrático Brasileiro Real",desc:"Pragmatismo e alianças.",logo:"simulador_images/party_mdbr.png"},
  {sigla:"PVG", nome:"Partido Verde Global",desc:"Sustentabilidade e inovação.",logo:"simulador_images/party_pvg.png"},
  {sigla:"PRP", nome:"Partido Republicano Popular",desc:"Costumes, segurança e ordem.",logo:"simulador_images/party_prp.png"},
];
const states=["Acre","Alagoas","Amapá","Amazonas","Bahia","Ceará","Distrito Federal","Espírito Santo","Goiás","Maranhão","Mato Grosso","Mato Grosso do Sul","Minas Gerais","Pará","Paraíba","Paraná","Pernambuco","Piauí","Rio de Janeiro","Rio Grande do Norte","Rio Grande do Sul","Rondônia","Roraima","Santa Catarina","São Paulo","Sergipe","Tocantins"];
const offices=[
  {name:"Vereador",type:"legislative",bg:"simulador_images/municipal.jpg"},
  {name:"Prefeito",type:"executive",bg:"simulador_images/cityhall.jpg"},
  {name:"Deputado Estadual",type:"legislative",bg:"simulador_images/assembly.jpg"},
  {name:"Prefeito",type:"executive",bg:"simulador_images/cityhall.jpg"},
  {name:"Governador",type:"executive",bg:"simulador_images/governor.jpg"},
  {name:"Deputado Federal",type:"legislative",bg:"simulador_images/federal.jpg"},
  {name:"Senador",type:"legislative",bg:"simulador_images/senate.jpg"},
  {name:"Presidente",type:"executive",bg:"simulador_images/president.jpg"},
];

/* estado */
const storeKey="simPoliticoDeluxe_FIX_CLICK";
let G={partyIdx:0,state:null,city:"",officeIdx:0,termTurn:1,approvals:0,popPeople:50,popMedia:50,popParty:50,feed:[]};

/* helpers */
const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
const randomBool=p=>Math.random()<p;

function addFeed(tag,text){ G.feed.unshift({tag,text}); if(G.feed.length>40) G.feed.pop(); renderFeed(); }
function renderFeed(){ const f=$("#feed"); if(!f) return; f.innerHTML=G.feed.map(i=>`<div class="feed-item"><div class="feed-tag">${i.tag}</div><div class="feed-body">${i.text}</div></div>`).join(""); }
function setMain(t,h){ $("#mainTitle").textContent=t; $("#mainText").innerHTML=h; }

/* HUD */
function updateHUD(){
  const office=offices[G.officeIdx], party=parties[G.partyIdx];
  $("#hudOffice").textContent=office.name;
  $("#hudLocation").textContent=`${G.city} - ${G.state} • Mandato ${G.termTurn}`;
  const logo=$("#partyLogo");
  if(party && party.logo){ logo.src=party.logo; logo.style.display="block"; } else logo.style.display="none";
  const pct=Math.min(100,Math.round((G.approvals/15)*100));
  $("#txtProgress").textContent=pct+"%"; $("#barProgress").style.width=pct+"%";
  $("#popPeople").textContent=clamp(G.popPeople)+"%";
  $("#popMedia").textContent =clamp(G.popMedia) +"%";
  $("#popParty").textContent =clamp(G.popParty) +"%";
  $("#screenGame").style.backgroundImage=`linear-gradient(180deg,rgba(0,0,0,.85),rgba(0,0,0,.93)),url('${office.bg}')`;
}

/* modal */
let modal,modalTitle,modalBody,modalActions;
function setupModal(){
  modal=$("#modal"); modalTitle=$("#modalTitle"); modalBody=$("#modalBody"); modalActions=$("#modalActions");
  if(modal){ if(!modal.classList.contains("hidden")) modal.classList.add("hidden"); modal.addEventListener("click",e=>{ if(e.target===modal) closeModal(); }); }
}
function openModal(title,html,actions){
  if(!modal){ alert(html.replace(/<[^>]+>/g,"")); return; }
  modalTitle.innerHTML=title||""; modalBody.innerHTML=html||""; modalActions.innerHTML="";
  (actions||[]).forEach(a=>{ const b=document.createElement("button"); b.className="btn "+(a.className||""); b.textContent=a.label; b.onclick=()=>a.onClick&&a.onClick(); modalActions.appendChild(b); });
  modal.classList.remove("hidden");
}
function closeModal(){ if(modal) modal.classList.add("hidden"); }
function toast(txt){ openModal("Informação",txt,[{label:"OK",className:"btn-gold",onClick:closeModal}]); }

/* save/load */
function saveGame(){ localStorage.setItem(storeKey,JSON.stringify(G)); toast("💾 Progresso salvo!"); }
function loadGame(){ try{ const raw=localStorage.getItem(storeKey); if(!raw) return; G=Object.assign(G,JSON.parse(raw)||{}); }catch{} }
function resetGame(){ G={partyIdx:0,state:null,city:"",officeIdx:0,termTurn:1,approvals:0,popPeople:50,popMedia:50,popParty:50,feed:[]}; saveGame(); }

/* ações */
function actVoteProjects(){
  const lst=["Reforma da frota de ônibus","Programa de segurança nos bairros","Requalificação de escolas públicas","Incentivo fiscal para pequenas empresas","Criação de parque urbano"];
  const p=lst[Math.floor(Math.random()*lst.length)];
  const total=30+Math.floor(Math.random()*40); const baseYes=0.4+Math.random()*0.3; const yes=Math.round(total*baseYes); const no=total-yes; const passa=yes>no;
  openModal("Votação em plenário",`Em pauta: <b>${p}</b>.<br><br>Placar parcial: <b>${yes}</b> SIM • <b>${no}</b> NÃO.<br><br>Como você deseja votar?`,[
    {label:"Votar SIM",className:"btn-gold",onClick:()=>{closeModal();resolveVote(true,passa,p);}},
    {label:"Votar NÃO",onClick:()=>{closeModal();resolveVote(false,passa,p);}},
  ]);
}
function resolveVote(vSim,passou,proj){
  let dP=0,dM=0,dPart=0;
  if(passou && vSim){ dP+=3; dM+=2; dPart+=2; G.approvals++; addFeed("Votação",`Você apoiou <b>${proj}</b>, aprovado em plenário.`); }
  else if(!passou && !vSim){ dP+=1; dM+=2; dPart+=1; addFeed("Votação",`Você votou contra <b>${proj}</b>, rejeitado.`); }
  else { dP-=2; dM-=1; addFeed("Votação",`Sua posição em <b>${proj}</b> dividiu o eleitorado.`); }
  G.popPeople+=dP; G.popMedia+=dM; G.popParty+=dPart; G.termTurn+=1;
  updateHUD(); setMain("Resultado",`Impactos:<br>Povo: ${(dP>=0?"+":"")+dP}%<br>Mídia: ${(dM>=0?"+":"")+dM}%<br>Partido: ${(dPart>=0?"+":"")+dPart}%`);
}
function actProposeLaw(){
  const ideias=["Wi-Fi público nas praças","Corredor exclusivo de ônibus","Hortas comunitárias","Valorização do magistério","Lei anti-desperdício de alimentos"];
  const p=ideias[Math.floor(Math.random()*ideias.length)];
  openModal("Propor novo projeto",`Você vai protocolar:<br><br><b>${p}</b><br><br>Enviar para tramitação?`,[
    {label:"Protocolar",className:"btn-gold",onClick:()=>{closeModal();const aprovado=randomBool(0.5+(G.popParty-50)/200); if(aprovado){G.approvals++;G.popPeople+=3;G.popMedia+=2;G.popParty+=2;addFeed("Projeto aprovado",`Seu projeto <b>${p}</b> virou lei.`);setMain("Projeto aprovado","A recepção foi positiva.");}else{G.popPeople-=1;G.popMedia-=2;addFeed("Projeto rejeitado",`O projeto <b>${p}</b> foi arquivado nas comissões.`);setMain("Projeto rejeitado","Críticas da imprensa à articulação.");} G.termTurn+=1; updateHUD();}},
    {label:"Cancelar",onClick:closeModal}
  ]);
}
function actCrisis(){
  const office=offices[G.officeIdx];
  const crises=(office.type==="executive")?
    [{area:"Saúde",op:["Mutirão de consultas","Construir nova UPA","Repassar recursos"],impact:[+3,+4,+2]},
     {area:"Segurança",op:["Aumentar policiamento","Iluminação pública","Guarda comunitária"],impact:[+3,+2,+2]},
     {area:"Economia",op:["Reduzir impostos","Atrair empresas","Qualificação"],impact:[+2,+3,+3]}]
    :
    [{area:"Transporte",op:["Audiência pública","Relatório técnico","Emenda a projeto"],impact:[+2,+2,+1]},
     {area:"Educação",op:["Reunião com professores","Visita a escolas","Proposta de comissão"],impact:[+2,+1,+2]}];
  const c=crises[Math.floor(Math.random()*crises.length)];
  let body=`Crise em <b>${c.area}</b>.<br><br>Escolha uma ação:<br><br>`; c.op.forEach((o,i)=>body+=`<b>${i+1}.</b> ${o}<br>`);
  openModal("Gestão de crise",body,c.op.map((o,i)=>({label:o,className:i===0?"btn-gold":"",onClick:()=>{closeModal();let d=c.impact[i]; if(randomBool(0.25)) d-=2; G.popPeople+=d; G.popMedia+=(d>0?1:-1); G.popParty+=(d>=0?1:-2); G.termTurn+=1; addFeed("Crise",`Ação em <b>${c.area}</b>: ${o}.`); setMain("Gestão de crise",`Impacto popular: ${(d>=0?"+":"")+d}%`); updateHUD(); checkImpeachment(); }})));
}
function actCampaign(){
  if(clamp(G.popPeople)<60){ toast("Popularidade com o povo precisa ser ≥ 60% para concorrer ao próximo cargo."); return; }
  const next=offices[Math.min(offices.length-1,G.officeIdx+1)];
  openModal("Campanha eleitoral",`Lançar campanha para <b>${next.name}</b>?`,[
    {label:"Lançar",className:"btn-gold",onClick:()=>{closeModal();runElection(next);}},
    {label:"Ainda não",onClick:closeModal}
  ]);
}
function runElection(next){
  const base=(clamp(G.popPeople)+clamp(G.popMedia)+clamp(G.popParty))/3;
  let pts=0; for(let i=0;i<5;i++) if(randomBool(0.45+base/200)) pts++;
  if(pts>=3){ addFeed("Eleições",`Eleito <b>${next.name}</b>!`); G.officeIdx=offices.indexOf(next); G.termTurn=1; G.approvals=0; G.popMedia+=2; setMain("Vitória nas urnas",`Novo mandato como <b>${next.name}</b>.`); }
  else{ addFeed("Eleições",`Campanha para <b>${next.name}</b> não venceu.`); G.popPeople-=5; G.popMedia-=3; setMain("Derrota eleitoral","Tente novamente."); }
  updateHUD(); saveGame();
}
function checkImpeachment(){ if(clamp(G.popPeople)<=0){ addFeed("Crise máxima","Popularidade chegou a 0%. Impeachment!"); setMain("Impeachment","Você retorna ao início para reconstruir a carreira."); resetGame(); updateHUD(); } }

/* setup */
function mountSetup(){
  const selParty=$("#selParty"), selState=$("#selState");
  if(selParty){ selParty.innerHTML=""; parties.forEach((p,i)=>{ const o=document.createElement("option"); o.value=i; o.textContent=`${p.sigla} - ${p.nome}`; selParty.appendChild(o); }); }
  if(selState){ selState.innerHTML=""; states.forEach(s=>{ const o=document.createElement("option"); o.value=s; o.textContent=s; selState.appendChild(o); }); }
}
function beginMandate(){
  renderFeed(); updateHUD();
  setMain("Início de mandato",`Você assumiu <b>${offices[G.officeIdx].name}</b> em <b>${G.city} - ${G.state}</b>, pelo <b>${parties[G.partyIdx].sigla}</b>.<br><br>Use as ações à esquerda. Cada decisão afeta Povo, Mídia e Partido.`);
  addFeed("Posse",`Novo mandato como <b>${offices[G.officeIdx].name}</b> em ${G.city}.`);
  fadeTo("game");
}

/* binds */
function bindButtons(){
  const btnStart=$("#btnStart"), btnBegin=$("#btnBegin"), btnHome=$("#btnHome");
  if(btnStart){ btnStart.style.pointerEvents="auto"; btnStart.style.position="relative"; btnStart.style.zIndex="9999"; btnStart.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();fadeTo("setup");}); }
  if(btnBegin){ btnBegin.addEventListener("click",e=>{e.preventDefault(); const city=($("#inpCity")?.value||"").trim(); const partyIdx=parseInt($("#selParty")?.value||"0",10)||0; const state=$("#selState")?.value||""; if(!city) return toast("Digite o nome da cidade."); G.city=city; G.partyIdx=partyIdx; G.state=state; saveGame(); beginMandate(); }); }
  if(btnHome){ btnHome.addEventListener("click",e=>{e.preventDefault(); fadeTo("intro");}); }
  $("#btnAction1").onclick=actVoteProjects;
  $("#btnAction2").onclick=actProposeLaw;
  $("#btnAction3").onclick=actCrisis;
  $("#btnAction4").onclick=actCampaign;
  $("#btnSave").onclick=saveGame;
}

/* init */
document.addEventListener("DOMContentLoaded",()=>{
  screens.intro=$("#screenIntro"); screens.setup=$("#screenSetup"); screens.game=$("#screenGame");
  fadeEl=$("#cineFade"); if(fadeEl){ if(!fadeEl.classList.contains("hidden")) fadeEl.classList.add("hidden"); fadeEl.classList.remove("show"); fadeEl.style.pointerEvents="none"; }
  setupModal(); mountSetup(); loadGame(); show("intro");
  const btnStart=$("#btnStart"); if(btnStart){ btnStart.style.pointerEvents="auto"; btnStart.style.position="relative"; btnStart.style.zIndex="9999"; }
  bindButtons();
});
