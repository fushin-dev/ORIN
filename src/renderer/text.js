'use strict';
// Everything the desk says, in every language it knows. Used by the window and by the main process.
// To add a language: copy one block, translate it and name it in LANGS.
(()=>{
 const LANGS=Object.freeze({en:'English',tr:'Türkçe'});
 const words={
  en:{
   'say.sure':'Are you sure?','say.crowded':'Was it too crowded?','say.silence':'Silence.','say.sigh':'Ahh…','say.enough':'That\'s enough.',
   'state.ready':'Ready','state.running':'Open','state.stopped':'Closed','state.failed':'Did not open','state.broken':'Needs a fix',
   'card.hint':'{name}, {state}. Press Enter to open.','card.title':'{name}\nDouble-click: open · Pull up: move · Right-click: edit',
   'note.opened':'{name} opened.','note.notOpened':'Did not open. {why}','note.opening':'Opening {name}…','note.placesNotSaved':'The places could not be saved.','note.iconsBack':'The icons are back in place.',
   'note.cardBack':'{name} is back in the row.','note.empty':'Your desk is empty. Add your first card with +.','note.reset':'Cards and icons are back in their first places.','note.noBridge':'Preview only: the app is not connected.',
   'bar.label':'Desk tools','bar.add':'Add a card','bar.settings':'Settings','bar.fullscreen':'Full screen','bar.minimize':'Minimise','bar.close':'Hide to the tray','bar.muted':'Muted','bar.cards':'Cards',
   'edit.new':'New card','edit.change':'Edit card','edit.name':'Name','edit.subtitle':'Short note','edit.kind':'Opens','edit.file':'Program, file or folder','edit.link':'Web address','edit.target':'Where','edit.linkHint':'https://…',
   'edit.pickFile':'Choose a file','edit.pickFolder':'Choose a folder','edit.icon':'Symbol','edit.colour':'Light','edit.save':'Save','edit.cancel':'Cancel','edit.remove':'Remove card','edit.removeSure':'Press again to remove','edit.saved':'{name} is saved.','edit.removed':'{name} is removed.',
   'set.title':'Settings','set.desk':'Desk','set.startup':'Open with Windows','set.startup.note':'Waits in the tray after you sign in.','set.tray':'Keep out of the taskbar','set.tray.note':'No taskbar button; find it at the clock.',
   'set.fullscreen':'Full screen','set.fullscreen.note':'Alt+Tab keeps working. Key: F11.','set.muted':'Silent','set.muted.note':'The desk and its scenes make no sound.','set.sound':'Desk sounds','set.sound.note':'Scenes, cards and what ORIN says.','set.volume':'Volume',
   'set.lite':'Light mode','set.lite.note':'Calmer motion and scenes, less work for the computer.','set.language':'Language','set.language.note':'Words on the desk and ORIN\'s voice.','set.auto':'Same as Windows','set.keys':'Keys','set.places':'Places of cards and icons','set.places.note':'Puts everything back where it was at first.','set.reset':'Reset','set.close':'Close',
   'set.cards':'Cards','set.cardShown':'Show {name} on the desk','set.cardHidden':'Hidden. Saved, but not on the desk.','set.cardRemove':'Remove','set.cardSure':'Sure? Click again','set.cardsNone':'No cards yet. Add one with + on the desk.','set.cardsHidden':'{count} hidden','set.cardsShowAll':'Show all','note.allHidden':'All your cards are hidden. Show them again in Settings.',
   'set.updates':'Updates','set.autoUpdate':'Update automatically','set.autoUpdate.note':'Looks for new versions, downloads them quietly and installs them when you quit.','set.check':'Check now','set.restart':'Restart and install','set.version':'Version {version}',
   'update.off':'Updates work only in the installed app.','update.idle':'Not checked yet.','update.checking':'Looking for a new version…','update.none':'You have the newest version.','update.found':'Version {version} is being downloaded.','update.progress':'Downloading version {version}: {percent}%','update.ready':'Version {version} is ready. It is installed when you quit.','update.error':'Could not check for updates. Try again later.','update.available':'Version {version} is out. Press “Check now” to download it.',
   'key.icons':'Put icons back','key.icons.note':'Returns dragged icons to their row.','key.mute':'Sound off and on','key.mute.note':'Works everywhere, also when the desk is hidden.','key.show':'Show the desk','key.show.note':'Brings the desk to the front, or hides it.',
   'key.pick':'Choose a key','key.press':'Press the keys… (Esc: cancel)','key.off':'Off','key.taken':'Another program uses this key. The old one is kept.','key.saved':'Key saved.','key.cleared':'Key switched off.','key.bad':'Use Ctrl, Alt or Win together with a letter, a number or a function key.','key.busy':'Another program uses this key; choose a different one.',
   'mute.on':'{app} is silent','mute.off':'{app} can be heard again','tray.open':'Open the desk','tray.mute':'Silent','tray.quit':'Quit',
   'error.name':'Give the card a name of 1 to 24 characters.','error.target':'Choose an existing program, file or folder.','error.link':'The address must begin with https:// or http://.','error.card':'The card could not be saved.','error.gone':'The file or folder is no longer there.','error.open':'Windows could not open it.',
   'starter.documents':'Documents','starter.pictures':'Pictures','starter.music':'Music','starter.downloads':'Downloads','starter.notes':'Notepad','starter.calculator':'Calculator','starter.folder':'Your folder','starter.windows':'Part of Windows'
  },
  tr:{
   'say.sure':'Emin misin?','say.crowded':'Çok mu kalabalıktı?','say.silence':'Sessizlik.','say.sigh':'Ahh…','say.enough':'Yeter artık.',
   'state.ready':'Hazır','state.running':'Açık','state.stopped':'Kapalı','state.failed':'Açılmadı','state.broken':'Düzeltilmeli',
   'card.hint':'{name}, {state}. Açmak için Enter.','card.title':'{name}\nÇift tıkla: aç · Yukarı çek: yerini değiştir · Sağ tıkla: düzenle',
   'note.opened':'{name} açıldı.','note.notOpened':'Açılmadı. {why}','note.opening':'{name} açılıyor…','note.placesNotSaved':'Yerler kaydedilemedi.','note.iconsBack':'Simgeler yerine döndü.',
   'note.cardBack':'{name} sıraya döndü.','note.empty':'Masan boş. İlk kartını + ile ekle.','note.reset':'Kartlar ve simgeler ilk yerlerine döndü.','note.noBridge':'Yalnız önizleme: uygulama bağlı değil.',
   'bar.label':'Masa araçları','bar.add':'Kart ekle','bar.settings':'Ayarlar','bar.fullscreen':'Tam ekran','bar.minimize':'Küçült','bar.close':'Sistem tepsisine gizle','bar.muted':'Sessiz','bar.cards':'Kartlar',
   'edit.new':'Yeni kart','edit.change':'Kartı düzenle','edit.name':'Ad','edit.subtitle':'Kısa not','edit.kind':'Ne açar','edit.file':'Program, dosya ya da klasör','edit.link':'Web adresi','edit.target':'Nerede','edit.linkHint':'https://…',
   'edit.pickFile':'Dosya seç','edit.pickFolder':'Klasör seç','edit.icon':'Simge','edit.colour':'Işık','edit.save':'Kaydet','edit.cancel':'Vazgeç','edit.remove':'Kartı kaldır','edit.removeSure':'Kaldırmak için yeniden bas','edit.saved':'{name} kaydedildi.','edit.removed':'{name} kaldırıldı.',
   'set.title':'Ayarlar','set.desk':'Masa','set.startup':'Windows ile aç','set.startup.note':'Oturum açılınca sistem tepsisinde bekler.','set.tray':'Görev çubuğunda gösterme','set.tray.note':'Düğmesi olmaz; saatin yanından açılır.',
   'set.fullscreen':'Tam ekran','set.fullscreen.note':'Alt+Tab çalışır. Kısayol: F11.','set.muted':'Sessiz','set.muted.note':'Masa ve sahneler hiç ses çıkarmaz.','set.sound':'Masa sesleri','set.sound.note':'Sahneler, kartlar ve ORIN\'in sözleri.','set.volume':'Ses seviyesi',
   'set.lite':'Hafif mod','set.lite.note':'Hareketi ve sahneleri sadeleştirir, bilgisayarı daha az yorar.','set.language':'Dil','set.language.note':'Masadaki yazılar ve ORIN\'in sesi.','set.auto':'Windows ile aynı','set.keys':'Tuşlar','set.places':'Kart ve simge yerleri','set.places.note':'Her şeyi ilk yerine döndürür.','set.reset':'Sıfırla','set.close':'Kapat',
   'set.cards':'Kartlar','set.cardShown':'{name} masada görünsün','set.cardHidden':'Gizli. Kayıtlı, ama masada yok.','set.cardRemove':'Kaldır','set.cardSure':'Emin misin? Bir daha tıkla','set.cardsNone':'Henüz kart yok. Masadaki + ile ekle.','set.cardsHidden':'{count} gizli kart','set.cardsShowAll':'Hepsini göster','note.allHidden':'Bütün kartların gizli. Ayarlar\'dan yeniden gösterebilirsin.',
   'set.updates':'Güncellemeler','set.autoUpdate':'Kendiliğinden güncelle','set.autoUpdate.note':'Yeni sürümü arar, sessizce indirir, çıkınca kurar.','set.check':'Şimdi bak','set.restart':'Yeniden başlat ve kur','set.version':'Sürüm {version}',
   'update.off':'Güncelleme yalnız kurulu uygulamada çalışır.','update.idle':'Henüz bakılmadı.','update.checking':'Yeni sürüm aranıyor…','update.none':'En yeni sürümü kullanıyorsun.','update.found':'{version} sürümü indiriliyor.','update.progress':'{version} sürümü indiriliyor: %{percent}','update.ready':'{version} sürümü hazır. Çıkınca kurulacak.','update.error':'Güncellemeye bakılamadı. Sonra yeniden dene.','update.available':'{version} sürümü çıktı. İndirmek için “Şimdi bak”a bas.',
   'key.icons':'Simgeleri yerine al','key.icons.note':'Sürüklediğin simgeleri sırasına döndürür.','key.mute':'Sesi kapat ve aç','key.mute.note':'Masa gizliyken de her yerde çalışır.','key.show':'Masayı göster','key.show.note':'Masayı öne getirir ya da gizler.',
   'key.pick':'Tuş seç','key.press':'Tuşlara bas… (Esc: vazgeç)','key.off':'Kapat','key.taken':'Bu tuşu başka bir program kullanıyor. Önceki tuş korundu.','key.saved':'Tuş kaydedildi.','key.cleared':'Tuş kapatıldı.','key.bad':'Ctrl, Alt ya da Win ile birlikte bir harf, sayı ya da F tuşu seç.','key.busy':'Bu tuşu başka bir program kullanıyor; başka bir tuş seç.',
   'mute.on':'{app} sessize alındı','mute.off':'{app} yeniden duyuluyor','tray.open':'Masayı aç','tray.mute':'Sessiz','tray.quit':'Çık',
   'error.name':'Karta 1-24 karakterlik bir ad ver.','error.target':'Var olan bir program, dosya ya da klasör seç.','error.link':'Adres https:// ya da http:// ile başlamalı.','error.card':'Kart kaydedilemedi.','error.gone':'Dosya ya da klasör artık yerinde değil.','error.open':'Windows bunu açamadı.',
   'starter.documents':'Belgeler','starter.pictures':'Resimler','starter.music':'Müzik','starter.downloads':'İndirilenler','starter.notes':'Not Defteri','starter.calculator':'Hesap Makinesi','starter.folder':'Senin klasörün','starter.windows':'Windows ile gelir'
  }};
 const pick=lang=>Object.hasOwn(words,lang)?lang:'en';
 /** t('note.opened',{name}) in one language; a missing text falls back to English, then to its key. */
 const speaker=lang=>(key,values={})=>(words[pick(lang)][key]??words.en[key]??key).replace(/\{(\w+)\}/g,(whole,name)=>values[name]??whole);
 if(typeof module==='object'&&module.exports){module.exports={LANGS,words,pick,speaker};return;}
 const lang=pick(new URLSearchParams(location.search).get('lang')),t=speaker(lang);
 document.documentElement.lang=lang;document.title=window.OrinBrand.app;
 // data-t fills the text of an element, data-t-label its tooltip and its name for screen readers.
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=t(el.dataset.t);
 for(const el of document.querySelectorAll('[data-t-label]')){const text=t(el.dataset.tLabel);el.title=text;el.setAttribute('aria-label',text);}
 for(const el of document.querySelectorAll('[data-brand]'))el.textContent=window.OrinBrand.app;
 window.OrinText=Object.freeze({LANGS,lang,t});
})();
