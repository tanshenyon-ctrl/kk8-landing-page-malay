const track = document.querySelector('#film-track');
const slides = [...track.querySelectorAll('.slide')];
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const count = document.querySelector('#film-count');
const players = slides.map(slide => slide.querySelector('video'));
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let soundEnabled = false;

const playbackButtons = players.map((player, index) => {
  const controls = document.createElement('div');
  controls.className = 'film-playback';
  const sound = document.createElement('button');
  sound.type = 'button';
  const playback = document.createElement('button');
  playback.type = 'button';
  controls.append(sound, playback);
  slides[index].querySelector('.film-caption').append(controls);

  function updateButtons() {
    sound.textContent = player.muted ? 'Bunyi dimatikan' : 'Bunyi dihidupkan';
    sound.setAttribute('aria-label', player.muted ? 'Hidupkan bunyi' : 'Matikan bunyi');
    playback.textContent = player.paused ? 'Mainkan' : 'Jeda';
  }

  sound.addEventListener('click', () => {
    soundEnabled = player.muted;
    player.muted = !soundEnabled;
    if (player.paused) player.play().catch(updateButtons);
    updateButtons();
  });
  playback.addEventListener('click', () => {
    if (player.paused) player.play().catch(updateButtons);
    else player.pause();
  });
  player.addEventListener('play', updateButtons);
  player.addEventListener('pause', updateButtons);
  player.addEventListener('volumechange', updateButtons);
  updateButtons();
  return updateButtons;
});

async function playCurrent() {
  const index = current;
  const player = players[index];
  player.muted = !soundEnabled;
  try {
    await player.play();
  } catch {
    if (index !== current || player.muted) return;
    soundEnabled = false;
    player.muted = true;
    await player.play().catch(() => {});
  } finally {
    playbackButtons[index]();
  }
}

const previewButtons = slides.map((slide, index) => {
  const button = document.createElement('button');
  button.className = 'preview-select';
  button.type = 'button';
  button.setAttribute('aria-label', 'Lihat ' + slide.querySelector('h2').textContent);
  button.append(document.createElement('span'));
  button.addEventListener('click', () => moveTo(index));
  slide.append(button);
  return button;
});

function centerOf(slide) {
  return slide.offsetLeft + slide.offsetWidth / 2;
}

function moveTo(index) {
  if (!slides[index]) return;
  track.scrollTo({
    left: centerOf(slides[index]) - track.clientWidth / 2,
    behavior: motion.matches ? 'instant' : 'smooth',
  });
}

function renderCurrent() {
  slides.forEach((slide, index) => {
    const active = index === current;
    const adjacent = Math.abs(index - current) === 1;
    slide.classList.toggle('is-active', active);
    slide.classList.toggle('is-adjacent', adjacent);
    slide.classList.toggle('is-previous', index < current);
    players[index].controls = false;
    players[index].tabIndex = -1;
    if (!active) players[index].removeAttribute('autoplay');
    previewButtons[index].firstChild.textContent = index < current ? 'Video Sebelumnya' : 'Seterusnya';
  });
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  count.textContent = (current + 1) + ' / ' + slides.length;
}

function updateCurrent() {
  const center = track.scrollLeft + track.clientWidth / 2;
  const nearest = slides.reduce((best, slide, index) =>
    Math.abs(centerOf(slide) - center) < Math.abs(centerOf(slides[best]) - center) ? index : best, current);
  if (nearest === current) return;

  players[current].pause();
  current = nearest;
  renderCurrent();
  playCurrent();
}

previous.addEventListener('click', () => moveTo(current - 1));
next.addEventListener('click', () => moveTo(current + 1));
track.addEventListener('scroll', updateCurrent, { passive: true });
track.addEventListener('keydown', event => {
  if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  moveTo(current + (event.key === 'ArrowLeft' ? -1 : 1));
});

renderCurrent();
track.classList.add('carousel-ready');
playCurrent();
