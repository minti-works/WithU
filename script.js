const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const STORAGE='withu_saved_v1';

const defaultCompanions=[
{id:'olivia',name:'Olivia',description:'Kind, artistic and always here for you ♡',personality:'Kind, artistic',habits:'Reads with tea',likes:'Art, Books, Cats',dislikes:'Loud places',hobbies:'Painting, reading',speaking:'Gentle and encouraging',expressions:'You can do it ♡',motivation:'Soft reminders',details:'',portrait:''},
{id:'milo',name:'Milo',description:'A calm friend who loves quiet afternoons.',personality:'Calm',habits:'Makes tea',likes:'Music, plants',dislikes:'Rush',hobbies:'Music',speaking:'Quiet',expressions:'Take it slowly',motivation:'Gentle',details:'',portrait:''},
{id:'ren',name:'Ren',description:'Curious, thoughtful and a little shy.',personality:'Curious',habits:'Takes notes',likes:'Books, coffee',dislikes:'',hobbies:'Reading',speaking:'Thoughtful',expressions:'Interesting!',motivation:'Curiosity',details:'',portrait:''},
{id:'hana',name:'Hana',description:'Cheerful and supportive study buddy.',personality:'Cheerful',habits:'Organizes desk',likes:'Flowers, sweets',dislikes:'',hobbies:'Gardening',speaking:'Bright',expressions:'Let’s go!',motivation:'Positive',details:'',portrait:''}
];

let state={
coins:0,
companions:defaultCompanions,
active:'olivia',
completed:0,
selectedFood:0,
selectedDrink:0,
food:0,
drink:0,
bookUnlocked:[],
musicProvider:'youtube',
musicUrl:'',
musicHidden:false,
slots:{},
studySeconds:0,
breakSeconds:0,
selectedSlot:null,
timerMode:'study',
remaining:1500,
running:false,
sitting:false
};

try{
  let saved=JSON.parse(localStorage.getItem(STORAGE)||'null');
  if(saved)state={...state,...saved};
}catch(e){}

const foodItems=[
['🍰','Strawberry cake'],
['🥐','Croissant'],
['🍪','Chocolate cookie'],
['🧁','Vanilla cupcake'],
['🍞','Toast'],
['🍓','Berry bowl']
];

const drinkItems=[
['☕','Cloud latte'],
['🧋','Milk tea'],
['🍵','Matcha'],
['🥛','Strawberry milk'],
['🧃','Juice'],
['🍫','Hot cocoa']
];

let menuType='food',menuIndex=0,interval=null;

function save(){
  try{
    localStorage.setItem(STORAGE,JSON.stringify(state));
  }catch(e){
    toast('Saving unavailable in this browser');
  }
}

function toast(s){
  let t=$('#toast');
  t.textContent=s;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2100);
}

function avatarHTML(c){
  return c.portrait
    ?`<img src="${c.portrait}" alt="${esc(c.name)}">`
    :'👧';
}

function esc(s=''){
  return String(s).replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

function activeComp(){
  return state.companions.find(c=>c.id===state.active)
    ||state.companions[0]
    ||defaultCompanions[0];
}

/* COMPANIONS */

function renderComp(){
  let c=activeComp();

  $('#featuredPortrait').innerHTML=avatarHTML(c);
  $('#featuredName').textContent=c.name;
  $('#featuredDesc').textContent=c.description||c.personality||'Your study companion ♡';

  $('#featuredChips').innerHTML=(c.likes||'Study, Coffee')
    .split(',')
    .slice(0,3)
    .map(x=>`<span>${esc(x.trim())}</span>`)
    .join('');

  $('#sceneCompanionName').textContent=c.name;

  $('#sceneCompanion').querySelector('.avatar-head').textContent=
    c.portrait?'':'◕ᴗ◕';

  $('#sceneCompanion').querySelector('.avatar-hair').style.background=
    c.portrait?'transparent':'#342b29';

  if(c.portrait){
    $('#sceneCompanion').querySelector('.avatar-head').style.backgroundImage=
      `url('${c.portrait}')`;

    $('#sceneCompanion').querySelector('.avatar-head').style.backgroundSize='cover';
    $('#sceneCompanion').querySelector('.avatar-head').style.backgroundPosition='center';
  }else{
    $('#sceneCompanion').querySelector('.avatar-head').style.backgroundImage='';
  }

  $('#roster').innerHTML=state.companions.slice(0,4)
    .map(x=>`<div class="roster-item ${x.id===state.active?'selected':''}" data-id="${x.id}" title="${esc(x.name)}">${avatarHTML(x)}</div>`)
    .join('');

  $$('.roster-item').forEach(el=>el.onclick=()=>{
    state.active=el.dataset.id;
    save();
    renderComp();
    toast(`${activeComp().name} is with you ♡`);
  });
}

/* TIMERS */

function renderSlots(){
  let mk=(type,n,dur,br)=>Array.from({length:4},(_,i)=>{
    let key=type+i;
    let done=!!state.slots[key]?.done;

    return `<button class="slot ${state.selectedSlot===key?'selected':''}" data-slot="${key}" ${done?'title="Slot completed"':''}>
      <span class="num">${i+1}</span>
      <strong>${dur}</strong>
      <small>${br} min</small>
    </button>`;
  }).join('');

  $('#cloudSlots').innerHTML=mk('cloud',25,25,5);
  $('#velvetSlots').innerHTML=mk('velvet',50,50,10);

  $$('.slot').forEach(b=>b.onclick=()=>selectSlot(b.dataset.slot));
}

function selectSlot(key){
  if(state.running)stopTimer();

  state.selectedSlot=key;

  let isCloud=key.startsWith('cloud');
  let study=isCloud?25:50;
  let breakM=isCloud?5:10;

  state.timerMode='study';
  state.remaining=study*60;
  state.slotDur=study;
  state.breakDur=breakM;

  renderSlots();
  renderTimer();
}

function fmt(n){
  return `${Math.floor(n/60).toString().padStart(2,'0')}:${Math.max(0,n%60).toString().padStart(2,'0')}`;
}

function renderTimer(){
  let study=state.slotDur||25;
  let br=state.breakDur||5;

  $('#countdown')?.remove();
  $('.countdown').textContent=fmt(state.remaining);

  $('.timer-state').textContent=state.selectedSlot
    ?`${state.timerMode==='study'?'Study time':'Break time'} · ${state.timerMode==='study'?study:br} min`
    :'Choose a timer slot to begin';

  $('#startPause').textContent=state.running
    ?'Pause'
    :(state.remaining<(state.timerMode==='study'?study*60:br*60)?'Resume':'Start');

  let elapsed=(state.timerMode==='study'?study*60:br*60)-state.remaining;

  $('#timerProgress').style.width=
    `${Math.max(0,Math.min(100,elapsed/(state.timerMode==='study'?study*60:br*60)*100))}%`;
}

function stopTimer(){
  state.running=false;

  if(interval){
    clearInterval(interval);
    interval=null;
  }

  save();
  renderTimer();
}

function tick(){
  if(!state.running)return;

  state.remaining--;

  if(state.remaining<=0){
    if(state.timerMode==='study'){
      state.coins=(state.coins||0);
      state.coins+=5;
      state.completed++;
      state.slots[state.selectedSlot]={done:true};
      state.timerMode='break';
      state.remaining=(state.breakDur||5)*60;

      toast('Study session complete! +5 Study Coins ✨');
    }else{
      state.timerMode='study';
      state.remaining=(state.slotDur||25)*60;

      toast('Break finished — ready to study again?');
    }

    state.running=false;
    clearInterval(interval);
    interval=null;

    renderSlots();
    renderProgress();
    renderCoins();
  }

  renderTimer();
  save();
}

function renderProgress(){
  let count=state.completed%4;

  $('#progressLabel').textContent=`${count} / 4`;
  $('#progressFill').style.width=`${count/4*100}%`;
}

function renderCoins(){
  $('#coinCount').textContent=state.coins||0;
}

/* FOOD AND DRINKS */

function renderMenu(){
  let list=menuType==='food'?foodItems:drinkItems;
  let start=Math.max(0,Math.min(menuIndex,list.length-4));
  let show=list.slice(start,start+4);

  $('#menuItems').innerHTML=show.map((x,i)=>
    `<button class="menu-item ${i+start===state[menuType==='food'?'selectedFood':'selectedDrink']?'selected':''}" data-index="${i+start}">${x[0]}<small>${x[1]}</small></button>`
  ).join('');

  $$('.menu-item').forEach(b=>b.onclick=()=>{
    let idx=+b.dataset.index;

    if(menuType==='food'){
      state.selectedFood=idx;
      $('#tableFood').textContent=foodItems[idx][0];
    }else{
      state.selectedDrink=idx;
      $('#tableDrink').textContent=drinkItems[idx][0];
    }

    save();
    renderMenu();
    $('#menuCaption').textContent=`${list[idx][1]} selected ♡`;
  });
}

/* MUSIC */

function providerFromUrl(url){
  if(/spotify\.com/i.test(url))return'spotify';
  if(/youtu(be\.com|\.be)/i.test(url))return'youtube';
  return state.musicProvider;
}

function embedUrl(url,provider){
  if(provider==='spotify'){
    let m=url.match(/open\.spotify\.com\/(playlist|album|track|episode)\/([\w]+)/);

    return m
      ?`https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator`
      :'';
  }

  let id='';

  try{
    let u=new URL(url);

    if(u.hostname.includes('youtu.be'))id=u.pathname.slice(1);
    else if(u.searchParams.get('v'))id=u.searchParams.get('v');
    else if(u.pathname.includes('/playlist'))id=u.searchParams.get('list')||'';
    else if(u.pathname.includes('/embed/'))id=u.pathname.split('/embed/')[1];

    if(id){
      return id.startsWith('PL')||id.startsWith('RD')
        ?`https://www.youtube.com/embed/videoseries?list=${id}`
        :`https://www.youtube.com/embed/${id}`;
    }
  }catch(e){}

  return'';
}

function loadMusic(){
  let url=$('#playlistUrl').value.trim();

  if(!url){
    toast('Paste a playlist or video link first');
    return;
  }

  let provider=providerFromUrl(url);
  let emb=embedUrl(url,provider);

  state.musicProvider=provider;
  state.musicUrl=url;

  $('#musicTitle').textContent=provider==='spotify'
    ?'Spotify playlist'
    :'YouTube playlist';

  $('#musicSub').textContent='Embedded player · playback controls';

  $('#musicEmbed').innerHTML=emb
    ?`<iframe height="160" src="${emb.includes('spotify')?emb:emb+'?rel=0'}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Embedded music player"></iframe>`
    :'<small>That link could not be embedded. Try a playlist or video link.</small>';

  save();
}

/* OVERLAYS AND TABS */

function openOverlay(tab){
  let content=$('#overlayContent');

  if(tab==='companions'){
    content.innerHTML=`<h2>Companions ♡</h2>
      <div class="grid">
      ${state.companions.map(c=>`
        <div class="comp-card">
          <div class="portrait">${avatarHTML(c)}</div>
          <div>
            <strong>${esc(c.name)}</strong>
            <p>${esc(c.description||'')}</p>
            <button data-edit="${c.id}">Edit</button>
            <button data-use="${c.id}">Select</button>
            <button data-del="${c.id}">Delete</button>
          </div>
        </div>`).join('')}
      </div>
      <h3>Add companion</h3>
      <div class="formrow">
        <input id="newName" placeholder="Name">
        <input id="newDesc" placeholder="Short description">
      </div>
      <div class="formrow">
        <input id="newLikes" placeholder="Likes (comma-separated)">
        <input id="newPersonality" placeholder="Personality">
      </div>
      <div class="formrow">
        <input id="newPortrait" type="file" accept="image/*">
      </div>
      <button id="addComp">＋ Add companion (free)</button>`;

    content.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{
      state.active=b.dataset.use;
      save();
      renderComp();
      closeOverlay();
      toast('Companion switched');
    });

    content.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
      if(state.companions.length<=1){
        toast('Keep at least one companion');
        return;
      }

      state.companions=state.companions.filter(c=>c.id!==b.dataset.del);

      if(state.active===b.dataset.del){
        state.active=state.companions[0].id;
      }

      save();
      openOverlay('companions');
      renderComp();
    });

    content.querySelectorAll('[data-edit]').forEach(b=>
      b.onclick=()=>editComp(b.dataset.edit)
    );

    $('#addComp').onclick=async()=>{
      let name=$('#newName').value.trim();

      if(!name){
        toast('Add a name');
        return;
      }

      let portrait=await fileData($('#newPortrait').files[0]);

      state.companions.push({
        id:'c'+Date.now(),
        name,
        description:$('#newDesc').value,
        likes:$('#newLikes').value,
        personality:$('#newPersonality').value,
        portrait,
        habits:'',
        dislikes:'',
        hobbies:'',
        speaking:'',
        expressions:'',
        motivation:'',
        details:''
      });

      save();
      renderComp();
      openOverlay('companions');
      toast('Companion added for free ♡');
    };
  }

  else if(tab==='bookshelf'){
    content.innerHTML=`<h2>Bookshelf 📚</h2>
      <p>Unlock books for 20 Study Coins each.</p>
      <div class="grid">
      ${Array.from({length:12},(_,i)=>{
        let unlocked=state.bookUnlocked.includes(i);

        return `<div class="comp-card">
          <div style="font-size:38px">${unlocked?'📖':'🔒'}</div>
          <div>
            <strong>Book ${i+1}</strong>
            <p>${unlocked?'Unlocked':'20 coins'}</p>
            <button data-book="${i}" ${unlocked?'disabled':''}>
              ${unlocked?'Owned':'Unlock'}
            </button>
          </div>
        </div>`;
      }).join('')}
      </div>`;

    content.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{
      if(state.coins<20){
        toast('You need 20 coins');
        return;
      }

      state.coins-=20;
      state.bookUnlocked.push(+b.dataset.book);

      save();
      renderCoins();
      openOverlay('bookshelf');
      toast('Book unlocked!');
    });
  }

  else if(tab==='music'){
    content.innerHTML=`<h2>Music ♫</h2>
      <p>Paste a YouTube or Spotify playlist link to embed it here.</p>
      <div class="formrow">
        <input id="overlayMusicUrl" placeholder="Playlist link" value="${esc(state.musicUrl)}">
        <button id="overlayLoad">Load playlist</button>
      </div>
      <div id="overlayMusicEmbed"></div>`;

    $('#overlayLoad').onclick=()=>{
      $('#playlistUrl').value=$('#overlayMusicUrl').value;
      loadMusic();
      content.querySelector('#overlayMusicEmbed').innerHTML=$('#musicEmbed').innerHTML;
    };
  }

  else if(tab==='settings'){
    content.innerHTML=`<h2>Settings ⚙</h2>
      <div class="settings-list">
        • Saved automatically in this browser.<br>
        • Timer sessions: Cloud Latte 25 study / 5 break; Velvet Mocha 50 study / 10 break.<br>
        • Completed study sessions earn 5 coins.<br>
        • Book unlocks cost 20 coins.<br>
        • Companion library is free.
      </div>
      <button id="resetSave">Reset all local game data</button>`;

    $('#resetSave').onclick=()=>{
      if(confirm('Reset WithU data in this browser?')){
        localStorage.removeItem(STORAGE);
        location.reload();
      }
    };
  }

  $('#tabOverlay').classList.add('show');
}

/* COMPANION IMAGE UPLOAD */

function fileData(f){
  return new Promise(resolve=>{
    if(!f)return resolve('');

    let r=new FileReader();

    r.onload=()=>resolve(r.result);
    r.onerror=()=>resolve('');

    r.readAsDataURL(f);
  });
}

/* EDIT COMPANION */

function editComp(id){
  let c=state.companions.find(x=>x.id===id);
  if(!c)return;

  $('#overlayContent').innerHTML=`<h2>Edit ${esc(c.name)}</h2>
    <div class="formrow">
      <input id="editName" value="${esc(c.name)}" placeholder="Name">
      <input id="editDesc" value="${esc(c.description)}" placeholder="Description">
    </div>
    <div class="formrow">
      <input id="editPersonality" value="${esc(c.personality)}" placeholder="Personality">
      <input id="editHabits" value="${esc(c.habits)}" placeholder="Habits">
    </div>
    <div class="formrow">
      <input id="editLikes" value="${esc(c.likes)}" placeholder="Likes">
      <input id="editDislikes" value="${esc(c.dislikes)}" placeholder="Dislikes">
    </div>
    <div class="formrow">
      <input id="editHobbies" value="${esc(c.hobbies)}" placeholder="Hobbies">
      <input id="editSpeaking" value="${esc(c.speaking)}" placeholder="Speaking style">
    </div>
    <div class="formrow">
      <input id="editExpressions" value="${esc(c.expressions)}" placeholder="Expressions">
      <input id="editMotivation" value="${esc(c.motivation)}" placeholder="Motivation style">
    </div>
    <div class="formrow">
      <textarea id="editDetails" placeholder="Additional details">${esc(c.details)}</textarea>
      <input id="editPortraitFile" type="file" accept="image/*">
    </div>
    <button id="saveEdit">Save changes</button>
    <button id="editBack">Back</button>`;

  $('#editBack').onclick=()=>openOverlay('companions');

  $('#saveEdit').onclick=async()=>{
    c.name=$('#editName').value.trim()||c.name;
    c.description=$('#editDesc').value;
    c.personality=$('#editPersonality').value;
    c.habits=$('#editHabits').value;
    c.likes=$('#editLikes').value;
    c.dislikes=$('#editDislikes').value;
    c.hobbies=$('#editHobbies').value;
    c.speaking=$('#editSpeaking').value;
    c.expressions=$('#editExpressions').value;
    c.motivation=$('#editMotivation').value;
    c.details=$('#editDetails').value;

    let f=$('#editPortraitFile').files[0];

    if(f)c.portrait=await fileData(f);

    save();
    renderComp();
    openOverlay('companions');
    toast('Companion updated');
  };
}

function closeOverlay(){
  $('#tabOverlay').classList.remove('show');
}

/* BUTTON EVENTS */

$$('.tab').forEach(b=>b.onclick=()=>{
  let tab=b.dataset.tab;

  $$('.tab').forEach(x=>x.classList.toggle('active',x===b));

  if(tab==='cafe')closeOverlay();
  else openOverlay(tab);
});

$('#manageCompanions').onclick=()=>openOverlay('companions');

$('#switchCompanion').onclick=()=>{
  let idx=state.companions.findIndex(c=>c.id===state.active);

  state.active=state.companions[(idx+1)%state.companions.length].id;

  save();
  renderComp();
  toast(`Now with ${activeComp().name}`);
};

$('#settingsBtn').onclick=()=>openOverlay('settings');
$('#closeOverlay').onclick=closeOverlay;

$('#tabOverlay').onclick=e=>{
  if(e.target===$('#tabOverlay'))closeOverlay();
};

$('#timerHelp').onclick=()=>{
  toast('Each slot: study, then break. Study completion earns 5 coins.');
};

$('#startPause').onclick=()=>{
  if(!state.selectedSlot){
    toast('Choose one of the 8 slots first');
    return;
  }

  state.running=!state.running;

  if(state.running&&!interval)interval=setInterval(tick,1000);
  if(!state.running&&interval){
    clearInterval(interval);
    interval=null;
  }

  renderTimer();
  save();
};

$('#resetTimer').onclick=()=>{
  stopTimer();

  if(state.selectedSlot){
    state.timerMode='study';
    state.remaining=(state.slotDur||25)*60;
  }

  renderTimer();
};

$('#coinAdd').onclick=()=>{
  toast('Coins are earned by completing study sessions.');
};

$('#waveBtn').onclick=()=>{
  toast(`${activeComp().name} waves back ♡`);
};

$('#sitBtn').onclick=()=>{
  state.sitting=!state.sitting;

  $('#playerAvatar').style.transform=
    state.sitting?'translateY(12px)':'none';

  $('#sceneCompanion').style.transform=
    state.sitting?'translateY(12px)':'none';

  toast(state.sitting?'Everyone sits down ♡':'Standing up');
};

$$('.music-tabs button').forEach(b=>b.onclick=()=>{
  $$('.music-tabs button').forEach(x=>x.classList.toggle('active',x===b));

  state.musicProvider=b.dataset.music;
  save();

  if(b.dataset.music==='custom'){
    toast('Paste your playlist link below');
  }
});

$('#loadPlaylist').onclick=loadMusic;

$('#musicHide').onclick=()=>{
  $('#musicEmbed').style.display=
    $('#musicEmbed').style.display==='none'?'block':'none';
};

$$('.menu-tabs button').forEach(b=>b.onclick=()=>{
  menuType=b.dataset.menu;
  menuIndex=0;

  $$('.menu-tabs button').forEach(x=>x.classList.toggle('active',x===b));

  renderMenu();
});

$('#menuPrev').onclick=()=>{
  menuIndex=Math.max(0,menuIndex-1);
  renderMenu();
};

$('#menuNext').onclick=()=>{
  menuIndex=Math.min(
    (menuType==='food'?foodItems:drinkItems).length-4,
    menuIndex+1
  );

  renderMenu();
};

/* START */

function init(){
  renderComp();
  renderSlots();
  renderTimer();
  renderCoins();
  renderProgress();
  renderMenu();

  $('#tableFood').textContent=foodItems[state.selectedFood||0][0];
  $('#tableDrink').textContent=drinkItems[state.selectedDrink||0][0];

  if(state.musicUrl){
    $('#playlistUrl').value=state.musicUrl;
    loadMusic();
  }

  if(state.selectedSlot&&state.running){
    interval=setInterval(tick,1000);
  }
}

init();
