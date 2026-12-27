(() => {
  const reader = document.getElementById('academic-reader');
  const pages = reader.querySelector('.academic-sheets');
  const zoom = reader.querySelector('.academic-zoom');
  const title = reader.querySelector('strong');
  const images = new URL('../../images/academic-pages/', document.currentScript.src);
  function magnify(on) {
    zoom.textContent = on ? 'Fit width' : 'Zoom in';
    zoom.setAttribute('aria-pressed', String(on));
    pages.classList.toggle('magnified',on);
  }
  document.querySelectorAll('.academic-open').forEach(button => {
    const key = button.dataset.pages;
    const [count, version] = window.academicPages[key];
    button.addEventListener('click', () => {
      title.textContent = button.parentNode.querySelector('h3').textContent;
      pages.replaceChildren();
      magnify(false);
      for (let i=1;i<=count;i++) {
        const image = new Image();
        image.alt = title.textContent + ' · Page ' + i + ' of ' + count;
        image.src = new URL(key+'-'+i+'.jpg?v='+version,images).href;
        pages.append(image);
      }
      reader.showModal();
      pages.scrollTo(0,0);
    });
  });
  zoom.onclick = () => magnify(!pages.classList.contains('magnified'));
  reader.querySelector('.academic-close').onclick = () => reader.close();
  reader.onclick = e => { if (e.target===reader) reader.close(); };
})();