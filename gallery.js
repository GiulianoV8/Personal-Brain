(() => {
 'use strict';
 const dialog = document.querySelector('#photo-dialog');
 if (!dialog || typeof dialog.showModal !== 'function') return;
 let opener;
 document.addEventListener('click', e => {
  const link=e.target.closest('a.photo-open');
  if (!link || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || dialog.open) return;
  e.preventDefault();
  const img=dialog.querySelector('img');
  img.alt=link.querySelector('img').alt;img.src=link.href;
  dialog.querySelector('figcaption').textContent=link.closest('figure').querySelector('figcaption').textContent;
  opener=link;dialog.showModal();
 });
 dialog.addEventListener('close', () => {
  dialog.querySelector('img').removeAttribute('src');
  if (opener) opener.focus({preventScroll:true});
 });
})();
