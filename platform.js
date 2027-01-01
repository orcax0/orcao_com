let promptEvent=null;const b=document.getElementById('install-platform');window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;b.hidden=false;});b.addEventListener('click',async()=>{if(!promptEvent)return;promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;b.hidden=true;});if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(console.warn));
(function(){
  const b=document.createElement("button");
  b.className="share-btn"; b.textContent="🔗 شارك";
  b.onclick=async()=>{
    const data={title:document.title,text:document.title,url:location.href};
    if(navigator.share){ try{ await navigator.share(data); }catch(e){} }
    else{ await navigator.clipboard.writeText(location.href); b.textContent="✅ اتنسخ الرابط"; setTimeout(()=>b.textContent="🔗 شارك",2000); }
  };
  document.body.append(b);
})();
