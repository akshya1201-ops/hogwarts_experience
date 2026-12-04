const SPELL_EFFECTS={Lumos:'effect-lumos',Nox:'effect-nox','Wingardium Leviosa':'effect-levitation',Accio:'effect-accio',Alohomora:'effect-alohomora',Expelliarmus:'effect-expelliarmus','Expecto Patronum':'effect-patronus'};

function castSpell(name){
  const spell=spellList.find(entry=>entry[0]===name);
  modal(`<div class="eyebrow">Practical magic · ${state.spells.includes(name)?'Practice again':'New lesson'}</div><h2 class="display" style="font-size:48px"><em>${name}</em></h2><p class="lead">${spell[1]} ${spell[2]} Aim your wand, then tap the spell button to cast it.</p><div class="spell-practice-stage" id="spell-stage">${spellScene(name)}</div><p class="spell-cast-message" id="spell-cast-message">Your wand is ready. Cast ${name} when you are ready.</p><div class="spell-action-row"><button class="button" id="cast-again">✧ CAST ${name.toUpperCase()}</button></div>`);
  const stage=$('#spell-stage'),wand=$('#spell-wand-cursor');
  stage.onpointermove=event=>{const rect=stage.getBoundingClientRect();wand.style.left=(event.clientX-rect.left)+'px';wand.style.top=(event.clientY-rect.top)+'px'};
  const cast=()=>{
    stage.classList.remove(...Object.values(SPELL_EFFECTS),'spell-lifting','spell-cast');
    void stage.offsetWidth;
    stage.classList.add(SPELL_EFFECTS[name]||'effect-lumos','spell-cast');
    if(['Wingardium Leviosa','Accio','Alohomora','Expelliarmus'].includes(name))stage.classList.add('spell-lifting');
    $('#spell-cast-message').textContent=`${name}! The charm takes hold.`;
    window.HogwartsAudio?.spell(name);
    if(!state.spells.includes(name)){state.spells.push(name);award('spell-'+name,15,`${name} learned · +15 XP`)}
    if(name==='Lumos'&&state.questLevel===1)completeQuestStep(1);
    if(name==='Wingardium Leviosa'&&state.questLevel===4)completeQuestStep(4);
    $('#cast-again').textContent=`✧ CAST ${name.toUpperCase()} AGAIN`;
  };
  $('#cast-again').onclick=cast;
}

const DUEL_TASKS=[
  {spell:'Lumos',title:'Reveal the hidden ward',hint:'A rune is concealed in the gloom. Bring the hall sigil into light.',symbol:'✦'},
  {spell:'Wingardium Leviosa',title:'Lift the fallen crest',hint:'Raise the stone crest out of the dueling circle.',symbol:'⚜'},
  {spell:'Accio',title:'Summon the wardstone',hint:'Pull the floating wardstone across the hall.',symbol:'◈'},
  {spell:'Expelliarmus',title:'Disarm the sentinel',hint:'Knock the sentinel’s practice wand from its hand.',symbol:'⚔'},
  {spell:'Alohomora',title:'Unlock the ward gate',hint:'Release the old gate that protects the opponent’s shield.',symbol:'⚿'},
  {spell:'Nox',title:'Banish the false lights',hint:'Darken the decoy candles to uncover the real target.',symbol:'☾'},
  {spell:'Expecto Patronum',title:'Drive back the shadow',hint:'Call a guardian to clear the final shadow from the hall.',symbol:'♘'}
];
let spellMatch=null;
function setupSpellArena(){const start=$('#start-spell-match');if(start)start.onclick=startSpellMatch}
function startSpellMatch(){
  spellMatch={round:0,lives:3,locked:false,ended:false};
  renderSpellMatch();
}
function renderSpellMatch(message='The sentinel raises its ward. Choose the charm the task calls for.'){
  const root=$('#spell-match-root');if(!root||!spellMatch)return;
  if(spellMatch.ended){
    const won=spellMatch.round>=DUEL_TASKS.length;
    root.innerHTML=`<div class="spell-match-result ${won?'victory':'defeat'}"><div class="result-sigil">${won?'✧':'◈'}</div><div class="eyebrow">${won?'Trial complete':'The sentinel holds the hall'}</div><h3>${won?'The hall is yours.':'Your focus has faded.'}</h3><p>${won?'Seven clean casts. The Defence professor records a perfect match.':`${spellMatch.round} of ${DUEL_TASKS.length} tasks cleared. Regather your focus and try again.`}</p><button class="button ${won?'secondary':''}" id="replay-spell-match">${won?'PLAY ANOTHER MATCH':'RETRY THE MATCH'} &nbsp;↻</button></div>`;
    $('#replay-spell-match').onclick=startSpellMatch;
    return;
  }
  const task=DUEL_TASKS[spellMatch.round];
  root.innerHTML=`<div class="spell-match-hud"><div><small>DUELING HALL · TASK ${spellMatch.round+1} OF ${DUEL_TASKS.length}</small><b>${spellMatch.round?`${spellMatch.round} wards broken`:'Trial in progress'}</b></div><div class="duel-lives" aria-label="${spellMatch.lives} focus points">${Array.from({length:3},(_,i)=>`<i class="${i<spellMatch.lives?'lit':''}">✦</i>`).join('')}</div><div class="duel-progress"><span>OPPONENT WARD</span><div><i style="width:${100*(DUEL_TASKS.length-spellMatch.round)/DUEL_TASKS.length}%"></i></div></div></div><div class="duel-stage" id="duel-stage"><div class="duel-window"><i></i><i></i><i></i></div><div class="duel-wall-lights"><i></i><i></i><i></i></div><div class="duel-gallery"><i></i><i></i><i></i><i></i></div><div class="duel-floor"></div><div class="duel-rune-ring"></div><div class="duel-character duel-student"><span class="wizard-cloak"></span><i class="wizard-wand"></i><small>YOU</small></div><div class="duel-character duel-sentinel"><span class="wizard-cloak"></span><i class="wizard-wand"></i><small>THE SENTINEL</small></div><div class="duel-target" id="duel-target">${task.symbol}</div><div class="duel-spellbolt" id="duel-spellbolt"></div><div class="duel-impact" id="duel-impact">✦</div><div class="duel-vignette"></div><div class="duel-caption">THE DEFENCE CLASSROOM · PRACTICE DUEL</div></div><div class="duel-task"><div class="task-seal">${task.symbol}</div><div><div class="eyebrow">Your task</div><h3>${task.title}</h3><p>${task.hint}</p></div></div><p class="duel-status" id="duel-status" aria-live="polite">${message}</p><div class="duel-spellbook"><div class="eyebrow">Choose your spell</div><div class="duel-spell-buttons">${spellList.map(([name])=>`<button class="duel-spell-button" data-duel-spell="${name}">✧ ${name}</button>`).join('')}</div></div>`;
  $$('[data-duel-spell]').forEach(button=>button.onclick=()=>castDuelSpell(button.dataset.duelSpell));
}
function castDuelSpell(name){
  if(!spellMatch||spellMatch.locked||spellMatch.ended)return;
  spellMatch.locked=true;
  const task=DUEL_TASKS[spellMatch.round],stage=$('#duel-stage'),status=$('#duel-status');
  const buttons=$$('[data-duel-spell]');buttons.forEach(button=>button.disabled=true);
  stage.classList.remove('duel-success','duel-miss',...DUEL_TASKS.map(t=>`duel-${spellSlug(t.spell)}`));
  void stage.offsetWidth;
  stage.classList.add(name===task.spell?'duel-success':'duel-miss',`duel-${spellSlug(name)}`);
  window.HogwartsAudio?.spell(name);
  if(!state.spells.includes(name)){state.spells.push(name);award('spell-'+name,15,`${name} learned · +15 XP`)}
  if(name===task.spell){
    status.textContent=`${name}! The ward breaks. Your spell strikes true.`;
    spellMatch.round++;
    if(spellMatch.round>=DUEL_TASKS.length){
      spellMatch.ended=true;
      if(!state.completed.includes('spell-duel'))award('spell-duel',70,'Dueling hall conquered · +70 XP');
      window.setTimeout(()=>renderSpellMatch(),1250);
    }else{
      window.setTimeout(()=>{spellMatch.locked=false;renderSpellMatch('The shield shatters. A new challenge rises across the room.')},1100);
    }
  }else{
    spellMatch.lives--;
    status.textContent=`${name} strikes the ward, but the task needs ${task.spell}. The sentinel pushes back — focus lost.`;
    if(spellMatch.lives<=0){spellMatch.ended=true;window.setTimeout(()=>renderSpellMatch(),1050)}
    else window.setTimeout(()=>{spellMatch.locked=false;buttons.forEach(button=>button.disabled=false);status.textContent=`Try again: ${task.hint}`},1050);
  }
}
function spellSlug(name){return name.toLowerCase().replace(/[^a-z]+/g,'-').replace(/(^-|-$)/g,'')}
