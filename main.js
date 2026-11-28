(() => {
  'use strict';
  const data = window.homepage;
  const $ = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const safeURL = value => {
    if (!value) return '';
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:', 'mailto:', 'file:'].includes(url.protocol) ? value : '';
    } catch { return ''; }
  };
  // Inline links only: [label](URL). HTML remains plain text.
  const inlinePattern = /\[([^\]\n]+)\]\(([^\s]+?)\)/g;
  function rich(tag, value, className) {
    const element = make(tag, '', className);
    const text = String(value || '');
    let end = 0;
    for (const match of text.matchAll(inlinePattern)) {
      element.append(document.createTextNode(text.slice(end, match.index)));
      const url = safeURL(match[2]);
      const label = make(url ? 'a' : 'span', match[1]);
      if (url) label.href = url;
      element.append(label);
      end = match.index + match[0].length;
    }
    element.append(document.createTextNode(text.slice(end)));
    return element;
  }
  function links(items, parent) {
    (items || []).forEach(item => {
      const wrapper = make('span');
      const url = safeURL(item.url);
      const link = make(url ? 'a' : 'span', item.label, url ? '' : 'unavailable');
      if (url) link.href = url;
      else link.title = 'Link to be added';
      wrapper.append(link); parent.append(wrapper);
    });
  }
  function loadVideo(video) {
    if (!video.getAttribute('src') && video.dataset.src) {
      video.src = video.dataset.src;
      video.load();
    }
  }
  function media(item) {
    const box = make('div', '', 'visual');
    if (safeURL(item.video)) {
      box.classList.add('video-visual');
      const video = make('video');
      video.dataset.src = item.video;
      video.controls = true; video.muted = true; video.defaultMuted = true;
      video.loop = true; video.playsInline = true; video.preload = 'none';
      if (item.width && item.height) { video.width = item.width; video.height = item.height; }
      // Manual playback remains available when autoplay is disabled or blocked.
      video.addEventListener('pointerdown', () => loadVideo(video), { once: true });
      video.addEventListener('focus', () => loadVideo(video), { once: true });
      video.setAttribute('aria-label', item.imageAlt || item.title);
      video.append(document.createTextNode('Your browser does not support embedded video.'));
      const fallback = make('a', 'Open video', 'video-fallback'); fallback.href = item.video;
      video.addEventListener('error', () => { fallback.hidden = false; });
      fallback.hidden = true;
      box.append(fallback);
      const poster = safeURL(item.poster) || safeURL(item.image);
      if (poster) video.poster = poster;
      box.append(video);
    } else if (safeURL(item.image)) {
      box.classList.add('image-visual');
      const img = make('img'); img.src = item.image; img.alt = item.imageAlt || item.title;
      img.loading = 'lazy'; img.decoding = 'async';
      if (item.width && item.height) { img.width = item.width; img.height = item.height; }
      if (safeURL(item.imageFull)) {
        const link = make('a'); link.href = item.imageFull; link.title = 'View full-size image';
        link.append(img); box.append(link);
      } else box.append(img);
    } else {
      const label = make('div', '', 'visual-label');
      box.classList.add('image-placeholder');
      label.append(make('span', 'Research image'));
      box.setAttribute('aria-label', 'Image placeholder for ' + item.title);
      box.append(label);
    }
    return box;
  }
  function entry(item, publication, options = {}) {
    const article = make('article', '', 'entry');
    if (item.image || item.video || publication || options.reserveImage) article.append(media(item));
    else article.classList.add('text-entry');
    const body = make('div'); const title = make('h3');
    const target = (item.links || []).find(link => safeURL(link.url) &&
      (!publication || ['paper', 'preprint', 'project', 'project page'].includes(String(link.label).toLowerCase())));
    if (target && !options.plainTitle) { const a = make('a', item.title); a.href = target.url; title.append(a); }
    else title.textContent = item.title;
    body.append(title);
    if (item.authors?.length) {
      const authors = make('p');
      item.authors.forEach((name, i) => {
        if (i) authors.append(document.createTextNode(', '));
        authors.append(make((data.authorNames || [data.name]).includes(name.replace(/\*/g, '').trim()) ? 'strong' : 'span', name));
      });
      body.append(authors);
    }
    const venue = rich('p', publication ? item.venue : item.organization, publication ? 'venue' : 'organization');
    if (item.isNew) venue.append(make('span', 'New', 'badge'));
    if (venue.textContent) body.append(venue);
    const linkRow = make('div', '', 'entry-links'); links(item.links, linkRow); body.append(linkRow);
    if (item.description) body.append(rich('p', item.description, 'description'));
    article.append(body);
    return article;
  }
  function demoEntry(item) {
    const clips = item.videos?.length ? item.videos : [{ ...item, caption: item.description }];
    const article = make('article', '', 'entry demo-entry');
    if (clips.length === 1) article.classList.add('demo-single');
    const heading = make('h3');
    const target = (item.links || []).find(link => safeURL(link.url));
    if (target) {
      const link = make('a', item.title);
      link.href = target.url;
      heading.append(link);
    } else heading.textContent = item.title;
    article.append(heading);
    if (item.videos?.length && item.description) article.append(rich('p', item.description, 'demo-intro'));
    const frames = make('div', '', 'demo-frames');
    clips.forEach(clip => {
      const figure = make('figure');
      figure.append(media({ ...clip, imageAlt: clip.imageAlt || clip.caption || item.title }));
      if (clip.caption) figure.append(rich('figcaption', clip.caption));
      frames.append(figure);
    });
    article.append(frames);
    if (item.links?.length) {
      const linkRow = make('div', '', 'entry-links');
      links(item.links, linkRow);
      article.append(linkRow);
    }
    return article;
  }
  document.title = data.name;
  document.querySelector('meta[name="description"]').content = `${data.name} — ${data.bio.join(' ').replace(inlinePattern, '$1')}`;
  $('name').textContent = data.name; $('native-name').textContent = data.nativeName;
  $('email').textContent = data.email;
  data.bio.forEach(paragraph => $('bio').append(rich('p', paragraph)));
  links(data.socials, $('socials'));
  /* Blog temporarily disabled. Restore this block and the section in index.html to enable it.
  const localPreview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  const blogPosts = (data.blog || []).filter(post => !post.draft || localPreview);
  if (blogPosts.length) {
    links([{ label: 'Blog', url: '#blog-section' }], $('socials'));
    $('blog-section').hidden = false;
    blogPosts.slice(0, 3).forEach(post => {
      const article = make('article', '', 'blog-row');
      const meta = make('div', '', 'blog-meta');
      if (post.date) { const time = make('time', post.date); time.dateTime = post.date; meta.append(time); }
      if (post.draft) meta.append(make('span', 'Draft', 'blog-preview'));
      const body = make('div');
      const heading = make('h3');
      const link = make('a', post.title); link.href = 'blog/post.html?post=' + encodeURIComponent(post.slug);
      heading.append(link); body.append(heading, make('p', post.summary));
      article.append(meta, body); $('blog-posts').append(article);
    });
  }
  */

  if (safeURL(data.photo)) {
    const img = make('img'); img.src = data.photo; img.alt = `Portrait of ${data.name}`;
    $('portrait').replaceChildren(img);
  }
  if (!data.photo) {
    $('portrait').replaceChildren(make('span', 'SZ'), make('small', 'ROBOT LEARNING'));
    $('portrait').classList.add('monogram');
  }
  data.news.forEach(item => {
    const li = make('li'); li.append(make('span', `${item.date}: `, 'date'));
    const hasInline = [...String(item.text).matchAll(inlinePattern)].length > 0;
    const newsText = hasInline ? rich('span', item.text) : make(safeURL(item.url) ? 'a' : 'span', item.text);
    if (!hasInline && safeURL(item.url)) newsText.href = item.url;
    li.append(newsText);
    if (safeURL(item.image)) {
      const details = make('details', '', 'news-photo');
      details.append(make('summary', 'View photo'));
      const link = make('a'); link.href = safeURL(item.imageFull) || item.image;
      const img = make('img'); img.src = item.image; img.alt = item.imageAlt || 'News photograph';
      img.loading = 'lazy'; img.decoding = 'async';
      if (item.width && item.height) { img.width = item.width; img.height = item.height; }
      link.append(img); details.append(link); li.append(details);
    }
    if (item.isNew) li.append(make('span', 'New', 'badge')); $('news').append(li);
  });
  (data.demos || []).forEach(item => $('demos').append(demoEntry(item)));
  (data.platforms || []).forEach(item => $('platforms').append(entry(item, false, { plainTitle: true })));
  function publications(filter) {
    const items = data.publications.filter(item => filter === 'all' || item.selected);
    $('publications').replaceChildren(...items.map(item => entry(item, true)));
    $('publication-count').textContent = `${items.length} / ${data.publications.length}`;
    document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => publications(button.dataset.filter)));
  publications('selected');
  data.service.forEach(item => $('service').append(rich('li', item)));
  ['news'].forEach(id => {
    if (!data[id].length) $(id).closest('section').hidden = true;
  });
  (data.talks || []).forEach(item => $('talks').append(entry(item, false)));
  $('talks-empty').hidden = Boolean(data.talks?.length);
  const videos = document.querySelectorAll('video');
  const autoplayVideos = !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
  if ('IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      if (!visible) entry.target.pause();
      else if (autoplayVideos) {
        loadVideo(entry.target);
        entry.target.play().catch(() => {});
      }
    }), { threshold: [0, 0.25] });
    videos.forEach(video => videoObserver.observe(video));
  } else {
    videos.forEach(video => loadVideo(video));
  }
  $('footer-name').textContent = data.name; $('updated').textContent = data.updated;
})();
