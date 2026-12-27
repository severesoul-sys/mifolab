(function(){
  'use strict';
  const C=window.MifoCore,Y=window.MifoYaga,catalog=window.MifoCatalog,S=window.MifoSearch,arena=window.MifoArena;
  if(!C||!Y||!catalog||!arena)return;
  const $=selector=>document.querySelector(selector),esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const fmt=value=>new Intl.NumberFormat('ru-RU').format(value),pct=value=>(value*100).toFixed(1).replace('.',',')+'%';
  const species=catalog.species.filter(row=>!(catalog.excluded||[]).includes(row.id)&&!(catalog.retired||[]).includes(row.id));
  const byId=new Map(catalog.species.map(row=>[row.id,row]));
  const defaults=['indrik','rarog','bayun'];
  let state={player:defaults.map(id=>C.defaultConfig(id)),level:40,iv:15,count:100,allowDuplicates:false,seed:'yaga-lab'};
  try{const saved=JSON.parse(localStorage.getItem('mifo-lab.yaga.v1')||'null');if(saved&&Array.isArray(saved.player)&&saved.player.length===3){saved.player.forEach(config=>C.fighter(config,catalog));state={...state,...saved,player:saved.player};}}catch{}
  const save=()=>{try{localStorage.setItem('mifo-lab.yaga.v1',JSON.stringify(state));}catch{}};
  function configFor(index){const config=state.player[index];return config&&byId.has(config.speciesId)?config:C.defaultConfig(defaults[index]);}
  function renderPickers(){
    const root=$('#yaga-team-pickers');if(!root)return;
    root.innerHTML=state.player.map((config,index)=>{
      const current=configFor(index);
      const options=species.map(row=>`<option value="${row.id}" ${row.id===current.speciesId?'selected':''}>${esc(row.name)} · ${C.RARITIES[row.rarity]}</option>`).join('');
      return `<div class="yaga-slot"><label><span>Ваш дух ${index+1}</span><select data-yaga-species="${index}" data-side="yaga-${index}" aria-label="Ваш дух ${index+1}">${options}</select></label><div class="yaga-slot-fields"><label>Уровень<input type="number" min="1" max="40" data-yaga-level="${index}" value="${current.level}"></label><label>IV<input type="number" min="0" max="15" data-yaga-iv="${index}" value="${current.iv?.zhivitsa??15}"></label><span class="yaga-slot-power">Мощь ${fmt(C.fighter(current,catalog).power)}</span></div></div>`;
    }).join('');
    root.querySelectorAll('select[data-yaga-species]').forEach(select=>window.MifoSpeciesPicker(select));
  }
  function renderOptions(){
    const level=$('#yaga-level'),iv=$('#yaga-iv'),count=$('#yaga-count'),duplicates=$('#yaga-duplicates'),seed=$('#yaga-seed');
    if(level)level.value=state.level;if(iv)iv.value=state.iv;if(count)count.value=String(state.count);if(duplicates)duplicates.checked=state.allowDuplicates;if(seed)seed.value=state.seed;
  }
  function updateConfig(index,changes){
    const config={...configFor(index),...changes,iv:{...configFor(index).iv}};
    if(changes.iv)config.iv={...configFor(index).iv,...changes.iv};
    C.fighter(config,catalog);state.player[index]=config;save();
    const target=document.querySelector(`.yaga-slot:nth-child(${index+1}) .yaga-slot-power`);if(target)target.textContent='Мощь '+fmt(C.fighter(config,catalog).power);
  }
  function readSettings(){
    state.level=Math.max(1,Math.min(40,Number($('#yaga-level').value)||40));
    state.iv=Math.max(0,Math.min(15,Number($('#yaga-iv').value)||0));
    state.count=Math.max(1,Math.min(1000,Number($('#yaga-count').value)||100));
    state.allowDuplicates=$('#yaga-duplicates').checked;state.seed=String($('#yaga-seed').value||'yaga-lab').slice(0,80)||'yaga-lab';save();
  }
  function validatePlayer(){
    state.player.forEach((config,index)=>{if(!config||!byId.has(config.speciesId))throw Error(`Выберите духа для места ${index+1}`);C.fighter(config,catalog);});
    return state.player.map(config=>JSON.parse(JSON.stringify(config)));
  }
  function teamNames(team){return team.map(config=>{const row=byId.get(config.speciesId);return row?row.name:'Неизвестный дух';});}
  function renderResult(html,error=false){const target=$('#yaga-result');target.classList.toggle('error',error);target.innerHTML=html;target.hidden=false;}
  function renderOne(){
    try{readSettings();const player=validatePlayer(),out=Y.fight(player,catalog,{seed:state.seed,level:state.level,iv:state.iv,allowDuplicates:state.allowDuplicates});
      const playerNames=teamNames(player),enemyNames=teamNames(out.enemies),winner=out.result.winner;
      renderResult(`<div class="eyebrow">ОДИН СЛУЧАЙНЫЙ СОСТАВ ЯГИ</div><h2>${winner===0?'Победа вашей команды':winner===1?'Победа команды Яги':'Бой без исхода'}</h2><div class="yaga-fight-columns"><div><strong>Ваши духи</strong><ol>${playerNames.map(name=>`<li>${esc(name)}</li>`).join('')}</ol></div><div><strong>Случайные духи Яги</strong><ol>${enemyNames.map(name=>`<li>${esc(name)}</li>`).join('')}</ol></div></div><p class="small-note">Время боя: ${(out.result.time/1000).toFixed(1)} с · уровень Яги ${state.level} · IV ${state.iv}. Это оценка по модели Mifo Lab.</p>`);
    }catch(error){renderResult(`<p>${esc(error.message)}</p>`,true);}
  }
  async function renderSeries(){
    const button=$('#yaga-series');if(button)button.disabled=true;
    try{readSettings();const player=validatePlayer();await new Promise(resolve=>setTimeout(resolve,20));const out=Y.series(player,catalog,{seed:state.seed,level:state.level,iv:state.iv,allowDuplicates:state.allowDuplicates,count:state.count});
      const top=out.encounters.slice(0,5).map(row=>`<li><span>${row.team.map(config=>esc(byId.get(config.speciesId)?.name||'Неизвестный дух')).join(' · ')}</span><small>${row.count} раз</small></li>`).join('');
      renderResult(`<div class="eyebrow">${fmt(out.count)} СЛУЧАЙНЫХ БОЁВ 3 НА 3</div><h2>Команда Яги побеждена в ${pct(out.winRate)} боёв</h2><div class="series-bars yaga-bars"><span class="left" style="width:${out.wins/out.count*100}%">${out.wins||''}</span><span class="right" style="width:${out.losses/out.count*100}%">${out.losses||''}</span><span class="draw" style="width:${out.draws/out.count*100}%">${out.draws||''}</span></div><div class="legend"><span><i></i>Ваши победы: ${out.wins}</span><span><i class="enemy"></i>Победы Яги: ${out.losses}</span><span>Без исхода: ${out.draws}</span></div><p class="small-note">Средняя длительность ${(out.averageSeconds).toFixed(1)} с · уровень Яги ${state.level} · IV ${state.iv}. Повторы видов ${state.allowDuplicates?'разрешены':'не используются'}. Составы генерируются заново для каждого боя.</p><details class="yaga-encounters"><summary>Частые случайные составы</summary><ol>${top||'<li>Нет данных</li>'}</ol></details>`);
    }catch(error){renderResult(`<p>${esc(error.message)}</p>`,true);}finally{if(button)button.disabled=false;}
  }
  function copyArena(){
    try{const team=arena.teams().left.slice(0,3);if(team.length!==3)throw Error('В команде A должно быть три духа');team.forEach(config=>C.fighter(config,catalog));state.player=team.map(config=>JSON.parse(JSON.stringify(config)));renderPickers();save();renderOptions();renderResult('<p>Первые три духа из команды A добавлены в симуляцию Яги.</p>');}
    catch(error){renderResult(`<p>${esc(error.message)}</p>`,true);}
  }
  function install(){
    if(!$('#yaga-team-pickers'))return;renderPickers();renderOptions();
    document.addEventListener('change',event=>{
      const target=event.target;
      if(target.matches('[data-yaga-species]')){const index=Number(target.dataset.yagaSpecies),old=configFor(index);state.player[index]=C.defaultConfig(target.value,old.level??40,old.iv?.zhivitsa??15);save();renderPickers();}
      if(target.matches('[data-yaga-level]')){const index=Number(target.dataset.yagaLevel),value=Math.max(1,Math.min(40,Number(target.value)||40));updateConfig(index,{level:value});}
      if(target.matches('[data-yaga-iv]')){const index=Number(target.dataset.yagaIv),value=Math.max(0,Math.min(15,Number(target.value)||0));updateConfig(index,{iv:Object.fromEntries(C.STATS.map(stat=>[stat,value]))});}
    });
    $('#yaga-one')?.addEventListener('click',renderOne);$('#yaga-series')?.addEventListener('click',renderSeries);$('#yaga-copy-arena')?.addEventListener('click',copyArena);
  }
  install();
})();
