function articleLink(id, from = '') {
  const query = new URLSearchParams();
  if (id) query.set('id',id);
  if (from) query.set('from',from);
  return 'article.html' + (query.size ? '?' + query : '');
}
// Keep local reading tabs in sync with publications from the same browser.
if(location.hostname==='127.0.0.1'&&window.top===window){
 const revision=()=>{try{return localStorage.getItem('kexi:published')}catch{return null}}
 const initial=revision()
 const refresh=()=>{if(initial!==revision())location.reload()}
 addEventListener('storage',e=>{if(e.key==='kexi:published')refresh()})
 addEventListener('pageshow',e=>{if(e.persisted)refresh()})
}
