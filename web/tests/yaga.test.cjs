'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../core.js'),Y=require('../yaga-core.js'),catalog=require('../catalog.js');

test('random Baba Yaga teams use three active chronicle species and are deterministic',()=>{
  const first=Y.randomTeam(catalog,{seed:'yaga-test'}),second=Y.randomTeam(catalog,{seed:'yaga-test'});
  assert.equal(first.length,3);assert.deepEqual(first,second);
  assert.equal(new Set(first.map(row=>row.speciesId)).size,3);
  for(const row of first){assert.ok(!catalog.retired.includes(row.speciesId));assert.ok(C.fighter(row,catalog).power>0);}
});

test('Baba Yaga fight and series preserve player configs and count every outcome',()=>{
  const player=['indrik','rarog','bayun'].map(id=>C.defaultConfig(id,35,12));
  const before=JSON.stringify(player),one=Y.fight(player,catalog,{seed:'single',level:30,iv:10});
  assert.equal(one.player.length,3);assert.equal(one.enemies.length,3);assert.ok([0,1,null].includes(one.result.winner));assert.equal(JSON.stringify(player),before);
  const result=Y.series(player,catalog,{seed:'series',level:30,iv:10,count:40});
  assert.equal(result.count,40);assert.equal(result.wins+result.losses+result.draws,40);assert.equal(result.encounters.reduce((sum,row)=>sum+row.count,0),40);assert.equal(JSON.stringify(player),before);
});

test('Vьюжный Змей is eligible for the random opponent pool',()=>{
  assert.ok(Y.activeSpecies(catalog).some(row=>row.id==='vyuzhny_zmey'));
  const team=Y.randomTeam(catalog,{seed:'forceable'});assert.equal(team.length,3);
});
