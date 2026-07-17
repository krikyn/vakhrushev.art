// Carousels: arrows + progress indicator
document.querySelectorAll('.works-group').forEach(function (group) {
  var carousel = group.querySelector('[data-carousel]');
  var prev = group.querySelector('.arrow.prev');
  var next = group.querySelector('.arrow.next');
  var bar = group.querySelector('.progress-bar');

  function step() {
    var card = carousel.querySelector('.work-card');
    return card ? card.offsetWidth + 22 : 300;
  }

  function update() {
    var max = carousel.scrollWidth - carousel.clientWidth;
    prev.disabled = carousel.scrollLeft <= 2;
    next.disabled = carousel.scrollLeft >= max - 2;
    var ratio = carousel.clientWidth / carousel.scrollWidth;
    bar.style.width = (ratio * 100) + '%';
    var progress = max > 0 ? carousel.scrollLeft / max : 0;
    bar.style.transform = 'translateX(' + (progress * (1 / ratio - 1) * 100) + '%)';
  }

  prev.addEventListener('click', function () {
    carousel.scrollBy({ left: -step(), behavior: 'smooth' });
  });
  next.addEventListener('click', function () {
    carousel.scrollBy({ left: step(), behavior: 'smooth' });
  });
  carousel.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// Lightbox
var lightbox = document.querySelector('.lightbox');
var lightboxImage = lightbox.querySelector('.lightbox-image');
var lightboxCaption = lightbox.querySelector('.lightbox-caption');

function openLightbox(card) {
  var painting = card.querySelector('.painting');
  var clone = painting.cloneNode(true);
  clone.style.width = '';

  if (clone.classList.contains('crop')) {
    // Preserve the design crop: size the box from the viewport, keep aspect-ratio
    var ar = 1;
    var arParts = (painting.style.aspectRatio || '1/1').split('/');
    if (arParts.length === 2) ar = parseFloat(arParts[0]) / parseFloat(arParts[1]);
    var w = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.8 * ar, 1100);
    clone.style.width = Math.round(w) + 'px';
  }

  var img = clone.tagName === 'IMG' ? clone : clone.querySelector('img');
  img.loading = 'eager';

  lightboxImage.innerHTML = '';
  lightboxImage.appendChild(clone);

  var title = card.querySelector('.work-title');
  var meta = card.querySelector('.work-meta');
  var price = card.querySelector('.work-price');
  lightboxCaption.innerHTML = '<strong>' + title.innerHTML + '</strong><br>' +
    meta.innerHTML + ' &mdash; ' + price.innerHTML;

  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = '';
}

document.querySelectorAll('.work-card .work-frame').forEach(function (frame) {
  frame.addEventListener('click', function () {
    openLightbox(frame.closest('.work-card'));
  });
});

lightbox.addEventListener('click', function (e) {
  if (!e.target.closest('.lightbox-image')) closeLightbox();
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
});
