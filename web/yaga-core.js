(function(root,factory){const api=factory(typeof module!=='undefined'&&module.exports?require('./core.js'):root.MifoCore);if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MifoYaga=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
  'use strict';
  const TEAM_SIZE=3;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const number=(value,min,max,label)=>{if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw Error(`${label}: допустимо от ${min} до ${max}`);return value;};
  const integer=(value,min,max,label)=>{number(value,min,max,label);if(!Number.isInteger(value))throw Error(`${label}: нужно целое число`);return value;};
  function activeSpecies(catalog){
    if(!catalog||!Array.isArray(catalog.species))throw Error('Каталог духов не загружен');
    const retired=new Set([...(catalog.excluded||[]),...(catalog.retired||[])]);
    const rows=catalog.species.filter(row=>row&&row.id&&!retired.has(row.id));
    if(rows.length<TEAM_SIZE)throw Error('В каталоге недостаточно духов для случайной команды Яги');
    return rows;
  }
  function randomTeam(catalog,input={}){
    const pool=activeSpecies(catalog),size=integer(input.size??TEAM_SIZE,1,6,'Размер команды Яги'),random=C.rng(String(input.seed??'yaga'));
    const allowDuplicates=Boolean(input.allowDuplicates),chosen=new Set(),team=[];
    const levelMin=integer(input.levelMin??input.level??40,1,40,'Минимальный уровень Яги');
    const levelMax=integer(input.levelMax??input.level??levelMin,levelMin,40,'Максимальный уровень Яги');
    const iv=integer(input.iv??15,0,15,'IV Яги');
    for(let index=0;index<size;index++){
      let position=Math.floor(random()*pool.length),attempts=0;
      while(!allowDuplicates&&chosen.has(pool[position].id)&&attempts++<pool.length)position=(position+1)%pool.length;
      const species=pool[position];chosen.add(species.id);
      const level=levelMin===levelMax?levelMin:levelMin+Math.floor(random()*(levelMax-levelMin+1));
      team.push(C.defaultConfig(species.id,level,iv));
    }
    return team;
  }
  function key(team){return team.map(config=>config.speciesId).sort().join('|');}
  function fight(player,catalog,input={}){
    if(!Array.isArray(player)||player.length!==TEAM_SIZE)throw Error('Для боя с Бабой-ягой выберите ровно 3 своих духа');
    player.forEach(config=>C.fighter(config,catalog));
    const seed=String(input.seed??'yaga');
    const enemies=randomTeam(catalog,{...input,seed:`${seed}:team`,size:TEAM_SIZE});
    const options=C.settings({...input,seed:`${seed}:fight`});
    const result=C.simulate(clone(player),enemies,catalog,options,false);
    return {player:clone(player),enemies,result};
  }
  function series(player,catalog,input={}){
    if(!Array.isArray(player)||player.length!==TEAM_SIZE)throw Error('Для боя с Бабой-ягой выберите ровно 3 своих духа');
    const count=integer(input.count??100,1,1000,'Количество боёв');
    const seed=String(input.seed??'yaga-series');let playerWins=0,enemyWins=0,draws=0,time=0;
    const encounters=new Map();
    for(let index=0;index<count;index++){
      const current=fight(player,catalog,{...input,seed:`${seed}:${index}`});
      const winner=current.result.winner;
      if(winner===0)playerWins++;else if(winner===1)enemyWins++;else draws++;
      time+=current.result.time;
      const row=encounters.get(key(current.enemies));
      if(row)row.count++;else encounters.set(key(current.enemies),{key:key(current.enemies),count:1,team:clone(current.enemies)});
    }
    const ordered=[...encounters.values()].sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
    return {count,wins:playerWins,losses:enemyWins,draws,winRate:playerWins/count,lossRate:enemyWins/count,drawRate:draws/count,averageSeconds:time/count/1000,encounters:ordered,options:{level:input.level??40,iv:input.iv??15,allowDuplicates:Boolean(input.allowDuplicates),count,seed}};
  }
  return {TEAM_SIZE,activeSpecies,randomTeam,fight,series};
});
