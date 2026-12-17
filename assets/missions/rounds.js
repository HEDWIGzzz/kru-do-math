'use strict';
window.KruRounds=(()=>{
  const {lessons,studio,shuffle}=window.KruBoard;
  const {questions,extra}=window.KruChallenges;
  const list=[];
  function add(url,item,lab){
    const {id,g,title,topic}=item;
    const base={...item,caption:[3,22,33].includes(id)?item.caption:''};
    const tasks=[lab?null:questions[id+'a'],base,questions[id]];
    list.push({id,g,title,topic,url,lab,code:KruProgress.identify(url),tasks});
  }
  for(const [page,item] of Object.entries(lessons))if(page!=='3d-function.html')add(page,item,true);
  for(const [view,item] of Object.entries(studio))add('3d-function.html?view='+view+'&mission=1',item,true);
  for(const [url,item] of Object.entries(extra))add(url,item,false);
  const rank=g=>/^p[1-6]$/.test(g)?Number(g[1])-7:(g||9);
  list.sort((a,b)=>rank(a.g)-rank(b.g)||a.id-b.id);
  const find=id=>list.find(a=>a.id===Number(id));
  const subset=g=>list.filter(a=>g==='all'||String(a.g)===String(g));
  const choice=q=>shuffle([q.answer,q.bad,q.worse]);
  function status(a){
    const marks=KruProgress.marks(a.code);
    const count=marks.filter(Boolean).length;
    const next=marks.indexOf(false);
    return {marks,count,next,href:(a.lab&&next!==2)?a.url:'missions.html?activity='+a.id};
  }
  // Take one question per topic first. Never repeat a question in the same match.
  function deck(items,n){
    const stacks=shuffle(items).map(a=>shuffle(a.tasks.filter(Boolean)).map(q=>({a,q,options:choice(q)})));
    const out=[];
    for(let i=0;i<3;i++)for(const stack of stacks)if(stack[i]&&out.length<n)out.push(stack[i]);
    return out;
  }
  function match(items,n,teams){
    if(!items.length||!Number.isInteger(teams)||teams<2||teams>4||!Number.isInteger(n)||n<1)throw Error('invalid match');
    const cards=deck(items,n);
    const totals=Array(teams).fill(0);
    let picks=Array(teams).fill(null),step=0,phase='vote';
    function current(){
      return {card:cards[step],phase,step,length:cards.length,picks:picks.slice(),totals:totals.slice(),
        ready:picks.every(Number.isInteger),winners:totals.map((v,i)=>v===Math.max(...totals)?i:-1).filter(i=>i>=0)};
    }
    function pick(i,k){
      if(phase!=='vote'||!Number.isInteger(i)||i<0||i>=teams||!Number.isInteger(k)||k<0||k>2)return;
      picks[i]=k;
    }
    function reveal(){
      if(phase!=='vote'||!current().ready)return false;
      const {q,options}=cards[step];
      picks.forEach((k,i)=>{if(options[k]===q.answer)totals[i]++});
      phase='review';
      return true;
    }
    function advance(){
      if(phase!=='review')return false;
      if(step+1===cards.length)phase='done';
      else{picks.fill(null);step++;phase='vote'}
      return true;
    }
    return {current,pick,reveal,advance};
  }
  return {list,find,subset,status,choice,deck,match};
})();
