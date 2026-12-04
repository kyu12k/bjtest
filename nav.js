(function(){
  // 방문 기록 — 모든 페이지 공통. 기기마다 랜덤 ID를 두고, 하루(KST) 한 번만 서버에 보낸다. (functions/api/visit.js)
  function kstDay(){ return new Date(Date.now()+9*3600*1000).toISOString().slice(0,10); }
  function getVid(){
    var v=localStorage.getItem('bj_vid');
    if(!v){
      v=(window.crypto&&crypto.randomUUID)?crypto.randomUUID()
        :'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?r:(r&3|8)).toString(16);});
      localStorage.setItem('bj_vid',v);
    }
    return v;
  }
  // 홈 화면에 설치한 앱(PWA)으로 열렸는지 — 안드로이드/PC는 display-mode, 아이폰은 navigator.standalone
  function isApp(){
    try{ return !!((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true); }catch(e){ return false; }
  }
  // needCounts=true면 집계를 받아 온다(메인 표시용). 오늘 이미 기록했고 집계도 필요 없으면 요청하지 않는다.
  window.bjVisit=function(needCounts){
    var day=kstDay(), vid=null, recorded=false;
    try{ vid=getVid(); recorded=localStorage.getItem('bj_vday')===day; }catch(e){}
    var record=!!vid&&!recorded;
    if(!record&&!needCounts) return Promise.resolve(null);
    var req=record
      ?fetch('/api/visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({vid:vid,pwa:isApp()})})
      :fetch('/api/visit');
    return req.then(function(r){
      if(!r.ok) throw new Error('visit '+r.status);
      if(record){ try{ localStorage.setItem('bj_vday',day); }catch(e){} }
      return r.json();
    });
  };

  var p=location.pathname;
  var isMain=(p==='/'||p==='/index.html');

  // ── 💬 오류·불편 신고 (모든 페이지, 메인 포함) — functions/api/report.js → D1 + 텔레그램 알림 ──
  // 처음으로 버튼 왼쪽에 둔다(메인엔 처음으로 버튼이 없어 그 자리). 왼쪽 아래는 페이지의 ⬆️ 버튼 자리
  function globalVal(name){ try{ return new Function('return typeof '+name+'!=="undefined"?'+name+':undefined')(); }catch(e){ return undefined; } }
  function reportCtx(){
    var c={title:document.title.slice(0,80), screen:innerWidth+'x'+innerHeight};
    var m=globalVal('currentMode'), l=globalVal('activeLevel'), h=globalVal('hardMode4');
    if(typeof m==='string') c.mode=m;
    if(typeof l==='number') c.level=l;
    if(h===true) c.hard=1;
    return c;
  }
  var REP_KINDS=['오류','본문 오타','불편','건의'];
  var repBtn=document.createElement('button');
  repBtn.type='button';
  repBtn.textContent='💬 오류 신고';
  repBtn.title='오류·불편 신고';
  repBtn.setAttribute('aria-label','오류·불편 신고');
  repBtn.style.cssText='position:fixed;bottom:28px;right:'+(isMain?28:152)+'px;z-index:9999;background:#fff;color:#3b5998;border:2px solid #3b5998;cursor:pointer;padding:8px 14px;border-radius:24px;font-size:.88rem;font-weight:bold;font-family:inherit;box-shadow:0 4px 12px rgba(0,0,0,.22);white-space:nowrap';
  var repBox=null;
  function openReport(){
    if(!repBox){
      repBox=document.createElement('div');
      repBox.id='bjRep';
      repBox.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box';
      repBox.innerHTML=
        '<div style="background:#fff;color:#222;border-radius:14px;max-width:420px;width:100%;padding:20px;box-sizing:border-box;font-family:inherit;box-shadow:0 10px 30px rgba(0,0,0,.3);max-height:92vh;overflow:auto">'+
        '<div style="font-weight:bold;font-size:1.1rem;margin-bottom:4px">💬 오류·불편 신고</div>'+
        '<div style="font-size:.82rem;color:#777;margin-bottom:12px">어느 페이지에서 보냈는지는 자동으로 함께 전달돼요.</div>'+
        '<div id="bjRepKinds" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px"></div>'+
        '<textarea id="bjRepMsg" rows="5" maxlength="2000" placeholder="어떤 문제가 있었는지 적어 주세요. (예: 4단계 모의고사에서 3번 빈칸이 맞게 썼는데 틀렸다고 나와요)" style="width:100%;box-sizing:border-box;border:1px solid #ccc;border-radius:8px;padding:10px;font-size:16px;font-family:inherit;resize:vertical;color:#222;background:#fff"></textarea>'+
        '<input id="bjRepContact" maxlength="100" placeholder="연락처 (선택 — 답변을 원하시면)" style="width:100%;box-sizing:border-box;border:1px solid #ccc;border-radius:8px;padding:9px 10px;font-size:16px;font-family:inherit;margin-top:8px;color:#222;background:#fff">'+
        '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap">'+
        '<label style="padding:7px 12px;border:1px dashed #3b5998;border-radius:8px;color:#3b5998;cursor:pointer;font-size:.88rem;font-weight:bold">📷 사진 첨부'+
        '<input type="file" id="bjRepFile" accept="image/*" style="display:none"></label>'+
        '<span id="bjRepPrev" style="display:none;position:relative"><img id="bjRepImg" alt="" style="height:56px;max-width:120px;border-radius:6px;border:1px solid #ccc;vertical-align:middle">'+
        '<button type="button" id="bjRepDel" aria-label="사진 빼기" style="position:absolute;top:-8px;right:-8px;width:22px;height:22px;border-radius:50%;border:none;background:#555;color:#fff;font-size:.75rem;line-height:22px;padding:0;cursor:pointer">✕</button></span>'+
        '</div>'+
        '<input id="bjRepHp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">'+
        '<div id="bjRepNote" style="font-size:.85rem;min-height:1.2em;margin:8px 0;color:#c62828"></div>'+
        '<div style="display:flex;gap:8px;justify-content:flex-end">'+
        '<button type="button" id="bjRepClose" style="padding:9px 16px;border:none;border-radius:8px;background:#e0e0e0;color:#333;font-weight:bold;cursor:pointer;font-family:inherit">닫기</button>'+
        '<button type="button" id="bjRepSend" style="padding:9px 18px;border:none;border-radius:8px;background:#3b5998;color:#fff;font-weight:bold;cursor:pointer;font-family:inherit">보내기</button>'+
        '</div></div>';
      document.body.appendChild(repBox);
      var kinds=repBox.querySelector('#bjRepKinds');
      REP_KINDS.forEach(function(k,i){
        var b=document.createElement('button');
        b.type='button'; b.textContent=k; b.dataset.kind=k;
        b.style.cssText='padding:6px 12px;border-radius:16px;border:1px solid #3b5998;cursor:pointer;font-family:inherit;font-size:.88rem';
        b.onclick=function(){ pick(k); };
        kinds.appendChild(b);
      });
      repBox.addEventListener('click',function(e){ if(e.target===repBox) closeReport(); });
      repBox.querySelector('#bjRepClose').onclick=closeReport;
      repBox.querySelector('#bjRepSend').onclick=sendReport;
      repBox.querySelector('#bjRepFile').onchange=function(){
        var f=this.files&&this.files[0], note=repBox.querySelector('#bjRepNote'), send=repBox.querySelector('#bjRepSend');
        this.value='';
        if(!f) return;
        note.textContent=''; send.disabled=true;
        shrinkPhoto(f).then(setPhoto,function(){
          setPhoto(null); note.style.color='#c62828'; note.textContent='이 사진은 읽을 수 없어요. 글만 보내거나 화면을 캡처해서 다시 골라 주세요.';
        }).then(function(){ send.disabled=false; });
      };
      repBox.querySelector('#bjRepDel').onclick=function(){ setPhoto(null); };
    }
    pick(repBox.dataset.kind||'오류');
    repBox.querySelector('#bjRepNote').textContent='';
    repBox.style.display='flex';
    document.addEventListener('keydown',escClose);
    setTimeout(function(){ repBox.querySelector('#bjRepMsg').focus(); },50);
  }
  function pick(k){
    repBox.dataset.kind=k;
    [].forEach.call(repBox.querySelectorAll('#bjRepKinds button'),function(b){
      var on=b.dataset.kind===k; b.style.background=on?'#3b5998':'#fff'; b.style.color=on?'#fff':'#3b5998';
    });
  }
  // 사진은 보내기 전에 긴 변 2000px·JPEG로 줄인다 — 용량이 줄고, 촬영 위치 등 EXIF 정보도 함께 지워진다
  var repPhoto=null, repPhotoUrl=null;
  function shrinkPhoto(file){
    return new Promise(function(res,rej){
      if(!/^image\//.test(file.type||'image/')) return rej();
      var url=URL.createObjectURL(file), img=new Image();
      img.onload=function(){
        var w=img.naturalWidth, h=img.naturalHeight, s=Math.min(1,2000/Math.max(w,h));
        var c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
        var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){ b?res(b):rej(); },'image/jpeg',0.82);
      };
      img.onerror=function(){ URL.revokeObjectURL(url); rej(); };
      img.src=url;
    });
  }
  function setPhoto(blob){
    if(repPhotoUrl){ URL.revokeObjectURL(repPhotoUrl); repPhotoUrl=null; }
    repPhoto=blob||null;
    var prev=repBox.querySelector('#bjRepPrev');
    if(repPhoto){ repPhotoUrl=URL.createObjectURL(repPhoto); repBox.querySelector('#bjRepImg').src=repPhotoUrl; prev.style.display='inline-block'; }
    else { repBox.querySelector('#bjRepImg').removeAttribute('src'); prev.style.display='none'; }
  }
  function escClose(e){ if(e.key==='Escape') closeReport(); }
  function closeReport(){ if(repBox) repBox.style.display='none'; document.removeEventListener('keydown',escClose); }
  function sendReport(){
    var msgEl=repBox.querySelector('#bjRepMsg'), note=repBox.querySelector('#bjRepNote'), send=repBox.querySelector('#bjRepSend');
    var msg=msgEl.value.trim();
    if(msg.length<2){ note.style.color='#c62828'; note.textContent='내용을 적어 주세요.'; msgEl.focus(); return; }
    var vid=null; try{ vid=getVid(); }catch(e){}
    if(!vid){ note.style.color='#c62828'; note.textContent='이 브라우저에서는 보낼 수 없어요. (저장 공간 차단)'; return; }
    send.disabled=true; send.textContent='보내는 중…';
    var data=JSON.stringify({
      vid:vid, kind:repBox.dataset.kind, msg:msg, contact:repBox.querySelector('#bjRepContact').value,
      page:location.pathname+location.search+location.hash, ctx:reportCtx(), pwa:isApp(), hp:repBox.querySelector('#bjRepHp').value
    });
    var opt;
    if(repPhoto){ var fd=new FormData(); fd.append('data',data); fd.append('photo',repPhoto,'report.jpg'); opt={method:'POST',body:fd}; }
    else opt={method:'POST',headers:{'Content-Type':'application/json'},body:data};
    fetch('/api/report',opt).then(function(r){ return r.json().catch(function(){ return {ok:false}; }).then(function(j){ return {r:r,j:j}; }); })
    .then(function(x){
      if(x.r.ok&&x.j.ok){
        msgEl.value=''; repBox.querySelector('#bjRepContact').value=''; setPhoto(null);
        note.style.color='#2e7d32'; note.textContent='감사합니다 🙏 잘 받았어요. 확인 후 고치겠습니다.';
        setTimeout(closeReport,1800);
      } else { note.style.color='#c62828'; note.textContent=(x.j&&x.j.error)||'보내지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    }).catch(function(){ note.style.color='#c62828'; note.textContent='인터넷 연결을 확인하고 다시 보내 주세요.'; })
    .then(function(){ send.disabled=false; send.textContent='보내기'; });
  }
  repBtn.onclick=openReport;
  function mountReport(){ if(!repBtn.parentNode) document.body.appendChild(repBtn); }
  document.addEventListener('DOMContentLoaded',mountReport);
  if(document.readyState!=='loading')mountReport();

  if(isMain)return; // 메인은 방문 집계 표시와 함께 직접 호출하고, 처음으로 버튼도 없다
  window.bjVisit(false).catch(function(){});

  var btn=document.createElement('button');
  btn.textContent='🏠 처음으로';
  btn.style.cssText='position:fixed;bottom:28px;right:28px;z-index:9999;background:#3b5998;color:#fff;border:none;cursor:pointer;padding:10px 18px;border-radius:24px;font-size:.88rem;font-weight:bold;font-family:inherit;box-shadow:0 4px 12px rgba(0,0,0,.25);transition:opacity .2s';
  btn.onmouseover=function(){this.style.opacity='.82';};
  btn.onmouseout=function(){this.style.opacity='1';};
  btn.onclick=function(){location.href='/';};
  function mount(){
    document.body.appendChild(btn);
    if(btn.offsetWidth) repBtn.style.right=(28+btn.offsetWidth+10)+'px'; // 신고 버튼을 처음으로 버튼 바로 왼쪽에
    // 마지막 칸도 버튼 위로 올릴 수 있게 바닥 여백 확보
    if(parseFloat(getComputedStyle(document.body).paddingBottom)<100) document.body.style.paddingBottom='100px';
  }
  document.addEventListener('DOMContentLoaded',mount);
  if(document.readyState!=='loading')mount();

  // 입력 중인 칸이 화면 바닥(=처음으로 버튼 자리)에 붙으면 페이지를 밀어 올린다
  var CLEAR=90;
  function isField(el){ return el&&!(el.closest&&el.closest('#bjRep'))&&(el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&/^(text|search|)$/.test(el.type))); }
  function keepClear(){
    var el=document.activeElement;
    if(!isField(el)) return;
    var vv=window.visualViewport, bottom=vv?vv.offsetTop+vv.height:innerHeight;
    var r=el.getBoundingClientRect();
    var need=Math.min(r.bottom-(bottom-CLEAR), r.top-60); // 칸이 화면보다 크면 윗부분은 보이게
    if(need>0) window.scrollBy(0,need);
  }
  document.addEventListener('focusin',function(e){ if(isField(e.target)){ setTimeout(keepClear,0); setTimeout(keepClear,350); } }); // 350ms: 모바일 키보드가 올라온 뒤
  document.addEventListener('input',function(e){ if(isField(e.target)) keepClear(); });
  if(window.visualViewport) visualViewport.addEventListener('resize',keepClear);
})();
