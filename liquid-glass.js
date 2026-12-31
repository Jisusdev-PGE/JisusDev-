/* JisusDev Liquid Interface — search, glass controls and navigation helpers. */
(function(){
  "use strict";
  var body=document.body,root=document.documentElement;
  if(!body)return;
  function svg(path){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'}
  function make(tag,cls,txt){var el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el}
  function safeStore(key,value){try{localStorage.setItem(key,value)}catch(e){}}
  function readStore(key){try{return localStorage.getItem(key)}catch(e){return null}}

  /* Restore glass density preference. */
  if(readStore("jd-glass-mode")==="soft")body.setAttribute("data-glass","soft");
  else body.setAttribute("data-glass","regular");

  /* Scroll progress, announced as a visual indicator only. */
  var progress=make("div","jd-progress");progress.setAttribute("aria-hidden","true");
  var progressBar=make("span");progress.appendChild(progressBar);body.appendChild(progress);
  var topButton=make("button","jd-top");topButton.type="button";topButton.setAttribute("aria-label","Volver al inicio");topButton.innerHTML=svg('<path d="m6 14 6-6 6 6"/><path d="M12 8v12"/>');body.appendChild(topButton);
  var ticking=false;
  function updateScroll(){
    var max=root.scrollHeight-window.innerHeight;
    var pct=max>0?Math.min(100,Math.max(0,window.scrollY/max*100)):0;
    progressBar.style.width=pct+"%";
    topButton.classList.toggle("is-visible",window.scrollY>520);
    ticking=false;
  }
  window.addEventListener("scroll",function(){if(!ticking){ticking=true;window.requestAnimationFrame(updateScroll)}},{passive:true});
  window.addEventListener("resize",updateScroll,{passive:true});updateScroll();
  topButton.addEventListener("click",function(){window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})});

  /* Add native-feeling controls to the existing navigation. */
  var nav=document.querySelector(".nav .wrap");
  var tools=make("div","jd-nav-tools");
  var searchButton=make("button","jd-tool");
  searchButton.type="button";searchButton.innerHTML=svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>')+'<span class="jd-tool-label">Buscar</span>';
  searchButton.setAttribute("aria-label","Buscar en JisusDev");searchButton.title="Buscar (Ctrl/⌘ + K)";
  var glassButton=make("button","jd-tool");
  glassButton.type="button";glassButton.innerHTML=svg('<path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z"/><path d="m4.5 7.2 7.5 4.3 7.5-4.3M12 11.5V21"/>')+'<span class="jd-tool-label">Glass</span>';
  glassButton.setAttribute("aria-label","Cambiar intensidad del efecto de vidrio");
  function syncGlass(){var soft=body.getAttribute("data-glass")==="soft";glassButton.setAttribute("aria-pressed",soft?"true":"false");glassButton.title=soft?"Vidrio más opaco":"Vidrio translúcido"}
  glassButton.addEventListener("click",function(){var next=body.getAttribute("data-glass")==="soft"?"regular":"soft";body.setAttribute("data-glass",next);safeStore("jd-glass-mode",next);syncGlass()});
  syncGlass();tools.appendChild(searchButton);tools.appendChild(glassButton);
  if(nav)nav.appendChild(tools);

  /* Search overlay indexes the existing catalogue without changing its data. */
  var overlay=make("div","jd-search-overlay");overlay.id="jd-search-overlay";
  var panel=make("section","jd-search-panel");panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-labelledby","jd-search-title");
  var head=make("div","jd-search-head");
  head.innerHTML=svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>');
  var input=make("input","jd-search-input");input.type="search";input.id="jd-search-title";input.placeholder="Busca música, juegos o proyectos…";input.setAttribute("autocomplete","off");input.setAttribute("aria-label","Buscar música, juegos o proyectos");
  var close=make("button","jd-search-close","×");close.type="button";close.setAttribute("aria-label","Cerrar búsqueda");
  head.appendChild(input);head.appendChild(close);
  var meta=make("div","jd-search-meta");meta.appendChild(make("span","mono","Búsqueda global"));meta.appendChild(make("span","mono","ESC para cerrar"));
  var results=make("ul","jd-search-results");results.setAttribute("aria-live","polite");results.setAttribute("aria-label","Resultados de búsqueda");
  var hint=make("div","jd-search-hint","Busca por nombre, categoría o descripción. Atajo: Ctrl/⌘ + K.");
  panel.appendChild(head);panel.appendChild(meta);panel.appendChild(results);panel.appendChild(hint);overlay.appendChild(panel);body.appendChild(overlay);
  var previousFocus=null;
  function closeSearch(){overlay.classList.remove("is-open");body.classList.remove("jd-search-open");if(previousFocus&&previousFocus.focus)previousFocus.focus()}
  function openSearch(){previousFocus=document.activeElement;overlay.classList.add("is-open");body.classList.add("jd-search-open");input.value="";renderResults("");window.setTimeout(function(){input.focus()},30)}
  function renderResults(query){
    results.textContent="";
    var q=query.trim().toLocaleLowerCase();
    var entries=[];
    Array.prototype.forEach.call(document.querySelectorAll(".track"),function(row){
      var title=row.querySelector(".t-info h3");if(!title)return;
      var desc=row.querySelector(".t-info p");var text=(title.textContent+" "+(desc?desc.textContent:"")+" "+row.textContent).toLocaleLowerCase();
      if(!q||text.indexOf(q)!==-1)entries.push({kind:"track",title:title.textContent,detail:"Música · Reproductor",node:row});
    });
    Array.prototype.forEach.call(document.querySelectorAll(".game"),function(card){
      var title=card.querySelector("h3");if(!title)return;
      var text=card.textContent.toLocaleLowerCase();
      if(!q||text.indexOf(q)!==-1)entries.push({kind:"game",title:title.textContent,detail:"Juego o proyecto",node:card});
    });
    entries=entries.slice(0,12);
    if(!entries.length){var empty=make("li","jd-search-empty",q?"No encontramos resultados. Prueba con otro término.":"Todavía no hay elementos para mostrar.");results.appendChild(empty);return}
    entries.forEach(function(item){
      var li=make("li");var action;
      if(item.kind==="game"&&item.node.href){
        action=make("a","jd-search-result");action.href=item.node.getAttribute("href");
        if(item.node.target){action.target=item.node.target;action.rel="noopener"}
      }else{action=make("button","jd-search-result");action.type="button"}
      var icon=make("span","jd-search-icon",item.kind==="track"?"♫":"↗");
      var copy=make("span","jd-search-copy");copy.appendChild(make("strong","",item.title));copy.appendChild(make("small","",item.detail));
      action.appendChild(icon);action.appendChild(copy);
      if(item.kind==="track")action.addEventListener("click",function(){var play=item.node.querySelector(".play");closeSearch();if(play)play.click()});
      li.appendChild(action);results.appendChild(li);
    });
  }
  input.addEventListener("input",function(){renderResults(input.value)});
  searchButton.addEventListener("click",openSearch);
  close.addEventListener("click",closeSearch);
  overlay.addEventListener("click",function(e){if(e.target===overlay)closeSearch()});
  overlay.addEventListener("keydown",function(e){
    if(e.key==="Escape"){e.preventDefault();closeSearch();return}
    if(e.key==="Tab"){
      var focusables=panel.querySelectorAll("input,button,a[href]");
      if(!focusables.length)return;
      var first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  document.addEventListener("keydown",function(e){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openSearch()}
    if(e.key==="Escape"&&overlay.classList.contains("is-open"))closeSearch();
  });

  /* Compact navigation for touch screens, keeping the soundtrack pill accessible. */
  var dock=make("nav","jd-mobile-dock");dock.setAttribute("aria-label","Navegación rápida");
  [["⌂","Inicio","#top"],["♫","Música","#music"],["▣","Juegos","#games"],["✦","Acerca","#about"]].forEach(function(item){
    var a=make("a");a.href=item[2];a.appendChild(make("span","",item[0]));a.appendChild(make("span","",item[1]));dock.appendChild(a);
  });
  body.appendChild(dock);
  Array.prototype.forEach.call(dock.querySelectorAll("a"),function(a){a.addEventListener("click",function(){dock.querySelectorAll("a").forEach(function(x){x.removeAttribute("aria-current")});a.setAttribute("aria-current","page")})});
  document.documentElement.classList.add("jd-liquid-ready");
})();