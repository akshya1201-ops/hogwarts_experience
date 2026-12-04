(()=>{
  const runes=[{x:27,y:37},{x:47,y:49},{x:68,y:31}];
  const phases=[
    {place:'Moonlit Trail',title:'Find the three forest runes',hint:'Cast Lumos to reveal the runes. Walk close to each one and search the trail.',symbol:'✧'},
    {place:'Fallen Bridge',title:'Raise the fallen tree',hint:'The old crossing is blocked. Move close and choose the charm that can lift the trunk.',symbol:'⌁',spell:'Wingardium Leviosa',target:{x:40,y:35}},
    {place:'Silver Stream',title:'Retrieve the silver key',hint:'The key is drifting in the stream. Get near the bank and summon it to you.',symbol:'⚿',spell:'Accio',target:{x:61,y:29}},
    {place:'Whispering Gate',title:'Open the rune-locked gate',hint:'The ruins will not open by force. Stand near the lock and choose the unlocking charm.',symbol:'◇',spell:'Alohomora',target:{x:79,y:38}},
    {place:'Ruin Clearing',title:'Clear the enchanted mist',hint:'A shadow guards the relic. Stand near the mist and call a protective guardian.',symbol:'♘',spell:'Expecto Patronum',target:{x:89,y:51}},
    {place:'Return to Hagrid’s Hut',title:'Bring the relic home',hint:'The relic is safe. Regroup at the lantern outside Hagrid’s Hut, then return it together.',symbol:'✦',target:{x:10,y:17}}
  ];
  const newRun=()=>({stage:0,lumos:false,foundRunes:[],cleared:{bridge:false,key:false,gate:false,guardian:false},won:false,message:'The lantern marks your trailhead. Find your friends and begin the search.',castSeq:0,lastSpell:''});
  const distance=(player,target)=>Math.hypot((Number(player.x)||0)-target.x,(Number(player.y)||0)-target.y);
  const pushEvent=message=>{activeRoom.events.push(message);activeRoom.events=activeRoom.events.slice(-10)};
  const baseConnectRoom=window.connectRoom;
  const baseRenderRoomShell=window.renderRoomShell;
  const basePaintRoom=window.paintRoom;
  const baseHostMessage=window.hostMessage;
  const baseRoomData=window.roomData;
  const baseApplyRoomMove=window.applyRoomMove;
  const baseMoveInRoom=window.moveInRoom;
  const baseLeaveRoom=window.leaveRoom;
  const baseRemovePlayer=window.removeRoomPlayer;

  window.multiplayer=function(){
    view.innerHTML=`<div class="eyebrow">Your friends · your Hogwarts</div><h1 class="display">Play <em>together.</em></h1><p class="lead">Create a shared room and choose a mission. Walk the castle, solve spell tasks, or take your whole team on a Forbidden Forest relic run.</p><div class="mp-entry-grid"><section class="panel mp-entry"><div class="eyebrow">Start a room</div><h3>Choose your adventure</h3><label class="form-label" for="room-mode">ROOM STYLE</label><select id="room-mode" class="form-input"><option value="relic" selected>Forbidden Forest · shared relic run</option><option value="explore">Free-roam castle · shared locations</option><option value="class">Defence classroom · spell tasks</option></select><p>One tap makes the room code. Friends join this mission from the same Hogwarts page.</p><button class="button" id="create-room">CREATE A FRIENDS’ ROOM →</button></section><section class="panel mp-entry"><div class="eyebrow">Join a room</div><h3>Enter your friend’s code</h3><p>Open the same Hogwarts page, then enter the eight-character room code.</p><label class="form-label" for="join-code">ROOM CODE</label><input id="join-code" class="form-input" maxlength="8" placeholder="e.g. H7KQ2M9P" value="${escapeHTML(new URLSearchParams(location.search).get('room')||'')}" autocapitalize="characters"><button class="button secondary" id="join-room">JOIN THEIR ROOM →</button></section></div><section class="panel mp-how"><div class="eyebrow">In the relic run</div><div class="mp-how-grid"><div><span>01</span><b>Explore the trail</b><small>Walk your own character around the same forest map. Find three runes together.</small></div><div><span>02</span><b>Cast as a team</b><small>Use Lumos, Leviosa, Accio, Alohomora and Patronus to solve shared obstacles.</small></div><div><span>03</span><b>Bring it home</b><small>Recover the relic, then regroup at Hagrid’s Hut to finish the mission.</small></div></div><p class="privacy-note">Up to eight students can join. The room host keeps the page open, and everyone sees the same movement and mission progress.</p></section><p class="server-hint" id="peer-status">Ready when you are. Create a room to see its code.</p>`;
    $('#create-room').onclick=()=>window.connectRoom('create');
    $('#join-room').onclick=()=>window.connectRoom('join');
    $('#join-code').oninput=event=>{event.target.value=event.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')};
    if(new URLSearchParams(location.search).get('room'))$('#join-room').focus();
  };

  window.connectRoom=function(mode){if(mode!=='create'||$('#room-mode')?.value!=='relic')return baseConnectRoom(mode);createRelicRoom()};
  function createRelicRoom(){
    if(roomBusy)return;
    if(typeof Peer==='undefined'){toast('The live room helper did not load. Connect to the internet, then refresh this page.');return}
    roomBusy=true;const button=$('#create-room');if(button)button.disabled=true;
    const finish=()=>{roomBusy=false;if(button)button.disabled=false};
    const code=randomRoomCode(),peer=new Peer(`hxp-${code}`);mpPeer=peer;mpIsHost=true;
    peer.on('open',id=>{
      roomPlayer=id;
      activeRoom={code,hostId:id,mode:'relic',location:'Forbidden Forest · Moonlit Trail',players:[{...playerCard(id),x:10,y:16}],relicRun:newRun(),teamPoints:0,events:['The lantern marks the trailhead. Find your friends and begin the search.']};
      peer.on('connection',connection=>{connection.on('data',message=>window.hostMessage(connection,message));connection.on('close',()=>removeRoomPlayer(connection.peer))});
      window.roomData(activeRoom);finish();
    });
    peer.on('error',error=>{finish();toast(peerErrorMessage(error,'create'))});
  }

  window.renderRoomShell=function(data){if(data.mode==='relic')return renderRelicRoomShell(data);return baseRenderRoomShell(data)};
  window.paintRoom=function(data){if(data.mode==='relic')return paintRelicRoom(data);return basePaintRoom(data)};
  window.roomData=function(data){
    if(data.mode!=='relic')return baseRoomData(data);
    activeRoom=data;
    if(data.relicRun?.won&&!state.completed.includes('friends-relic-run'))award('friends-relic-run',75,'The relic is safely home · +75 XP');
    const world=$('#relic-world');
    if(!world||Number(world.dataset.stage)!==data.relicRun.stage||Boolean(data.relicRun.won)!==world.classList.contains('mission-won'))window.renderRoomShell(data);
    paintRelicRoom(data);
  };
  window.applyRoomMove=function(id,x,y){if(activeRoom?.mode!=='relic')return baseApplyRoomMove(id,x,y);const player=activeRoom.players.find(person=>person.id===id);if(!player)return;player.x=Math.max(4,Math.min(96,Number(x)||10));player.y=Math.max(8,Math.min(88,Number(y)||16));broadcastRoom()};
  window.moveInRoom=function(dx,dy){if(activeRoom?.mode!=='relic')return baseMoveInRoom(dx,dy);const player=activeRoom.players.find(person=>person.id===roomPlayer);if(!player||Date.now()-(window.relicMoveAt||0)<85)return;window.relicMoveAt=Date.now();setRelicPosition(player.x+dx,player.y+dy)};
  window.hostMessage=function(connection,message){
    if(activeRoom?.mode==='relic'&&message?.type==='join'){
      if(activeRoom.players.length>=8){connection.send({type:'error',message:'This room is full. It can hold eight students.'});return}
      if(activeRoom.players.some(player=>player.id===connection.peer))return;
      const player={...message.player,id:connection.peer,x:Math.min(30,9+activeRoom.players.length*4),y:16,score:0};
      activeRoom.players.push(player);mpConnections.set(connection.peer,connection);pushEvent(`${player.name} joined the forest expedition.`);connection.send({type:'state',room:activeRoom});broadcastRoom();return;
    }
    if(activeRoom?.mode==='relic'&&message?.type==='relic-action'){applyRelicAction(connection.peer,message.action,message.spell);return}
    return baseHostMessage(connection,message);
  };
  window.removeRoomPlayer=function(id){if(activeRoom?.mode!=='relic')return baseRemovePlayer(id);const player=activeRoom.players.find(person=>person.id===id);if(!player)return;activeRoom.players=activeRoom.players.filter(person=>person.id!==id);mpConnections.delete(id);pushEvent(`${player.name} left the expedition.`);broadcastRoom()};
  window.leaveRoom=function(){baseLeaveRoom();document.onkeydown=null};

  function renderRelicRoomShell(data){
    const run=data.relicRun||newRun(),stage=phases[run.stage]||phases[0];
    $('#page-crumb').textContent='FORBIDDEN FOREST · RELIC RUN';
    view.innerHTML=`<button class="text-link back-link" id="leave-room">← Leave expedition</button><div class="room-header relic-room-header"><div><div class="eyebrow">Shared mission · ${escapeHTML(stage.place)}</div><h1 class="display">The relic <em>run.</em></h1><p class="lead">Stay together in the forest. Find the clue, use the right charm, and bring the relic back to the hut.</p></div><div class="room-code-card"><small>INVITE FRIENDS · ROOM CODE</small><strong id="room-code">${data.code}</strong><button class="text-link" id="copy-room-link">COPY INVITE →</button></div></div><section class="relic-expedition"><div class="relic-mission-bar"><div><span>THE FORBIDDEN FOREST</span><b id="relic-stage-title">${stage.place}</b></div><div class="relic-progress-steps">${phases.map((phase,index)=>`<i class="${index<run.stage?'complete':''} ${index===run.stage?'current':''}" title="${phase.place}"></i>`).join('')}</div><div class="relic-party-count"><b id="relic-party-count">${data.players.length}</b><span>WIZARDS</span></div></div><div class="relic-world" id="relic-world" data-stage="${run.stage}"><div class="forest-sky"></div><div class="forest-moon"></div><div class="forest-stars">✦　·　✧　　·　✦　·　　✧　·</div><div class="forest-mist mist-one"></div><div class="forest-mist mist-two"></div><div class="forest-trees far-trees"></div><div class="forest-trees near-trees"></div><div class="forest-path"></div><div class="forest-stream"></div><div class="forest-hut"><span>HAGRID’S HUT</span><i></i></div><div class="forest-ruins"><div class="ruin-arch"></div><small>OLD RUINS</small></div><div class="forest-log"><i></i></div><div class="forest-key">⚿</div><div class="forest-lock">◇</div><div class="forest-guardian">♟</div><div class="forest-relic">✧</div><div class="forest-runes" id="forest-runes"></div><div class="relic-players" id="relic-players"></div><div class="forest-map-label label-hut">THE HUT</div><div class="forest-map-label label-stream">SILVER STREAM</div><div class="forest-map-label label-ruins">THE RUINS</div><div class="forest-scene-caption">A LANTERN-LIT PATH THROUGH THE FORBIDDEN FOREST</div><div class="relic-result" id="relic-result" hidden><div class="relic-result-card"><span>✧</span><small>EXPEDITION COMPLETE</small><h2>The relic is home.</h2><p>Your whole party made it back safely. The forest remembers your team.</p><button class="button" id="relic-play-again">PLAY AGAIN</button></div></div></div><div class="relic-objective"><div class="relic-objective-seal" id="relic-objective-seal">${stage.symbol}</div><div class="relic-objective-copy"><div class="eyebrow" id="relic-objective-kicker">MISSION ${run.stage+1} OF ${phases.length}</div><h2 id="relic-objective-title">${stage.title}</h2><p id="relic-objective-hint">${stage.hint}</p><div class="rune-count" id="rune-count">${[0,1,2].map(index=>`<i class="${run.foundRunes.includes(index)?'found':''}">✧</i>`).join('')} <span>${run.foundRunes.length} of 3 runes found</span></div></div></div><div class="relic-play-controls"><div class="relic-map-instructions"><div class="eyebrow">Walk the forest</div><p>Click a spot on the map or use <b>W A S D</b> / arrow keys. Move close to an object before interacting.</p><div class="relic-direction-pad"><button data-relic-move="0,4" aria-label="Walk north">↑</button><button data-relic-move="-4,0" aria-label="Walk west">←</button><button data-relic-move="0,-4" aria-label="Walk south">↓</button><button data-relic-move="4,0" aria-label="Walk east">→</button></div></div><div class="relic-action-panel"><div class="eyebrow">Your wand & actions</div><div class="relic-actions" id="relic-actions">${relicActionMarkup(run)}</div><p class="relic-live-message" id="relic-live-message" aria-live="polite">${escapeHTML(run.message||'Move together and follow the trail.')}</p></div></div><div class="relic-room-lower"><section class="panel"><div class="eyebrow">Your expedition party</div><div id="relic-roster" class="relic-roster"></div></section><section class="panel"><div class="eyebrow">Forest journal</div><div id="relic-events" class="room-events"></div></section></div></section><p class="server-hint">Share the room code with friends. The host keeps this page open; all players see the same map, spells and mission progress.</p>`;
    $('#leave-room').onclick=()=>nav('multiplayer');
    $('#copy-room-link').onclick=async()=>{let invite=data.code;if(location.protocol==='http:'||location.protocol==='https:'){const url=new URL(location.href);url.searchParams.set('room',data.code);url.hash='multiplayer';invite=url.href}try{await navigator.clipboard.writeText(invite);toast(location.protocol==='file:'?`Room code copied: ${data.code}`:'Invite link copied')}catch{toast(`Share this room code: ${data.code}`)}};
    $$('[data-relic-move]').forEach(button=>button.onclick=()=>{const [dx,dy]=button.dataset.relicMove.split(',').map(Number);window.moveInRoom(dx,dy)});
    $$('[data-relic-cast]').forEach(button=>button.onclick=()=>sendAction('cast',button.dataset.relicCast));
    $('#relic-search')?.addEventListener('click',()=>sendAction('search'));
    $('#relic-return')?.addEventListener('click',()=>sendAction('return'));
    $('#relic-play-again')?.addEventListener('click',()=>sendAction('replay'));
    const world=$('#relic-world');
    world.onclick=event=>{if(event.target.closest('.relic-result-card'))return;const rect=world.getBoundingClientRect();setRelicPosition((event.clientX-rect.left)/rect.width*100,((rect.bottom-event.clientY)/rect.height)*100)};
    document.onkeydown=event=>{if(!activeRoom||activeRoom.mode!=='relic'||event.target.matches('input,textarea,select'))return;const directions={ArrowLeft:[-4,0],a:[-4,0],A:[-4,0],ArrowRight:[4,0],d:[4,0],D:[4,0],ArrowUp:[0,4],w:[0,4],W:[0,4],ArrowDown:[0,-4],s:[0,-4],S:[0,-4]};const move=directions[event.key];if(move){event.preventDefault();window.moveInRoom(...move)}};
    paintRelicRoom(data);
  }

  function relicActionMarkup(run){
    if(run.stage===0)return `<div class="relic-spell-buttons"><button class="relic-spell-button lumos-button" data-relic-cast="Lumos">✧ CAST LUMOS</button></div><button class="button secondary" id="relic-search" ${run.lumos?'':'disabled'}>SEARCH NEARBY RUNE</button>`;
    if(run.stage>=1&&run.stage<=4)return `<div class="relic-spell-buttons">${['Lumos','Wingardium Leviosa','Accio','Alohomora','Expecto Patronum'].map(spell=>`<button class="relic-spell-button" data-relic-cast="${spell}">✧ ${spell}</button>`).join('')}</div>`;
    return `<button class="button" id="relic-return" ${allAtHut(activeRoom)?'':'disabled'}>RETURN THE RELIC TO THE HUT →</button>`;
  }
  function allAtHut(room){return!!room?.players?.length&&room.players.every(player=>distance(player,{x:10,y:17})<17)}
  function setRelicPosition(x,y){const player=activeRoom?.players?.find(person=>person.id===roomPlayer);if(!player)return;const nextX=Math.max(4,Math.min(96,x)),nextY=Math.max(8,Math.min(88,y));if(mpIsHost)window.applyRoomMove(roomPlayer,nextX,nextY);else if(mpHostConnection?.open){player.x=nextX;player.y=nextY;paintRelicRoom(activeRoom);mpHostConnection.send({type:'move',x:nextX,y:nextY})}}
  function sendAction(action,spell){if(!activeRoom||activeRoom.mode!=='relic')return;if(mpIsHost)applyRelicAction(roomPlayer,action,spell);else if(mpHostConnection?.open)mpHostConnection.send({type:'relic-action',action,spell})}
  function applyRelicAction(id,action,spell){
    const run=activeRoom?.relicRun,player=activeRoom?.players.find(person=>person.id===id);if(!run||!player||run.won)return;
    if(action==='replay'){if(!run.won)return;activeRoom.players.forEach(person=>{person.x=10;person.y=16;person.score=0});activeRoom.relicRun=newRun();activeRoom.location='Forbidden Forest · Moonlit Trail';activeRoom.events=['A new trail opens beneath the moon. Find the three runes to begin.'];window.roomData(activeRoom);broadcastRoom();return}
    if(action==='search'&&run.stage===0){
      if(!run.lumos){run.message='The trail is too dark. Cast Lumos to reveal the runes.';broadcastRoom();return}
      const next=runes.map((rune,index)=>({rune,index,d:distance(player,rune)})).filter(item=>!run.foundRunes.includes(item.index)).sort((a,b)=>a.d-b.d)[0];
      if(!next||next.d>14){run.message='Walk closer to a glowing rune, then search the trail.';broadcastRoom();return}
      run.foundRunes.push(next.index);player.score+=5;run.message=`Rune ${run.foundRunes.length} of 3 found. ${run.foundRunes.length===3?'The marks point toward a fallen bridge.':'Look for another glimmer deeper along the path.'}`;pushEvent(`${player.name} uncovered a forest rune (${run.foundRunes.length}/3).`);
      if(run.foundRunes.length===3)advanceStage('The three runes reveal a safe path to the old crossing.');
      else broadcastRoom();return;
    }
    if(action==='cast'){
      const spellTargets={0:{spell:'Lumos',target:{x:38,y:40},radius:70,complete:()=>{run.lumos=true;run.castSeq++;run.lastSpell=spell;run.message='The path shines. Walk close to each of the three runes and search.';pushEvent(`${player.name} cast Lumos. Three runes shimmer into view.`);broadcastRoom()}},1:{spell:'Wingardium Leviosa',target:{x:40,y:35},radius:17,key:'bridge',line:'The fallen trunk rises from the crossing.'},2:{spell:'Accio',target:{x:61,y:29},radius:17,key:'key',line:'The silver key flies from the stream into the team’s hand.'},3:{spell:'Alohomora',target:{x:79,y:38},radius:17,key:'gate',line:'The rune gate swings open on ancient hinges.'},4:{spell:'Expecto Patronum',target:{x:89,y:51},radius:19,key:'guardian',line:'A bright guardian sweeps the mist from the ruin.'}};
      const objective=spellTargets[run.stage];if(!objective)return;
      run.castSeq++;run.lastSpell=spell;
      if(spell!==objective.spell){run.message=`${spell} glows, but this obstacle calls for another charm. Read the clue and try again.`;pushEvent(`${player.name} tried ${spell}; the forest obstacle remains.`);broadcastRoom();return}
      if(distance(player,objective.target)>objective.radius){run.message='Walk closer to the marked obstacle before casting.';broadcastRoom();return}
      if(run.stage===0){objective.complete();return}
      run.cleared[objective.key]=true;player.score+=15;pushEvent(`${player.name} cast ${spell}. ${objective.line}`);advanceStage(objective.line);return;
    }
    if(action==='return'&&run.stage===5){if(!allAtHut(activeRoom)){run.message='Everyone must regroup at the glowing lantern beside Hagrid’s Hut.';broadcastRoom();return}run.won=true;run.message='The relic is home. Your whole party completed the forest run.';activeRoom.location='Expedition complete';activeRoom.players.forEach(member=>member.score+=25);pushEvent('The whole party returned the relic safely to Hagrid’s Hut!');window.roomData(activeRoom);broadcastRoom()}
  }
  function advanceStage(message){const run=activeRoom.relicRun;run.stage++;run.message=message;activeRoom.location=`Forbidden Forest · ${phases[run.stage].place}`;pushEvent(message);window.renderRoomShell(activeRoom);broadcastRoom()}

  function paintRelicRoom(data){
    const run=data.relicRun;if(!run)return;const world=$('#relic-world');if(!world)return;
    world.dataset.stage=run.stage;world.dataset.castSeq=run.castSeq||0;world.classList.toggle('mission-won',!!run.won);world.classList.toggle('runes-lit',!!run.lumos);
    const phase=phases[run.stage]||phases[0];$('#relic-stage-title').textContent=phase.place;$('#relic-party-count').textContent=data.players.length;$('#relic-objective-kicker').textContent=`MISSION ${Math.min(run.stage+1,phases.length)} OF ${phases.length}`;$('#relic-objective-title').textContent=run.won?'The relic is home.':phase.title;$('#relic-objective-hint').textContent=run.message||phase.hint;$('#relic-objective-seal').textContent=phase.symbol;
    $('#rune-count').innerHTML=[0,1,2].map(index=>`<i class="${run.foundRunes.includes(index)?'found':''}">✧</i>`).join('')+` <span>${run.foundRunes.length} of 3 runes found</span>`;$('#rune-count').hidden=run.stage!==0;
    $('#forest-runes').innerHTML=runes.map((rune,index)=>`<i class="forest-rune ${run.lumos?'revealed':''} ${run.foundRunes.includes(index)?'collected':''}" style="left:${rune.x}%;bottom:${rune.y}%">✧</i>`).join('');
    world.classList.toggle('bridge-raised',!!run.cleared.bridge);world.classList.toggle('key-retrieved',!!run.cleared.key);world.classList.toggle('gate-open',!!run.cleared.gate);world.classList.toggle('mist-cleared',!!run.cleared.guardian);
    const players=$('#relic-players'),signature=data.players.map(person=>person.id).join('|');
    if(players.dataset.signature!==signature){players.dataset.signature=signature;players.innerHTML=data.players.map(person=>`<div class="relic-player ${person.id===roomPlayer?'self':''}" data-player-id="${escapeHTML(person.id)}"><i style="--house-color:${houseInfo[person.house]?.color||'#b8a477'}">${houseInfo[person.house]?.icon||'✦'}</i><b>${escapeHTML(person.name)}${person.id===roomPlayer?' · you':''}</b></div>`).join('')}
    data.players.forEach(person=>{const avatar=$$('[data-player-id]',players).find(element=>element.dataset.playerId===person.id);if(avatar){avatar.style.left=`${person.x}%`;avatar.style.bottom=`${person.y}%`}});
    const roster=$('#relic-roster');roster.innerHTML=data.players.slice().sort((a,b)=>b.score-a.score).map(person=>`<div class="relic-roster-player"><i style="--house-color:${houseInfo[person.house]?.color||'#b8a477'}">${houseInfo[person.house]?.icon||'✦'}</i><span><b>${escapeHTML(person.name)}${person.id===roomPlayer?' · you':''}</b><small>${escapeHTML(person.house)} · ${person.score} expedition points</small></span></div>`).join('');
    const journal=$('#relic-events');journal.innerHTML=data.events.slice().reverse().map(event=>`<div class="room-event">✧ ${escapeHTML(event)}</div>`).join('');
    const result=$('#relic-result');result.hidden=!run.won;
    const search=$('#relic-search');if(search)search.disabled=!run.lumos;
    const returnButton=$('#relic-return');if(returnButton)returnButton.disabled=!allAtHut(data);
    if((run.castSeq||0)>0&&world.dataset.seenCastSeq!==String(run.castSeq)){world.dataset.seenCastSeq=String(run.castSeq);world.classList.remove('magic-cast');void world.offsetWidth;world.classList.add('magic-cast');window.setTimeout(()=>world.classList.remove('magic-cast'),850)}
  }

  if(location.hash==='#multiplayer')window.multiplayer();
})();
