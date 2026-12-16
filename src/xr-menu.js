// Reuse live actions and their save/quest gates. Selection commits on release.
export function controllerMenu(renderer, present, toggle, pause, select) {
  let editing=null, previous={}, owner=null, index=0, armed=null, page=0;
  function reset(){editing=null;previous={};owner=null;armed=null;index=page=0}
  function update(frame, keys){
    if(!renderer.xr.isPresenting||!frame)return false;
    const sources=Array.from(frame.session.inputSources);
    const pressed=i=>sources.some(s=>s.gamepad?.buttons[i]?.pressed);
    const axis=sources.map(s=>s.gamepad?.axes?.at(-1)||0).find(a=>Math.abs(a)>.6)||0;
    const now={next:pressed(4)||axis>0,prev:axis<0,use:pressed(0),menu:sources.some(s=>s.handedness==='right'&&s.gamepad?.buttons[5]?.pressed),read:sources.some(s=>s.handedness==='left'&&s.gamepad?.buttons[5]?.pressed)};
    const old=previous;previous=now;
    const edge=k=>now[k]&&!old[k];
    const deck=document.getElementById('deck');
    const modal=document.querySelector('dialog[open]');
    if(!editing&&!modal&&edge('menu'))toggle(deck.hidden);
    const root=modal||(!deck.hidden?deck:null);
    if(!root){editing=null;owner=null;armed=null;return false}
    keys.clear();
    // The headset never has to focus a DOM keyboard.
    if(editing&&!root.contains(editing.el))editing=null;
    if(editing){
      const {el,chars}=editing;
      if(edge('menu')){editing=null;return true}
      const size=chars.length;
      if(edge('next')||edge('prev'))editing.i=(editing.i+(edge('next')?1:-1)+size)%size;
      const item=chars[editing.i];
      present(frame,item,el.getAttribute('aria-label')+' · '+editing.value+' · Trigger enter · B cancel');
      if(edge('use'))armed={el,source:sources.find(s=>s.gamepad?.buttons[0]?.pressed)};
      if(!now.use&&old.use&&armed?.el===el&&sources.includes(armed.source)){
        armed=null;
        if(item==='Done'){
          const v=editing.value.trim();
          if(v&&(el.type!=='number'||(+v>=+el.min&&+v<=+el.max))){
            el.value=v;editing=null;
          }
        }else if(item==='Clear')editing.value='';
        else if(item==='Delete')editing.value=editing.value.slice(0,-1);
        else if(editing.value.length<40)editing.value+=item==='Space'?' ':item;
      }
      return true;
    }
    const actions=Array.from(root.querySelectorAll('button,select,summary,input:not([type=file])'))
      .filter(el=>el.id!=='recenter'&&el.id!=='enter-vr'&&el.id!=='start-vr'&&!el.closest('#nav')&&el.getClientRects().length);
    if(root===deck&&!actions.some(a=>a.textContent==="Menu"))actions.push(pause);
    if(owner!==actions[0]){owner=actions[0];index=page=0;armed=null}
    if(!actions.length)return true;
    if(edge('next')||edge('prev')){
      index=(index+(edge('next')?1:-1)+actions.length)%actions.length;
      armed=null;
    }
    if(root.classList.contains('home')){
      const source=sources.find(s=>s.gamepad?.buttons[0]?.pressed)||sources.find(s=>s.handedness==='right');
      const aimed=select?.(frame,source);
      if(edge('use')&&aimed>=0&&aimed<actions.length)index=aimed;
    }
    index%=actions.length;
    const el=actions[index];
    const title=root===deck?'Controls':root.querySelector('h2,h3,small')?.textContent||'Journey';
    const label=el===pause?'Pause':el.tagName==='SELECT'||el.tagName==='INPUT'?
      el.getAttribute('aria-label')+' · '+el.value:el.textContent.trim();
    const body=root===deck?document.getElementById('objective').innerText+' · '+document.getElementById('stats').innerText:
      Array.from(root.querySelectorAll('p,li,#warning')).filter(n=>n.getClientRects().length&&!n.querySelector('select,input')).map(n=>n.innerText).join(' ');
    const pages=body.match(/.{1,130}(?:\s|$)/g)||[];
    if(edge('read'))page=(page+1)%(pages.length+1);
    const text=page&&pages[page-1]||[title,root.querySelector('#warning')?.innerText||'',(index+1)+'/'+actions.length+'   Stick ↕   Trigger select   Y read'].filter(Boolean).join(' · ');
    present(frame,label,text);
    if(edge('use'))armed={el,source:sources.find(s=>s.gamepad?.buttons[0]?.pressed)};
    if(!now.use&&old.use){
      const active=armed;armed=null;
      if(active?.el!==el||!sources.includes(active.source)||el.disabled||root.inert)return true;
      if(el===pause){toggle(false);pause()}
      else if(el.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change'))}
      else if(el.tagName==='INPUT'){
        const chars=['Done','Clear','Delete',...'0123456789'];
        if(el.type!=='number')chars.push(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_');
        if(el.getAttribute('aria-label')==='Name')chars.push('Space');
        editing={el,chars,i:0,value:el.value};
      }
      else el.click();
    }
    return true;
  }
  return {update,reset}
}
